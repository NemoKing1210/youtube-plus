import { parseTimestamp } from '../../core/parse.js';
import { videoIdFromHref } from '../../core/video.js';
import { WATCHED_AT } from '../../core/watched-constants.js';

/**
 * Playlist rows.
 *
 * The full playlist page (`ytd-playlist-video-renderer`) and the watch-page
 * panel (`ytd-playlist-panel-video-renderer`) render different DOM but carry
 * the same facts. Everything here is pure: the reader takes a node, the
 * normalizer takes plain values, so the matching rules are testable without a
 * browser.
 */

export const PLAYLIST_ITEM_SELECTOR =
  'ytd-playlist-video-renderer, ytd-playlist-panel-video-renderer';
export const ITEM_LINK_SELECTOR =
  'a#video-title, a#wc-endpoint, a[href*="/watch"], a[href*="youtu.be/"]';
export const ITEM_DURATION_SELECTOR =
  '#time-status span, ytd-thumbnail-overlay-time-status-renderer #text, span.ytd-thumbnail-overlay-time-status-renderer';
export const ITEM_PROGRESS_SELECTOR =
  'ytd-thumbnail-overlay-resume-playback-renderer #progress, #progress';

/** Ten-minute and one-hour split points for the duration filter. */
export const SHORT_MAX = 10 * 60;
export const MEDIUM_MAX = 60 * 60;

/** `'short' | 'medium' | 'long' | 'unknown'` for a length in seconds. */
export function bucketOfSeconds(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return 'unknown';
  if (seconds < SHORT_MAX) return 'short';
  if (seconds <= MEDIUM_MAX) return 'medium';
  return 'long';
}

/** The percentage in a resume-bar `style="width: 42%;"`, or null. */
export function parseProgress(style) {
  if (typeof style !== 'string') return null;
  const match = /width\s*:\s*([\d.]+)\s*%/u.exec(style);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value < 0 || value > 100) return null;
  return value;
}

/**
 * Normalize one playlist row.
 *
 * `watched` is true for a locally tracked finished video or a resume bar at
 * the shared 90 % threshold; a partially watched row is unwatched.
 */
export function playlistItem({
  index = 0,
  href = '',
  title = '',
  durationText = '',
  progress = null,
  tracked = false,
} = {}) {
  const videoId = videoIdFromHref(href);
  return {
    key: videoId || `item-${index}`,
    videoId,
    title: String(title || '').trim(),
    seconds: parseTimestamp(durationText),
    watched: tracked === true || (typeof progress === 'number' && progress >= WATCHED_AT * 100),
  };
}

/** Read one rendered playlist row. */
export function readPlaylistItem(node, { index = 0, isWatched = () => false } = {}) {
  const link = node.querySelector?.(ITEM_LINK_SELECTOR);
  const href = link?.getAttribute?.('href') || '';
  const title = link?.getAttribute?.('title') || link?.textContent || '';
  const durationText = node.querySelector?.(ITEM_DURATION_SELECTOR)?.textContent || '';
  const progress = parseProgress(
    node.querySelector?.(ITEM_PROGRESS_SELECTOR)?.getAttribute?.('style'),
  );
  const videoId = videoIdFromHref(href);
  return playlistItem({
    index,
    href,
    title,
    durationText,
    progress,
    tracked: videoId ? isWatched(videoId) === true : false,
  });
}
