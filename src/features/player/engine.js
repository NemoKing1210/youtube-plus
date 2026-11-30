import { SEL, VOLUME_KEY } from '../../core/constants.js';
import { Codes, logError, logInfo } from '../../core/debug.js';
import { emit } from '../../core/bus.js';
import { getFeatureSettings } from '../../core/settings.js';
import { getValue, setValue } from '../../core/storage.js';
import { reachedWatched, shouldTrackWatched, watchedStore } from '../../core/watched.js';
import { ensurePipButton, removePipButton } from './pip.js';
import {
  removeExtraButtons,
  resetExtraButtonState,
  syncExtraButtons,
} from './extra-buttons.js';
import { applyFilterStyle } from './filter-style.js';
import { applyCinema, resetCinema } from './cinema.js';
import { ensureFitButton, removeFitButton, resetFit } from './fit.js';
import { isWatchPage, shouldForceTheater } from './theater.js';
import {
  ensureScreenshotButton,
  removeScreenshotButton,
  syncScreenshotVisibility,
} from './screenshot.js';
import { bindPlayerHotkeys, unbindPlayerHotkeys } from './hotkeys.js';
import { applyLoop } from './loop.js';
import { qualityLevel } from './quality.js';
import { clearPosition, restorePosition, savePosition } from './resume.js';
import { resumeStep } from './positions.js';
import { clampVolume, shouldPersistVolume, volumeFromPercent } from './volume.js';

/**
 * Player lifecycle. YouTube reuses `#movie_player` across navigations, so all
 * state is keyed by video id and every application is guarded to run once per
 * video: a manual speed change by the user is never overwritten.
 */

const SAVE_EVERY_MS = 5000;
const QUALITY_VERIFY_MS = 2000;
const MAX_QUALITY_TRIES = 2;
const VOLUME_SAVE_MS = 500;

let cfg = null;
let state = freshState();
let boundVideo = null;
let lastSave = 0;
let qualityTimer = 0;
let volumeTimer = 0;
// Ad state lives on the player's class list, which fires no event; the
// screenshot button follows it through this observer.
let adObserver = null;
let adTarget = null;
// Value we assigned to the element ourselves; its `volumechange` must not be
// mistaken for a hand-set volume and persisted.
let suppressedVolume = null;

function freshState() {
  return {
    videoId: null,
    speedApplied: false,
    qualityTries: 0,
    restoreAttempted: false,
    volumeApplied: false,
    // Video id theater was attempted for; a manual exit is never overridden.
    theaterTried: null,
    // Video id already written to the watched history.
    watchedMarked: null,
  };
}

const playerEl = () => document.querySelector(SEL.player);
const videoEl = () => document.querySelector(SEL.video);

function videoIdOf(player) {
  const id = player?.getVideoData?.()?.video_id;
  if (id) return id;
  return new URL(location.href).searchParams.get('v') || null;
}

function applySpeed(player, video) {
  if (state.speedApplied) return;
  const rate = Number(cfg?.speed);
  if (!Number.isFinite(rate)) return;
  if (typeof player?.setPlaybackRate === 'function') player.setPlaybackRate(rate);
  else video.playbackRate = rate;
  state.speedApplied = true;
  logInfo('player', 'speed applied', { videoId: state.videoId, rate });
}

function applyQuality(player) {
  if (!cfg || cfg.quality === 'auto') {
    clearTimeout(qualityTimer);
    return;
  }
  if (state.qualityTries > 0) return;
  const level = qualityLevel(cfg.quality);
  if (!level) return;
  const videoId = state.videoId;
  state.qualityTries = 1;
  try {
    player.setPlaybackQualityRange?.(level, level);
  } catch {
    /* the player API is best-effort */
  }
  clearTimeout(qualityTimer);
  qualityTimer = setTimeout(() => {
    if (
      !cfg ||
      cfg.quality === 'auto' ||
      state.videoId !== videoId ||
      state.qualityTries >= MAX_QUALITY_TRIES
    ) {
      return;
    }
    try {
      if (player.getPlaybackQuality?.() === level) return;
      state.qualityTries = MAX_QUALITY_TRIES;
      player.setPlaybackQualityRange?.(level, level);
    } catch {
      /* ignore */
    }
  }, QUALITY_VERIFY_MS);
}

function isAdPlaying(player) {
  try {
    return player?.classList?.contains('ad-showing') === true
      || player?.classList?.contains('ad-interrupting') === true;
  } catch {
    return false;
  }
}

/** Follow the player's ad classes and re-attach if YouTube swaps the element. */
function watchPlayerAds() {
  const player = playerEl();
  if (!player) return;
  if (player !== adTarget) {
    adObserver?.disconnect();
    adTarget = player;
    adObserver = new MutationObserver(() => syncScreenshotVisibility(player));
    adObserver.observe(player, { attributes: true, attributeFilter: ['class'] });
  }
  syncScreenshotVisibility(player);
}

function stopAdWatch() {
  adObserver?.disconnect();
  adObserver = null;
  adTarget = null;
}

/** Enter theater once per video, and only while the user has not left it. */
function tryForceTheater(player) {
  const enabled = cfg?.theater === true;
  const page = isWatchPage(location.pathname) ? 'watch' : 'other';
  const videoId = state.videoId;
  const isTheater = Boolean(document.querySelector(`${SEL.watchFlexy}[theater]`));
  if (isTheater) {
    // Already there: remember it, so leaving theater later is not undone.
    if (enabled && page === 'watch' && videoId) state.theaterTried = videoId;
    return;
  }
  if (!shouldForceTheater({ enabled, page, isTheater, videoId, latched: state.theaterTried })) return;
  if (isAdPlaying(player)) return;
  const button = document.querySelector(SEL.playerSizeButton);
  if (!button) return;
  state.theaterTried = videoId;
  button.click();
  logInfo('player', 'theater forced', { videoId });
}

function applyResume(player, video) {
  const duration = Number(player?.getDuration?.() ?? video?.duration);
  // Do not latch while an ad is on: the ad reuses this <video> with its own
  // short duration, and once latched the real video would never be restored.
  const step = resumeStep({
    done: state.restoreAttempted,
    resume: cfg?.resume === true,
    ad: isAdPlaying(player),
    duration,
  });
  if (step === 'wait') return;
  state.restoreAttempted = true;
  if (step === 'skip') return;
  if (restorePosition(player, video, state.videoId)) {
    logInfo('player', 'position restored', { videoId: state.videoId });
  }
}

function applyVolume(video) {
  if (!cfg?.volumeEnabled || state.volumeApplied) return;
  const stored = cfg.rememberVolume ? getValue(VOLUME_KEY, null) : null;
  const volume =
    typeof stored === 'number' && Number.isFinite(stored)
      ? clampVolume(stored)
      : volumeFromPercent(cfg.volume);
  state.volumeApplied = true;
  // Assigning the current value fires no event, and there is nothing to
  // suppress; assigning a new one makes the matching `volumechange` ours.
  if (video.volume === volume) return;
  suppressedVolume = volume;
  video.volume = volume;
  logInfo('player', 'volume applied', { videoId: state.videoId, volume });
}

/** Apply every per-video preference exactly once. */
export function applyForVideo() {
  try {
    applyCurrentVideo();
  } catch (error) {
    logError(Codes.PLAYER_APPLY, 'failed to apply player settings', { error });
  }
}

function applyCurrentVideo() {
  if (!cfg || cfg.enabled === false) return;
  const player = playerEl();
  const video = videoEl();
  if (!player || !video) return;

  // Self-sufficient: re-enabling the feature (teardown detached the listeners)
  // and any DOM scan both restore the wiring here. Idempotent: binding the
  // same element returns early, and the single `loadedmetadata` handler is
  // this very `applyForVideo`, so no duplicate handler is installed.
  bindVideo(video);

  const id = videoIdOf(player);
  if (id && id !== state.videoId) {
    state = freshState();
    state.videoId = id;
  }
  if (!id) return;

  const duration = Number(player.getDuration?.() ?? video.duration);
  if (video.readyState < 1 && !Number.isFinite(duration)) return;

  applySpeed(player, video);
  applyQuality(player);
  applyResume(player, video);
  applyVolume(video);
  applyLoop(video, cfg.loop);
  applyCinema(cfg, player, video);
  tryForceTheater(player);
  if (cfg.screenshot) watchPlayerAds();
}

function onTimeUpdate() {
  maybeMarkWatched();
  if (!cfg?.enabled || !cfg.resume) return;
  const now = Date.now();
  if (now - lastSave < SAVE_EVERY_MS) return;
  lastSave = now;

  const player = playerEl();
  const video = videoEl();
  if (!video) return;
  const duration = Number(player?.getDuration?.() ?? video.duration);
  if (!Number.isFinite(duration)) return;

  if (duration - video.currentTime <= 5) clearPosition(state.videoId);
  else savePosition(state.videoId, video.currentTime);
}

function onEnded() {
  clearPosition(state.videoId);
  markCurrentWatched();
}

/**
 * Write the current video to the local watched history. The `ended` event
 * calls this directly; `timeupdate` calls `maybeMarkWatched`, which applies the
 * 90% rule. Ads reuse the <video> element and live streams have no duration, so
 * both are filtered out before anything is stored.
 */
function markCurrentWatched() {
  if (!cfg?.enabled || !state.videoId) return;
  if (state.watchedMarked === state.videoId) return;
  if (!shouldTrackWatched(getFeatureSettings('cards'))) return;
  const player = playerEl();
  if (isAdPlaying(player)) return;
  try {
    if (player?.getVideoData?.()?.isLive === true) return;
  } catch {
    return;
  }
  if (!watchedStore.mark(state.videoId)) return;
  state.watchedMarked = state.videoId;
  emit('watched:changed');
  logInfo('player', 'video marked watched', { videoId: state.videoId });
}

function maybeMarkWatched() {
  if (!cfg?.enabled || state.watchedMarked === state.videoId) return;
  if (!shouldTrackWatched(getFeatureSettings('cards'))) return;
  const video = boundVideo;
  const player = playerEl();
  if (!video || isAdPlaying(player)) return;
  const duration = Number(player?.getDuration?.() ?? video.duration);
  if (reachedWatched(video.currentTime, duration)) markCurrentWatched();
}

function onSeeked() {
  if (!cfg?.enabled || !cfg.resume || !boundVideo) return;
  if (boundVideo.currentTime < 10) clearPosition(state.videoId);
}

function onVolumeChange() {
  // Consume the one-shot suppression: the first event after our assignment is
  // the programmatic one; anything later is a genuine change.
  const applied = suppressedVolume;
  suppressedVolume = null;
  clearTimeout(volumeTimer);
  volumeTimer = 0;

  const video = boundVideo;
  if (!video) return;
  const persist = shouldPersistVolume({
    applied,
    current: video.volume,
    volumeEnabled: cfg?.volumeEnabled === true,
    rememberVolume: cfg?.rememberVolume === true,
  });
  if (!persist) return;
  // Capture the element that produced this change: if YouTube swaps the
  // <video> before the throttle fires, the save must be dropped rather than
  // persisting the replacement element's default volume.
  volumeTimer = setTimeout(() => {
    volumeTimer = 0;
    if (!cfg?.volumeEnabled || !cfg.rememberVolume || boundVideo !== video) return;
    setValue(VOLUME_KEY, video.volume);
  }, VOLUME_SAVE_MS);
}

function unbindVideo() {
  // Cancel any pending save even if no element is currently bound, so an
  // unbind/teardown never leaves a callback that could write stale state.
  clearTimeout(volumeTimer);
  volumeTimer = 0;
  suppressedVolume = null;
  if (!boundVideo) return;
  boundVideo.removeEventListener('loadedmetadata', applyForVideo);
  boundVideo.removeEventListener('timeupdate', onTimeUpdate);
  boundVideo.removeEventListener('seeked', onSeeked);
  boundVideo.removeEventListener('ended', onEnded);
  boundVideo.removeEventListener('volumechange', onVolumeChange);
  boundVideo = null;
}

function bindVideo(video) {
  if (!video || video === boundVideo) return;
  unbindVideo();
  boundVideo = video;
  video.addEventListener('loadedmetadata', applyForVideo);
  video.addEventListener('timeupdate', onTimeUpdate);
  video.addEventListener('seeked', onSeeked);
  video.addEventListener('ended', onEnded);
  video.addEventListener('volumechange', onVolumeChange);
}

export function resetPlayerState() {
  clearTimeout(qualityTimer);
  state = freshState();
  lastSave = 0;
}

function teardown() {
  clearTimeout(qualityTimer);
  clearTimeout(volumeTimer);
  volumeTimer = 0;
  stopAdWatch();
  removePipButton();
  removeExtraButtons();
  removeScreenshotButton();
  removeFitButton();
  resetCinema();
  applyFilterStyle(null);
  unbindPlayerHotkeys();
  unbindVideo();
  const video = videoEl();
  if (video) {
    video.playbackRate = 1;
    video.loop = false;
  }
  resetPlayerState();
}

/** React to settings changes (init + every save). */
export function applyPlayerSettings(next, prev) {
  cfg = next;
  if (!cfg || cfg.enabled === false) {
    teardown();
    return;
  }
  applyFilterStyle(cfg);
  applyCinema(cfg, playerEl(), videoEl());
  if (!prev || prev.enabled === false) resetPlayerState();
  if (prev && prev.speed !== next.speed) state.speedApplied = false;
  if (prev && prev.quality !== next.quality) state.qualityTries = 0;
  if (prev && prev.resume !== next.resume) state.restoreAttempted = false;
  if (
    prev &&
    (prev.volumeEnabled !== next.volumeEnabled ||
      prev.volume !== next.volume ||
      prev.rememberVolume !== next.rememberVolume)
  ) {
    state.volumeApplied = false;
  }
  if (prev && prev.loop !== next.loop) {
    const video = videoEl();
    if (video) applyLoop(video, cfg.loop);
  }

  if (cfg.pip) ensurePipButton();
  else removePipButton();

  syncExtraButtons(cfg);

  if (cfg.fitToWindow) ensureFitButton();
  else removeFitButton();

  if (cfg.screenshot) {
    ensureScreenshotButton();
    watchPlayerAds();
  } else {
    removeScreenshotButton();
    stopAdWatch();
  }

  if (cfg.hotkeysEnabled) bindPlayerHotkeys(cfg);
  else unbindPlayerHotkeys();

  applyForVideo();
}

/** Scan hook: attach to the current video and apply pending preferences. */
export function playerScan() {
  if (!cfg || cfg.enabled === false) return;
  const video = videoEl();
  if (!video) return;
  bindVideo(video);
  if (cfg.pip) ensurePipButton();
  syncExtraButtons(cfg);
  if (cfg.fitToWindow) ensureFitButton();
  applyCinema(cfg, playerEl(), video);
  if (cfg.screenshot) {
    ensureScreenshotButton();
    watchPlayerAds();
  }
  applyForVideo();
}

export function playerNavigate() {
  if (!cfg || cfg.enabled === false) return;
  applyFilterStyle(cfg);
  resetFit();
  resetExtraButtonState();
  syncExtraButtons(cfg);
  applyCinema(cfg, playerEl(), videoEl());
  const urlId = new URL(location.href).searchParams.get('v');
  if (!urlId || urlId !== state.videoId) resetPlayerState();
  setTimeout(applyForVideo, 0);
}
