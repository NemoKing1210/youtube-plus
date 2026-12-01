import { SEL } from '../../core/constants.js';
import { logInfo } from '../../core/debug.js';
import { isOwnNode } from '../../utils/dom.js';
import { showCountdown } from './countdown.js';

const SHORTS_PLAYER = '#shorts-player, #movie_player';
const REEL = 'ytd-reel-video-renderer, ytd-reel-video-renderer-cow';
const REEL_SLOT = '.reel-video-in-sequence-new';
const EDITABLE = 'input, select, textarea, [contenteditable]:not([contenteditable="false"])';
const NAVIGATION_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);
const NEXT_BUTTON_WAIT_MS = 750;
/** The player control bars; a press there keeps its native meaning. */
const PLAYER_CONTROLS = '.ytp-chrome-bottom, .ytp-chrome-top';

export function isShortsPath(pathname) {
  return /^\/shorts(?:\/[^/]+)?\/?$/.test(pathname);
}

export function shouldSkip(duration, maxDuration) {
  return Number.isFinite(duration) && Number.isFinite(maxDuration) &&
    maxDuration > 0 && duration > maxDuration;
}

export function canArmAdvance({ enabled, current, handled, pending }) {
  return enabled && current && !handled && !pending;
}

function scrollToNextReel({ reel }) {
  const slot = reel.closest(REEL_SLOT);
  if (slot) {
    let next = slot.nextElementSibling;
    while (next && !next.querySelector(REEL)) next = next.nextElementSibling;
    next?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  let next = reel.nextElementSibling;
  while (next && !next.matches(REEL)) next = next.nextElementSibling;
  next?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function createShortsEngine(onError) {
  let config = null;
  let item = null;
  let pending = null;
  let watching = false;

  const protect = (operation, action) => (...args) => {
    try {
      operation(...args);
    } catch (error) {
      onError(error, action);
    }
  };

  function running() {
    return config?.enabled && (config.autoScroll || config.skipLong) && isShortsPath(location.pathname);
  }

  function locate() {
    const scope = document.querySelector(SEL.pageManager) ?? document;
    const root = [...scope.querySelectorAll(SEL.shortsRoot)].find((node) => !node.closest('[hidden]'));
    const reel = root && [...root.querySelectorAll(SEL.shortsActive)].find((node) => !node.closest('[hidden]'));
    const video = reel?.querySelector(SEL.shortsVideo);
    if (!video) return null;
    return { root, reel, video, player: reel.querySelector(SHORTS_PLAYER) };
  }

  function current() {
    if (!item || !running() || item.url !== location.href) return null;
    const active = locate();
    if (!active || active.reel !== item.reel || active.video !== item.video) return null;

    // A navigation may update the URL before the player switches its video.
    const expectedId = location.pathname.split('/')[2];
    const loadedId = active.player?.getVideoData?.()?.video_id;
    if (expectedId && loadedId) return expectedId === loadedId ? active : null;
    if (item.waitingForMetadata && item.source === active.video.currentSrc) return null;
    return active;
  }

  function cancelPending() {
    if (!pending) return;
    const { timer, countdown } = pending;
    pending = null;
    clearTimeout(timer);
    countdown?.remove();
  }

  function behaviorEnabled(reason) {
    return reason === 'end' ? config.autoScroll : config.skipLong;
  }

  function restoreLoop(bound) {
    bound.loopObserver?.disconnect();
    bound.loopObserver = null;
    if (bound.restoreLoop) bound.video.loop = true;
    bound.restoreLoop = false;
  }

  function suppressLoop(bound) {
    if (!bound.video.loop) return;
    bound.restoreLoop = true;
    bound.video.loop = false;
  }

  function syncLoop() {
    const bound = item;
    if (!config.autoScroll) {
      restoreLoop(bound);
      return;
    }
    if (!bound.loopObserver) {
      // The native loop suppresses ended. YouTube can also reapply it after binding.
      bound.loopObserver = new MutationObserver(() => suppressLoop(bound));
      bound.loopObserver.observe(bound.video, { attributes: true, attributeFilter: ['loop'] });
    }
    suppressLoop(bound);
  }

  function durationOf({ video, player }) {
    const { duration } = video;
    if (duration > 0) return duration;
    return player?.getDuration?.();
  }

  function eligibleToSkip(active) {
    if (!config.skipLong) return false;
    const duration = durationOf(active);
    if (!(duration > 0) && !item.loggedUnknownDuration) {
      item.loggedUnknownDuration = true;
      logInfo('shorts', 'duration unavailable for the active Short');
    }
    return shouldSkip(duration, config.maxDuration);
  }

  function playVideo(video) {
    video.play().catch((error) => onError(error, 'replay'));
  }

  function resumeVideo(video) {
    if (video?.paused && !video.ended) playVideo(video);
  }

  const replay = protect((request) => {
    if (pending !== request) return;
    cancelPending();
    if (!current() || !config.autoScroll) return;
    item.video.currentTime = 0;
    playVideo(item.video);
  }, 'replay');

  const retryAdvance = protect((request) => {
    request.item.advanceRetry = null;
    const active = current();
    if (active && item === request.item && behaviorEnabled(request.reason)) scrollToNextReel(active);
  }, 'advance');

  function cancelAdvanceRetry() {
    if (!item?.advanceRetry) return;
    clearTimeout(item.advanceRetry.timer);
    item.advanceRetry = null;
  }

  function advance(active, request) {
    const button = active.root.querySelector(SEL.shortsNext);
    if (!button || button.disabled || button.closest?.('[hidden], [aria-disabled="true"]') ||
        button.getAttribute('aria-disabled') === 'true') {
      scrollToNextReel(active);
      return;
    }
    button.click();
    if (item === request.item && current()) {
      request.timer = setTimeout(() => retryAdvance(request), NEXT_BUTTON_WAIT_MS);
      item.advanceRetry = request;
    }
  }

  const fire = protect((request) => {
    if (pending !== request) return;
    cancelPending();
    const active = current();
    if (!active || item !== request.item || !behaviorEnabled(request.reason)) return;

    const { video } = item;
    if (request.reason === 'skip') {
      if (!eligibleToSkip(active)) return;
      if (video.paused) {
        item.waitingToPlay = true;
        return;
      }
    }

    item.handled = true;
    advance(active, request);
  }, 'advance');

  function holdForCountdown() {
    // A replay has already taken over: the Short plays from the start.
    if (pending?.countdown?.replayed) return;
    if (pending?.reason !== 'end' || !pending.countdown || item.video.paused || !current()) return;
    pending.pausedForCountdown = true;
    item.video.pause();
  }

  /**
   * The video itself replays while the countdown is up, so a click on the
   * Short does what the countdown button does. The press is caught on the
   * window in the capture phase: YouTube's own handler on the document stops
   * the event there, and the window runs first regardless of registration
   * order. The replay waits one task — YouTube restarts the Short and the
   * countdown pauses it again, which the replay then cancels. Control chrome
   * keeps its own meaning.
   */
  const replayClick = protect((event) => {
    if (typeof event.button === 'number' && event.button !== 0) return;
    if (isOwnNode(event.target) || event.target?.closest?.(PLAYER_CONTROLS)) return;
    const request = pending;
    if (!request?.countdown || request.item !== item) return;
    if (!item.player?.contains?.(event.target)) return;
    // The countdown is released now, not one task later: YouTube's own handler
    // for this same press restarts the paused Short, and the countdown must not
    // pause it again.
    request.countdown.replayed = true;
    setTimeout(() => {
      if (pending === request && request.item === item) replay(request);
    }, 0);
  }, 'replay');

  function arm(reason, active = current()) {
    if (!canArmAdvance({
      enabled: Boolean(config && behaviorEnabled(reason)),
      current: Boolean(active),
      handled: item?.handled,
      pending,
    })) return;

    const delay = config.scrollDelay * 1000;
    const request = { item, reason, timer: 0 };
    if (reason === 'end' && delay > 0) {
      request.countdown = showCountdown(active.player ?? active.reel, delay, () => replay(request));
    }
    request.timer = setTimeout(() => fire(request), delay);
    pending = request;
    holdForCountdown();
  }

  function finish(active) {
    if (!active) return;
    if (pending?.reason === 'skip') cancelPending();
    arm('end', active);
  }

  function checkSkip() {
    if (!item || item.handled) return;
    const active = current();
    if (!active || !eligibleToSkip(active)) {
      if (pending?.reason === 'skip') cancelPending();
      item.waitingToPlay = false;
    } else if (!item.waitingToPlay) {
      arm('skip', active);
    }
  }

  const mediaListeners = {
    ended: protect(() => {
      if (config?.autoScroll) finish(current());
    }),
    loadedmetadata: protect(() => {
      if (!item) return;
      item.waitingForMetadata = false;
      checkSkip();
    }),
    durationchange: protect(checkSkip),
    play: protect(() => {
      holdForCountdown();
      if (!item?.waitingToPlay) return;
      item.waitingToPlay = false;
      checkSkip();
    }),
    playing: protect(holdForCountdown),
  };

  const manualNavigation = protect((event) => {
    if (!item || (!pending && !item.advanceRetry) || item.url !== location.href || isOwnNode(event.target)) return;
    if (event.type === 'keydown' &&
        (!NAVIGATION_KEYS.has(event.key) || event.target?.closest?.(EDITABLE))) return;
    const resume = pending?.pausedForCountdown && current()?.video;
    cancelPending();
    cancelAdvanceRetry();
    item.handled = true;
    resumeVideo(resume);
  });
  const manualEvents = ['wheel', 'touchmove', 'keydown'];

  function releaseItem() {
    cancelPending();
    if (!item) return;
    cancelAdvanceRetry();
    restoreLoop(item);
    for (const [event, listener] of Object.entries(mediaListeners)) {
      item.video.removeEventListener(event, listener);
    }
    item = null;
  }

  function teardown() {
    releaseItem();
    if (!watching) return;
    for (const event of manualEvents) window.removeEventListener(event, manualNavigation, true);
    window.removeEventListener('click', replayClick, true);
    watching = false;
  }

  function bindActive() {
    if (!running()) {
      teardown();
      return;
    }

    const active = locate();
    if (!active) {
      teardown();
      return;
    }
    if (!watching) {
      for (const event of manualEvents) {
        window.addEventListener(event, manualNavigation, { capture: true, passive: true });
      }
      window.addEventListener('click', replayClick, true);
      watching = true;
    }

    const { reel, video } = active;
    const { href, pathname } = location;
    const reused = item?.reel === reel && item.video === video;
    if (reused && item.pathname === pathname) {
      if (item.url !== href) {
        // A URL change within the same Short cancels its pending action.
        if (pending || item.waitingToPlay) item.handled = true;
        cancelPending();
        cancelAdvanceRetry();
        item.url = href;
      }
      syncLoop();
      return;
    }

    const waitingForMetadata = reused && item.source === video.currentSrc;
    releaseItem();
    item = {
      reel,
      video,
      player: active.player ?? reel,
      pathname,
      url: href,
      source: video.currentSrc,
      waitingForMetadata,
    };
    for (const [event, listener] of Object.entries(mediaListeners)) {
      video.addEventListener(event, listener);
    }
    syncLoop();
  }

  const shortsScan = protect(() => {
    bindActive();
    checkSkip();
  });

  return {
    applyShortsSettings: protect((next) => {
      const resume = pending?.pausedForCountdown && (!next?.enabled || !next.autoScroll) &&
        current()?.video;
      config = next;
      if (pending?.reason === 'end' && !config?.autoScroll) cancelPending();
      if (item?.advanceRetry && !behaviorEnabled(item.advanceRetry.reason)) cancelAdvanceRetry();
      bindActive();
      checkSkip();
      resumeVideo(resume);
    }),
    shortsScan,
    shortsNavigate: shortsScan,
  };
}
