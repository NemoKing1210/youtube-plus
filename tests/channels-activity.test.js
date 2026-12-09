import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STALE_DAYS,
  buildStatusCss,
  classifyActivity,
  latestPublished,
  matchesStatusFilter,
  staleTargets,
} from '../src/features/channels/activity.js';

const now = Date.parse('2026-12-09T12:00:00Z');

test('activity flips to stale exactly at the threshold', () => {
  const at = (days) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString();
  assert.equal(classifyActivity({ published: at(179), now, staleDays: 180 }), 'active');
  assert.equal(classifyActivity({ published: at(180), now, staleDays: 180 }), 'stale');
  assert.equal(classifyActivity({ published: at(400), now, staleDays: 180 }), 'stale');
  assert.equal(classifyActivity({ published: at(29), now, staleDays: 30 }), 'active');
});

test('missing ids, failures, empty feeds and bad dates are unknown', () => {
  assert.equal(classifyActivity({ published: now, now, hasId: false }), 'unknown');
  assert.equal(classifyActivity({ published: now, now, failed: true }), 'unknown');
  assert.equal(classifyActivity({ now }), 'unknown');
  assert.equal(classifyActivity({ published: 'not a date', now }), 'unknown');
  assert.equal(classifyActivity(), 'unknown');
});

test('the threshold is clamped to the setting range', () => {
  const at = new Date(now - 40 * 24 * 60 * 60 * 1000).toISOString();
  assert.equal(classifyActivity({ published: at, now, staleDays: 1 }), 'stale');
  assert.equal(STALE_DAYS.min, 30);
  assert.equal(STALE_DAYS.max, 730);
});

test('latestPublication reads the newest valid entry only', () => {
  assert.equal(latestPublished([]), 0);
  assert.equal(latestPublished([{ published: '2026-01-01T00:00:00Z' }, { published: '2026-06-01T00:00:00Z' }]), Date.parse('2026-06-01T00:00:00Z'));
  assert.equal(latestPublished([{ published: 'nope' }]), 0);
  assert.equal(latestPublished(null), 0);
});

test('filters keep unknown visible unless a concrete status is asked for', () => {
  assert.equal(matchesStatusFilter('unknown', 'all'), true);
  assert.equal(matchesStatusFilter('unknown', 'stale'), false);
  assert.equal(matchesStatusFilter('unknown', 'active'), false);
  assert.equal(matchesStatusFilter('stale', 'stale'), true);
  assert.equal(matchesStatusFilter('active', 'stale'), false);
  assert.equal(buildStatusCss('all'), '');
  const staleCss = buildStatusCss('stale');
  assert.ok(staleCss.includes('"active"'));
  assert.ok(staleCss.includes('"unknown"'));
  assert.ok(!staleCss.includes('"stale"'));
});

test('only stale channels with an id become unsubscribe targets', () => {
  const entries = [
    { status: 'stale', id: 'UC1' },
    { status: 'stale', id: '' },
    { status: 'unknown', id: 'UC2' },
    { status: 'active', id: 'UC3' },
  ];
  assert.deepEqual(staleTargets(entries).map((entry) => entry.id), ['UC1']);
  assert.deepEqual(staleTargets(null), []);
});
