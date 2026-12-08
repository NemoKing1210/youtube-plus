import { SEL } from '../../core/constants.js';
import { parseTimestamp } from '../../core/parse.js';
import { commentComparator } from './search.js';

const TOKENS = /(?:https?:\/\/|www\.)[^\s]+|[\p{Nd}０-９]+(?::[\p{Nd}０-９]+){1,}/giu;
// A timestamp glued to an identifier (`v0:05`), a path (`/0:05`), an IP, an
// equation or a range (`1-0:05`) is not a seek target. A space-separated dash
// is sentence punctuation, so a dash or dot only blocks next to another digit.
const INVALID_NEIGHBOR = /[\p{L}\p{N}_:/=+]/u;

/** True when the character at `index` joins the timestamp into a larger token. */
function glued(text, index, step) {
  const char = text[index];
  if (!char) return false;
  if (INVALID_NEIGHBOR.test(char)) return true;
  if (char === '-' || char === '.') return /\p{Nd}/u.test(text[index + step] || '');
  return false;
}
export const HEATMAP_MARKER_SIZE = 24;

export function parseTimestamps(text, duration = Infinity) {
  const times = new Map();
  for (const match of text.matchAll(TOKENS)) {
    const raw = match[0];
    if (glued(text, match.index - 1, -1) || glued(text, match.index + raw.length, 1)) continue;
    const seconds = parseTimestamp(raw);
    if (seconds === null || seconds > duration || times.has(seconds)) continue;
    times.set(seconds, { raw, seconds });
  }
  return [...times.values()].sort((a, b) => a.seconds - b.seconds);
}

/**
 * Split comment text into plain and timestamp runs for inline rendering.
 * Unlike `parseTimestamps`, every occurrence is kept so the text reads back
 * unchanged, and URLs or prefixed numbers stay plain. A run has `seconds: null`
 * when it is not a timestamp.
 */
export function timestampSegments(text, duration = Infinity) {
  const value = typeof text === 'string' ? text : '';
  const segments = [];
  let position = 0;
  for (const match of value.matchAll(TOKENS)) {
    const raw = match[0];
    if (glued(value, match.index - 1, -1) || glued(value, match.index + raw.length, 1)) continue;
    const seconds = parseTimestamp(raw);
    if (seconds === null || seconds > duration) continue;
    if (match.index > position) segments.push({ text: value.slice(position, match.index), seconds: null });
    segments.push({ text: raw, seconds });
    position = match.index + raw.length;
  }
  if (position < value.length) segments.push({ text: value.slice(position), seconds: null });
  return segments.length ? segments : [{ text: value, seconds: null }];
}

export function buildTimedIndex(comments, duration) {
  return comments.flatMap((comment) => parseTimestamps(comment.text, duration)
    .map(({ seconds }) => ({ comment, seconds }))).sort((a, b) => a.seconds - b.seconds);
}

/**
 * Order and truncate the runs of comments that share a timestamp. Every timed
 * surface reads the same limited index, so the Timeline, the player cards and
 * the seekbar previews cannot disagree. `limit` 0 keeps every comment.
 */
export function limitTimedIndex(index, { limit = 0, sort = 'likes' } = {}) {
  const cap = Math.trunc(Number(limit));
  const max = Number.isFinite(cap) && cap > 0 ? cap : Infinity;
  const compare = commentComparator(sort);
  const out = [];
  let start = 0;
  for (let i = 1; i <= index.length; i++) {
    if (i < index.length && index[i].seconds === index[start].seconds) continue;
    const run = index.slice(start, i);
    if (run.length > 1) run.sort((a, b) => compare(a.comment, b.comment));
    out.push(...run.slice(0, max));
    start = i;
  }
  return out;
}

/** The timestamp index for a set of comments, limited and ordered by settings. */
export function timedIndexFor(comments, duration, settings = {}) {
  return limitTimedIndex(buildTimedIndex(comments, duration), {
    limit: settings.timestampLimit,
    sort: settings.timestampSort,
  });
}

export function groupTimedComments(index, start = 0, end = index.length) {
  const groups = [];
  for (let offset = start; offset < Math.min(end, index.length); offset++) {
    const { comment, seconds } = index[offset];
    const last = groups.at(-1);
    if (last?.seconds === seconds) last.comments.push(comment);
    else groups.push({ seconds, offset, comments: [comment] });
  }
  return groups;
}

export function timedGroupAt(groups, at) {
  if (!Number.isFinite(at)) return -1;
  let low = 0;
  let high = groups.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (groups[middle].seconds <= at) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

export function findTimedComments(index, at, lookBehind = 2, lookAhead = lookBehind) {
  if (!Number.isFinite(at)) return [];
  let low = 0;
  let high = index.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (index[middle].seconds < at - lookBehind) low = middle + 1;
    else high = middle;
  }
  const matches = [];
  const added = new Set();
  for (let i = low; i < index.length && index[i].seconds <= at + lookAhead; i++) {
    const match = index[i];
    if (added.has(match.comment.id)) continue;
    matches.push(match);
    added.add(match.comment.id);
  }
  return matches;
}

/**
 * Number of seekbar buckets: the widest count that keeps markers from
 * overlapping, optionally capped by the `heatmapLimit` setting (0 = automatic).
 */
export function heatmapSlots(width, limit = 0) {
  const spacing = Math.floor(Number(width) / HEATMAP_MARKER_SIZE);
  const automatic = Math.max(1, Math.min(100, Number.isFinite(spacing) ? spacing : 1));
  const capped = Math.trunc(Number(limit));
  return Number.isFinite(capped) && capped > 0 ? Math.min(automatic, capped) : automatic;
}

export function heatmapBuckets(index, duration, count = 100) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(count) || count <= 0) return [];
  const buckets = Array.from({ length: count }, () => new Map());
  for (const entry of index) {
    const { comment, seconds } = entry;
    if (seconds < 0 || seconds > duration) continue;
    const bucket = buckets[Math.min(count - 1, Math.floor(seconds / duration * count))];
    if (!bucket.has(comment.id)) bucket.set(comment.id, entry);
  }
  return buckets.flatMap((bucket, slot) => {
    if (!bucket.size) return [];
    const entries = [...bucket.values()];
    return [{ start: entries[0].seconds, percent: (slot + .5) / count * 100, entries }];
  });
}

export function seekTo(page, seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return false;
  const player = page?.querySelector(SEL.player);
  const video = player?.querySelector('video');
  const duration = video?.duration;
  // A zero or negative duration is a player that has not loaded yet; seeking
  // it would silently do nothing, so report the failure instead.
  if (!video || !Number.isFinite(duration) || duration <= 0 || seconds > duration) return false;
  // Userscript isolated worlds can hide YouTube's player API.
  if (typeof player.seekTo === 'function') player.seekTo(seconds, true);
  else video.currentTime = seconds;
  return true;
}
