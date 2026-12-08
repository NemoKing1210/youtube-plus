import { dedupeComments, normalizeComment } from './extract.js';

/**
 * Persistent comment cache, one storage key per video plus a small index.
 *
 * A single growing blob meant every save re-serialised every stored video: at
 * 50 videos × 2000 comments that was ~46 MB and 350 ms per write on the main
 * thread, on a timer while the panel loaded comments. Per-video keys keep a
 * write proportional to the one video that changed, and the index keeps the
 * LRU/TTL bookkeeping in O(videos) instead of O(comments). The index is read
 * fresh on every operation (it is tiny) so several open tabs stay consistent.
 *
 * `read(key)` / `write(key, value)` are the userscript storage adapter
 * (`GM_getValue` / `GM_setValue` in production, a plain object in tests).
 */

const VERSION = 2;
const TTL = 24 * 60 * 60 * 1000;
// A fully loaded 2,000-comment entry is roughly 1 MB, and storage managers cap
// the total: keeping ten videos bounds the cache near 10 MB instead of the
// ~23 MB twenty videos could reach.
const MAX_VIDEOS = 10;
const MAX_COMMENTS = 2000;

/** Storage keys stay ASCII `[a-z0-9_-]`; ids are video/community ids. */
const safeId = (value) => String(value ?? '').replace(/[^a-z0-9_-]/giu, '_').slice(0, 80);

export const COMMENT_CACHE_INDEX_KEY = 'yp_comment_cache_index_v1';
/** Storage key holding one video's cached comments. */
export const commentCacheKey = (videoId) => `yp_comment_cache_v1_${safeId(videoId)}`;

/** Extraction already normalizes; only raw test/import input needs a pass. */
const asRecord = (item) => (typeof item?.id === 'string' && item.id ? item : normalizeComment(item));

function validEntry(entry, now) {
  return Number.isFinite(entry?.at) && entry.at <= now && now - entry.at < TTL
    && Number.isFinite(entry.usedAt) && Array.isArray(entry.comments);
}

/** Drop ids whose entry is missing, expired or empty, and return usedAt map. */
function pruneIndex(videos, now) {
  const kept = new Map();
  for (const [videoId, usedAt] of Object.entries(videos || {})) {
    if (Number.isFinite(usedAt) && now - usedAt < TTL) kept.set(videoId, usedAt);
  }
  return kept;
}

/**
 * @param {(key: string) => unknown} read
 * @param {(key: string, value: unknown) => boolean} write
 * @param {() => number} [now]
 */
export function createCommentCache(read, write, now = Date.now) {
  function loadIndex(time) {
    const raw = read(COMMENT_CACHE_INDEX_KEY);
    const videos = raw?.version === VERSION && raw.videos && typeof raw.videos === 'object'
      && !Array.isArray(raw.videos) ? raw.videos : null;
    const kept = pruneIndex(videos, time);
    if (videos && kept.size !== Object.keys(videos).length) {
      // An id pruned from the index can never be looked up again, so its
      // payload must not stay in storage for the life of the script.
      for (const videoId of Object.keys(videos)) {
        if (!kept.has(videoId)) write(commentCacheKey(videoId), null);
      }
      write(COMMENT_CACHE_INDEX_KEY, { version: VERSION, videos: Object.fromEntries(kept) });
    }
    return kept;
  }

  function saveIndex(videos) {
    const newest = [...videos].sort(([, a], [, b]) => b - a).slice(0, MAX_VIDEOS);
    const kept = new Set(newest.map(([videoId]) => videoId));
    for (const [videoId] of videos) {
      if (!kept.has(videoId)) write(commentCacheKey(videoId), null);
    }
    return write(COMMENT_CACHE_INDEX_KEY, { version: VERSION, videos: Object.fromEntries(newest) });
  }

  function dropEntry(videoId, videos) {
    videos.delete(videoId);
    write(commentCacheKey(videoId), null);
    saveIndex(videos);
  }

  return {
    get(videoId) {
      const time = now();
      const videos = loadIndex(time);
      if (!videos.has(videoId)) return null;
      const entry = read(commentCacheKey(videoId));
      if (!validEntry(entry, time)) {
        dropEntry(videoId, videos);
        return null;
      }
      const comments = dedupeComments(entry.comments.slice(0, MAX_COMMENTS).map(normalizeComment))
        .filter(Boolean);
      if (!comments.length) {
        dropEntry(videoId, videos);
        return null;
      }
      // Reading counts as a use for the LRU order. The payload's own age (and
      // so its absolute TTL) is unchanged: only the small index is written,
      // never the comments just read.
      if (videos.get(videoId) < time) {
        videos.set(videoId, time);
        saveIndex(videos);
      }
      return comments;
    },

    put(videoId, comments) {
      const time = now();
      const videos = loadIndex(time);
      const snapshot = dedupeComments(comments.slice(0, MAX_COMMENTS).map(asRecord)).filter(Boolean);
      if (!snapshot.length) {
        if (videos.has(videoId)) dropEntry(videoId, videos);
        return true;
      }
      // The payload goes first: an index entry pointing at a failed write
      // would make the next read drop a video that was never stored.
      if (write(commentCacheKey(videoId), { at: time, usedAt: time, comments: snapshot }) === false) {
        return false;
      }
      videos.delete(videoId);
      videos.set(videoId, time);
      return saveIndex(videos);
    },
  };
}
