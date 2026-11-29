export const MAX_POSITIONS = 500;
/** Positions expire after 90 days. */
export const TTL_MS = 90 * 24 * 60 * 60 * 1000;

/** A stored position is worth restoring between 10 s and 15 s before the end. */
export function shouldRestore(position, duration) {
  if (!position || !Number.isFinite(position.t) || !Number.isFinite(duration)) return false;
  return position.t >= 10 && position.t <= duration - 15;
}

/** Drop expired entries and keep only the newest `MAX_POSITIONS`. */
export function prunePositions(map, now = Date.now()) {
  const entries = Object.entries(map || {}).filter(
    ([, position]) =>
      position &&
      Number.isFinite(position.at) &&
      Number.isFinite(position.t) &&
      now - position.at <= TTL_MS,
  );
  entries.sort((a, b) => b[1].at - a[1].at);
  return Object.fromEntries(entries.slice(0, MAX_POSITIONS));
}

/**
 * What to do with the resume position for the current video.
 *
 * `wait` while the duration is unknown or an ad is playing: an ad uses the
 * same `<video>` element with a short duration, and seeking then would restore
 * the movie position into the ad. `skip` once the decision is made for this
 * video, `restore` to apply the stored position.
 * @param {{done?: boolean, resume?: boolean, ad?: boolean, duration?: number}} input
 * @returns {'wait'|'skip'|'restore'}
 */
export function resumeStep({ done, resume, ad, duration } = {}) {
  if (done) return 'skip';
  if (!Number.isFinite(duration)) return 'wait';
  if (ad) return 'wait';
  if (!resume) return 'skip';
  return 'restore';
}

/** Prune the in-memory map this often; the stored copy is pruned on write. */
const PRUNE_EVERY_MS = 5 * 60 * 1000;

/**
 * Wrapper around persisted positions with one in-memory copy.
 *
 * `savePosition` runs on every `timeupdate` (each 5 s) and used to re-read and
 * re-parse the whole stored map first. The cache makes a save a single write;
 * the trade-off is that a position saved by another tab is not picked up until
 * this one reads the page again — positions are per video and per device, so
 * that is harmless.
 *
 * @param {() => object} read  returns the stored map
 * @param {(map: object) => boolean} write  persists the map, returns success
 */
export function createPositionStore(read, write, now = Date.now) {
  let cache = null;
  let prunedAt = 0;

  function load() {
    if (!cache) {
      cache = prunePositions(read(), now());
      prunedAt = now();
      return cache;
    }
    if (now() - prunedAt >= PRUNE_EVERY_MS) {
      cache = prunePositions(cache, now());
      prunedAt = now();
    }
    return cache;
  }

  function persist(map) {
    cache = map;
    return write(map);
  }

  return {
    get(videoId) {
      return load()[videoId] || null;
    },
    save(videoId, seconds) {
      if (!videoId || !Number.isFinite(seconds) || seconds < 10) return true;
      const map = { ...load(), [videoId]: { t: Math.round(seconds), at: now() } };
      return persist(prunePositions(map, now()));
    },
    clear(videoId) {
      if (!videoId) return true;
      const map = load();
      if (!(videoId in map)) return true;
      const next = { ...map };
      delete next[videoId];
      return persist(next);
    },
  };
}
