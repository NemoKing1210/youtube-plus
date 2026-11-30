import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const {
  MAX_WATCHED,
  TTL_MS,
  WATCHED_AT,
  WATCHED_KEY,
  createWatchedStore,
  formatWatchedDate,
  isWatched,
  markWatched,
  pruneWatched,
  reachedWatched,
  unmarkWatched,
} = await import('../src/core/watched.js');

const DAY = 24 * 60 * 60 * 1000;

test('the store keeps a bounded, expiring list of video ids', () => {
  assert.equal(WATCHED_KEY, 'yp_watched_v1');
  assert.equal(MAX_WATCHED, 5000);
  assert.equal(TTL_MS, 180 * DAY);
  assert.equal(WATCHED_AT, 0.9);
});

test('pruning drops expired and malformed entries and keeps the newest', () => {
  const now = 1_000 * DAY;
  const map = {
    fresh: { at: now - DAY },
    old: { at: now - TTL_MS - 1 },
    broken: { at: 'x' },
    none: null,
  };
  assert.deepEqual(pruneWatched(map, now), { fresh: { at: now - DAY } });
  assert.deepEqual(pruneWatched(null, now), {});
});

test('the cap keeps the 5000 most recently watched videos', () => {
  const now = 1_000 * DAY;
  const map = {};
  for (let i = 0; i < MAX_WATCHED + 5; i += 1) map[`v${i}`] = { at: now - i };
  const pruned = pruneWatched(map, now);
  assert.equal(Object.keys(pruned).length, MAX_WATCHED);
  assert.ok('v0' in pruned);
  assert.ok(!(`v${MAX_WATCHED}` in pruned));
});

test('isWatched reads the entry and honours expiry', () => {
  const now = 1_000 * DAY;
  const map = { fresh: { at: now - DAY }, old: { at: now - TTL_MS - 1 } };
  assert.equal(isWatched(map, 'fresh', now), true);
  assert.equal(isWatched(map, 'old', now), false);
  assert.equal(isWatched(map, 'missing', now), false);
  assert.equal(isWatched(map, '', now), false);
  assert.equal(isWatched(null, 'fresh', now), false);
});

test('mark and unmark return new maps and never touch the input', () => {
  const now = 1_000 * DAY;
  const before = { a: { at: now - DAY } };
  const marked = markWatched(before, 'b', now);
  assert.deepEqual(marked, { a: { at: now - DAY }, b: { at: now } });
  assert.deepEqual(before, { a: { at: now - DAY } });
  assert.deepEqual(unmarkWatched(marked, 'a'), { b: { at: now } });
  assert.deepEqual(markWatched(before, '', now), before);
  assert.deepEqual(unmarkWatched(before, ''), before);
});

test('a video counts as watched from 90% to the end', () => {
  assert.equal(reachedWatched(0, 100), false);
  assert.equal(reachedWatched(89.9, 100), false);
  assert.equal(reachedWatched(90, 100), true);
  assert.equal(reachedWatched(100, 100), true);
  assert.equal(reachedWatched(0, 0), false);
  assert.equal(reachedWatched(10, Number.POSITIVE_INFINITY), false);
  assert.equal(reachedWatched(NaN, 100), false);
  assert.equal(reachedWatched(10, undefined), false);
  assert.equal(reachedWatched(-1, 100), false);
});

test('the store keeps one in-memory map and writes through', () => {
  let stored = { old: { at: 1 } };
  let writes = 0;
  let clock = 10 * DAY;
  const store = createWatchedStore(
    () => stored,
    (map) => {
      stored = map;
      writes += 1;
      return true;
    },
    () => clock,
  );
  assert.equal(store.size(), 1);
  assert.equal(store.has('old'), true);
  assert.equal(store.mark('new'), true);
  assert.equal(writes, 1);
  assert.deepEqual(stored.new, { at: 10 * DAY });

  assert.equal(store.unmark('old'), true);
  assert.deepEqual(stored, { new: { at: 10 * DAY } });

  clock += TTL_MS + 1;
  assert.equal(store.has('new'), false, 'expired entries are not reported');
  assert.equal(store.clear(), true);
  assert.deepEqual(stored, {});
  assert.equal(store.size(), 0);
});

test('a rejected write still reports failure', () => {
  const store = createWatchedStore(() => ({}), () => false, () => 0);
  assert.equal(store.mark('x'), false);
});

test('the stored date is formatted for people', () => {
  const at = Date.UTC(2026, 10, 30, 12);
  assert.equal(formatWatchedDate(at, 'en-US'), 'Nov 30, 2026');
  assert.equal(formatWatchedDate(NaN, 'en-US'), '');
  assert.equal(formatWatchedDate(undefined, 'en-US'), '');
});
