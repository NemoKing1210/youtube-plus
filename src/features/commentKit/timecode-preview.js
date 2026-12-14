import { SEL } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { timeLabel } from '../../core/parse.js';

/**
 * A pointer press shorter than this keeps the seek (a normal click); a longer
 * hold previews from the timestamp and returns to the saved position.
 */
export const HOLD_PREVIEW_MS = 220;

/** The one preview the page can run at a time. */
let active = null;

/** The playback position and pause state a preview must put back afterwards. */
export function capturePlayback(video) {
  if (!video) return null;
  return { time: Number(video.currentTime) || 0, paused: video.paused === true };
}

/** Seek through YouTube's player API when reachable, else the video element. */
export function seekPlayer(player, video, seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return false;
  if (typeof player?.seekTo === 'function') {
    try {
      player.seekTo(seconds, true);
      return true;
    } catch {
      /* fall through to the video element */
    }
  }
  if (!video) return false;
  try {
    video.currentTime = seconds;
    return true;
  } catch {
    return false;
  }
}

function play(video) {
  try {
    // Some browsers return a promise and reject when autoplay is blocked; the
    // preview still restores correctly, so the rejection is not an error here.
    const result = video.play();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch {
    /* playback stays where it is */
  }
}

/**
 * Finish a preview: seek back unless the press was a tap, then restore the
 * pause state the video had before the preview started.
 */
export function settlePlayback(player, video, saved, keepTime) {
  if (!video || !saved) return;
  if (!keepTime) seekPlayer(player, video, saved.time);
  if (saved.paused) video.pause();
  else play(video);
}

function resolve(page) {
  const player = page?.querySelector?.(SEL.player) || null;
  const video = player?.querySelector?.('video') || null;
  return { player, video };
}

/**
 * Mark the held timestamp and give it the same pulsing dot the player badge
 * shows. The dot follows the time so the timestamp reads left to right.
 */
function markTrigger(trigger) {
  if (!trigger?.isConnected) return;
  trigger.classList.add('yp-ck-time-active');
  if (trigger.querySelector('.yp-ck-time-dot')) return;
  const dot = el('span', 'yp-ck-preview-dot yp-ck-time-dot');
  // Decoration: the button's label already names the timestamp.
  dot.setAttribute('aria-hidden', 'true');
  trigger.append(dot);
}

function unmarkTrigger(trigger) {
  trigger?.classList.remove('yp-ck-time-active');
  trigger?.querySelector('.yp-ck-time-dot')?.remove();
}

function markStart(state) {
  const { player, trigger, seconds } = state;
  if (!player) return;
  player.classList.add('yp-ck-previewing');
  markTrigger(trigger);
  const frame = el('div', 'yp-ck-preview-frame');
  frame.setAttribute('aria-hidden', 'true');
  player.append(frame);
  state.frame = frame;
  const badge = el('div', 'yp-ck-preview-badge');
  // Purely visual: the control keeps its normal accessible click behaviour.
  badge.setAttribute('aria-hidden', 'true');
  badge.append(
    el('span', 'yp-ck-preview-dot'),
    el('span', '', t('commentKit.previewing', { time: timeLabel(seconds) })),
  );
  player.append(badge);
  state.badge = badge;
}

function markEnd(state) {
  state.player?.classList.remove('yp-ck-previewing');
  unmarkTrigger(state.trigger);
  state.frame?.remove();
  state.frame = null;
  state.badge?.remove();
  state.badge = null;
}

/**
 * Start a preview at `seconds`. Returns false when the player is not ready, so
 * the caller can leave the click to report the usual failure.
 */
export function beginTimecodePreview(page, seconds, trigger = null) {
  // Only one preview may own the player; a second press restores the first.
  endTimecodePreview({ keep: false });
  const { player, video } = resolve(page);
  const duration = video?.duration;
  if (!video || !Number.isFinite(duration) || duration <= 0) return false;
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > duration) return false;
  const saved = capturePlayback(video);
  if (!seekPlayer(player, video, seconds)) return false;
  const state = { page, player, video, trigger, seconds, saved, badge: null, frame: null };
  active = state;
  markStart(state);
  play(video);
  return true;
}

/**
 * End the active preview. `keep` leaves playback at the timestamp (a tap) and
 * only restores the pause state; otherwise the saved position comes back.
 */
export function endTimecodePreview({ keep = true } = {}) {
  if (!active) return;
  const state = active;
  active = null;
  settlePlayback(state.player, state.video, state.saved, keep);
  markEnd(state);
}

/** Release a preview when its page session goes away mid-hold. */
export function releaseTimecodePreview() {
  endTimecodePreview({ keep: false });
}

/** True while a held timestamp owns playback. */
export function isTimecodePreviewActive() {
  return Boolean(active);
}

/**
 * The position the page should keep following while a preview runs. Playback
 * seeks forward and plays, but comment UI that follows the playhead must stay
 * on the moment the press started from until the preview ends.
 */
export function timecodePreviewAnchor() {
  return active ? active.saved.time : null;
}

/** The timestamp a preview is playing from, or null when none runs. */
export function timecodePreviewTarget() {
  return active ? active.seconds : null;
}

/**
 * Wire a timestamp control. Pressing it previews from that second and holding
 * keeps playing; releasing restores where playback was. A short press is still
 * a normal click: it keeps the seek and fires `commit` (which also reports a
 * seek the preview could not start).
 */
export function bindTimecodeControl(node, page, seconds, commit) {
  let pointerId = null;
  let startedAt = 0;
  let previewing = false;
  let suppressClickUntil = 0;

  function detach() {
    window.removeEventListener('pointerup', release, true);
    window.removeEventListener('pointercancel', cancel, true);
    window.removeEventListener('blur', cancel);
  }

  function release(event) {
    if (!previewing) return;
    if (pointerId !== null && event?.pointerId !== undefined && event.pointerId !== pointerId) return;
    previewing = false;
    pointerId = null;
    detach();
    const held = performance.now() - startedAt >= HOLD_PREVIEW_MS;
    endTimecodePreview({ keep: !held });
    // The release still produces a click. This control already performed that
    // seek, so the follow-up click is swallowed instead of seeking twice.
    suppressClickUntil = performance.now() + 400;
  }

  function cancel() {
    if (!previewing) return;
    previewing = false;
    pointerId = null;
    detach();
    endTimecodePreview({ keep: false });
    // A cancelled gesture must not turn into a permanent seek on release.
    suppressClickUntil = performance.now() + 400;
  }

  function press(event) {
    if (event.isPrimary === false) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (previewing) return;
    pointerId = event.pointerId ?? null;
    startedAt = performance.now();
    previewing = beginTimecodePreview(page, seconds, node);
    if (!previewing) {
      pointerId = null;
      return;
    }
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', cancel, true);
    window.addEventListener('blur', cancel);
  }

  node.addEventListener('pointerdown', press);
  node.addEventListener('click', (event) => {
    if (performance.now() < suppressClickUntil) {
      suppressClickUntil = 0;
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    commit();
  });
}
