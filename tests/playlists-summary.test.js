import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, summarize } from '../src/features/playlists/summary.js';

const UNITS = { hours: 'h', minutes: 'min', lessThanMinute: '< 1 min' };

test('durations format in hours and minutes', () => {
  for (const [seconds, text] of [
    [0, '< 1 min'],
    [59, '< 1 min'],
    [60, '1 min'],
    [120, '2 min'],
    [3600, '1 h'],
    [3660, '1 h 1 min'],
    [3720, '1 h 2 min'],
    [5400, '1 h 30 min'],
    [5400 + 59, '1 h 30 min'],
    [7200, '2 h'],
  ]) {
    assert.equal(formatDuration(seconds, UNITS), text, String(seconds));
  }
  for (const value of [null, undefined, NaN, -1, '60']) {
    assert.equal(formatDuration(value, UNITS), '', String(value));
  }
  assert.equal(formatDuration(3600), '1 h');
});

test('summarize counts items and sums only known durations', () => {
  const items = [
    { seconds: 60 },
    { seconds: 120 },
    { seconds: null },
    { seconds: 3600 },
  ];
  assert.deepEqual(summarize(items), { total: 4, known: 3, seconds: 3780 });
  assert.deepEqual(summarize([]), { total: 0, known: 0, seconds: 0 });
  assert.deepEqual(summarize(null), { total: 0, known: 0, seconds: 0 });
  assert.deepEqual(summarize([{ seconds: -5 }, {}]), { total: 2, known: 0, seconds: 0 });
});
