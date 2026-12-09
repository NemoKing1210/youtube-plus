import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BUCKETS,
  MEDIUM_MAX,
  SHORT_MAX,
  bucketFor,
  classify,
  kindFor,
} from '../src/features/feed/classify.js';
import { filterActive, matchesFilter } from '../src/features/feed/filter.js';

test('bucket boundaries are under a minute, up to twenty, then long', () => {
  assert.equal(SHORT_MAX, 60);
  assert.equal(MEDIUM_MAX, 1200);
  for (const [seconds, bucket] of [
    [0, 'short'],
    [59, 'short'],
    [60, 'medium'],
    [61, 'medium'],
    [1199, 'medium'],
    [1200, 'medium'],
    [1201, 'long'],
    [7200, 'long'],
  ]) {
    assert.equal(bucketFor(seconds), bucket, String(seconds));
  }
  for (const value of [null, undefined, NaN, Infinity, -1, '60']) {
    assert.equal(bucketFor(value), 'unknown', String(value));
  }
  assert.deepEqual(BUCKETS, ['short', 'medium', 'long']);
});

test('live, upcoming and premiere badges win over the link', () => {
  assert.equal(kindFor({ href: '/shorts/x', badges: ['LIVE'] }), 'live');
  assert.equal(kindFor({ href: '/watch?v=1', badges: ['upcoming'] }), 'upcoming');
  assert.equal(kindFor({ href: '/watch?v=1', badges: ['PREMIERE'] }), 'premiere');
  assert.equal(kindFor({ href: '/shorts/x', badges: [] }), 'shorts');
  assert.equal(kindFor({ href: '/watch?v=1', badges: [] }), 'video');
  assert.equal(kindFor({}), 'video');
});

test('a card without a duration is unknown and never lands in a bucket', () => {
  const missing = classify({ href: '/watch?v=1', badges: [], seconds: null });
  assert.deepEqual(missing, { kind: 'video', seconds: null, bucket: 'unknown' });

  const cfg = { enabled: true, filterBuckets: ['short', 'medium', 'long'] };
  assert.equal(matchesFilter(missing, cfg), false);

  const known = classify({ href: '/watch?v=1', seconds: 61 });
  assert.deepEqual(known, { kind: 'video', seconds: 61, bucket: 'medium' });
});

test('filters only act when enabled and at least one rule is on', () => {
  assert.equal(filterActive({}), false);
  assert.equal(filterActive({ enabled: false, hideShorts: true }), false);
  assert.equal(filterActive({ enabled: true }), false);
  assert.equal(filterActive({ enabled: true, filterBuckets: [] }), false);
  assert.equal(filterActive({ enabled: true, hideShorts: true }), true);
  assert.equal(filterActive({ enabled: true, filterBuckets: ['long'] }), true);
  assert.equal(filterActive({ enabled: true, filterLive: true }), true);
  assert.equal(filterActive({ enabled: true, filterUpcoming: true }), true);
  assert.equal(filterActive({ enabled: true, minSeconds: 60 }), true);
  assert.equal(filterActive({ enabled: true, maxSeconds: 60 }), true);
});

test('kind, bucket and range rules match independently and combine', () => {
  const shorts = classify({ href: '/shorts/abc', seconds: 15 });
  const live = classify({ href: '/watch?v=1', badges: ['LIVE'], seconds: 120 });
  const upcoming = classify({ href: '/watch?v=1', badges: ['UPCOMING'] });
  const premiere = classify({ href: '/watch?v=1', badges: ['PREMIERE'], seconds: 30 });
  const long = classify({ href: '/watch?v=1', seconds: 3600 });

  const cfg = (patch) => ({ enabled: true, ...patch });
  assert.equal(matchesFilter(shorts, cfg({ hideShorts: true })), true);
  assert.equal(matchesFilter(long, cfg({ hideShorts: true })), false);
  assert.equal(matchesFilter(live, cfg({ filterLive: true })), true);
  assert.equal(matchesFilter(upcoming, cfg({ filterLive: true })), false);
  assert.equal(matchesFilter(upcoming, cfg({ filterUpcoming: true })), true);
  assert.equal(matchesFilter(premiere, cfg({ filterUpcoming: true })), true);
  assert.equal(matchesFilter(long, cfg({ filterUpcoming: true })), false);
  assert.equal(matchesFilter(shorts, cfg({ filterBuckets: ['short'] })), true);
  assert.equal(matchesFilter(long, cfg({ filterBuckets: ['short'] })), false);
  assert.equal(matchesFilter(long, cfg({ filterBuckets: ['short', 'long'] })), true);

  assert.equal(matchesFilter(live, cfg({ minSeconds: 60 })), false);
  assert.equal(matchesFilter(shorts, cfg({ minSeconds: 60 })), true);
  assert.equal(matchesFilter(long, cfg({ maxSeconds: 600 })), true);
  assert.equal(matchesFilter(shorts, cfg({ maxSeconds: 10 })), true);
  assert.equal(matchesFilter(shorts, cfg({ minSeconds: 10, maxSeconds: 60 })), false);

  // One rule matching is enough even when another would not.
  assert.equal(
    matchesFilter(shorts, cfg({ hideShorts: true, filterBuckets: ['long'] })),
    true,
  );
});
