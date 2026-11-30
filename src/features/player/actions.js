import { SPEED_STEP, stepSpeed } from './speed.js';

/**
 * Small player actions shared by the keyboard shortcuts and the extra control
 * buttons, so a seek or a speed step behaves identically however it is
 * triggered.
 */

export const SEEK_STEP = 10;

const VIDEO_ID = /^[A-Za-z0-9_-]{5,20}$/u;
const DEFAULT_ORIGIN = 'https://www.youtube.com';

/** A watch link that starts at the current second. Empty for an invalid id. */
export function timestampedUrl(videoId, seconds, origin = DEFAULT_ORIGIN) {
  const id = String(videoId ?? '');
  if (!VIDEO_ID.test(id)) return '';
  const at = Math.floor(Number(seconds));
  const start = Number.isFinite(at) && at > 0 ? at : 0;
  const base = String(origin || DEFAULT_ORIGIN).replace(/\/+$/u, '');
  return `${base}/watch?v=${id}&t=${start}s`;
}

/** Seek by `delta` seconds, clamped to the video. */
export function seekBy(player, video, delta) {
  const duration = Number(player?.getDuration?.() ?? video?.duration);
  if (!video || !Number.isFinite(duration)) return;
  const target = Math.min(Math.max(0, video.currentTime + delta), duration);
  if (typeof player?.seekTo === 'function') player.seekTo(target, true);
  else video.currentTime = target;
}

export function applyRate(player, video, rate) {
  if (typeof player?.setPlaybackRate === 'function') player.setPlaybackRate(rate);
  else if (video) video.playbackRate = rate;
}

/** Step the speed by ±SPEED_STEP and return the rate that was applied. */
export function stepRate(player, video, direction) {
  const current = Number(video?.playbackRate);
  const rate = stepSpeed(Number.isFinite(current) ? current : 1, direction * SPEED_STEP);
  applyRate(player, video, rate);
  return rate;
}
