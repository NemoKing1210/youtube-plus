import { WATCHED_KEY } from './constants.js';
import { getValue, setValue } from './storage.js';

/**
 * Local watched history.
 *
 * YouTube only draws a resume marker for a partially played video, so a video
 * watched to the end is never marked. This is a device-local list of finished
 * video ids, used by the watched mark and the "hide watched" rules. It is
 * intentionally not part of the settings backup.
 */

export { WATCHED_KEY };
export const MAX_WATCHED = 5000;
/** Entries expire after 180 days, twice the resume-position window. */
export const TTL_MS = 180 * 24 * 60 * 60 * 1000;
/** A video counts as watched from 90% on; `ended` always counts. */
export const WATCHED_AT = 0.9;

/** Drop expired/malformed entries and keep only the newest `MAX_WATCHED`. */
export function pruneWatched(map, now = Date.now()) {
  const entries = Object.entries(map || {}).filter(
    ([, entry]) => entry && Number.isFinite(entry.at) && now - entry.at <= TTL_MS,
  );
  entries.sort((a, b) => b[1].at - a[1].at);
  return Object.fromEntries(entries.slice(0, MAX_WATCHED));
}

/** Whether the map holds a live entry for this video. */
export function isWatched(map, videoId, now = Date.now()) {
  const entry = videoId ? map?.[videoId] : null;
  return Boolean(entry && Number.isFinite(entry.at) && now - entry.at <= TTL_MS);
}

/** New map with this video marked as watched now. */
export function markWatched(map, videoId, now = Date.now()) {
  if (!videoId) return map || {};
  return pruneWatched({ ...(map || {}), [videoId]: { at: now } }, now);
}

/** New map without this video. */
export function unmarkWatched(map, videoId) {
  if (!videoId || !map || !(videoId in map)) return map || {};
  const next = { ...map };
  delete next[videoId];
  return next;
}

/** True once playback reached the watched threshold. */
export function reachedWatched(currentTime, duration) {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) return false;
  if (currentTime < 0) return false;
  return currentTime / duration >= WATCHED_AT;
}

/**
 * Whether this cards config reads and writes the local history at all. The
 * cards master switch owns the history: the scan pass and the player's write
 * must ask the same question, or a disabled feature keeps recording.
 * @param {Record<string, unknown> | null | undefined} cfg
 */
export function shouldTrackWatched(cfg) {
  return cfg?.enabled === true && cfg.trackWatched === true;
}

/** A stored timestamp as a short local date, or '' when unusable. */
export function formatWatchedDate(at, locale) {
  if (!Number.isFinite(at)) return '';
  try {
    return new Intl.DateTimeFormat(locale || undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(at));
  } catch {
    return new Date(at).toISOString().slice(0, 10);
  }
}

/** Prune the in-memory copy this often; the stored copy is pruned on write. */
const PRUNE_EVERY_MS = 5 * 60 * 1000;

/**
 * One in-memory copy over the persisted map, like `player/positions.js`.
 *
 * @param {() => object} read  returns the stored map
 * @param {(map: object) => boolean} write  persists the map, returns success
 * @param {() => number} [now]
 */
export function createWatchedStore(read, write, now = Date.now) {
  let cache = null;
  let prunedAt = 0;

  function load() {
    if (!cache) {
      cache = pruneWatched(read(), now());
      prunedAt = now();
      return cache;
    }
    if (now() - prunedAt >= PRUNE_EVERY_MS) {
      cache = pruneWatched(cache, now());
      prunedAt = now();
    }
    return cache;
  }

  function persist(map) {
    cache = map;
    return write(map);
  }

  return {
    has(videoId) {
      return isWatched(load(), videoId, now());
    },
    get(videoId) {
      const map = load();
      return isWatched(map, videoId, now()) ? map[videoId] : null;
    },
    mark(videoId) {
      if (!videoId) return true;
      return persist(markWatched(load(), videoId, now()));
    },
    unmark(videoId) {
      if (!videoId) return true;
      return persist(unmarkWatched(load(), videoId));
    },
    clear() {
      return persist({});
    },
    size() {
      return Object.keys(load()).length;
    },
  };
}

/** The shared store over GM storage. */
export const watchedStore = createWatchedStore(
  () => getValue(WATCHED_KEY, {}) || {},
  (map) => setValue(WATCHED_KEY, map),
);
