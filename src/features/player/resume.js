import { POSITIONS_KEY } from '../../core/constants.js';
import { Codes, logError } from '../../core/debug.js';
import { getValue, setValue } from '../../core/storage.js';
import { createPositionStore, prunePositions, shouldRestore } from './positions.js';

/**
 * Persisted resume positions, one entry per video.
 *
 * The store keeps the map in memory, so the periodic `timeupdate` save is one
 * storage write instead of a read, a parse and a write on every tick.
 */
const store = createPositionStore(
  () => getValue(POSITIONS_KEY, {}),
  (map) => {
    const ok = setValue(POSITIONS_KEY, map);
    if (!ok) logError(Codes.PLAYER_POSITIONS, 'failed to persist video positions');
    return ok;
  },
);

/** Drop expired positions from the stored copy (on demand, e.g. diagnostics). */
export function loadPositions() {
  return prunePositions(getValue(POSITIONS_KEY, {}));
}

export function savePosition(videoId, seconds) {
  store.save(videoId, seconds);
}

export function readPosition(videoId) {
  return store.get(videoId);
}

export function clearPosition(videoId) {
  store.clear(videoId);
}

/** Seek once to the stored position. Returns whether a seek happened. */
export function restorePosition(player, video, videoId) {
  const position = readPosition(videoId);
  const duration = Number(player?.getDuration?.() ?? video?.duration);
  if (!shouldRestore(position, duration)) return false;
  if (typeof player?.seekTo === 'function') player.seekTo(position.t, true);
  else if (video) video.currentTime = position.t;
  return true;
}
