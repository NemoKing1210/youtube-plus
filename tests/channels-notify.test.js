import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTIFY_INTERVAL,
  NOTIFY_MAX,
  clearPending,
  inQuietHours,
  normalizeNotifySettings,
  normalizeState,
  planCheck,
  selectChannels,
  shouldPoll,
} from '../src/features/channels/notify-core.js';

const at = (iso) => Date.parse(iso);
const video = (id, iso, title = id) => ({ id, title, published: new Date(iso).toISOString() });
const channel = (id, handle = '') => ({ id: `UC${id}`, handle });

const settings = (over = {}) => ({
  notify: true,
  notifyScope: 'groups',
  notifyInterval: 30,
  notifyQuietFrom: '',
  notifyQuietTo: '',
  notifyMax: 5,
  ...over,
});

const feed = (channelId, videos) => [{
  channel: { id: channelId, name: channelId },
  id: channelId,
  videos,
  failed: false,
}];

test('quiet hours wrap across midnight and reject incomplete times', () => {
  assert.equal(inQuietHours(23 * 60, '22:00', '08:00'), true);
  assert.equal(inQuietHours(7 * 60 + 59, '22:00', '08:00'), true);
  assert.equal(inQuietHours(8 * 60, '22:00', '08:00'), false);
  assert.equal(inQuietHours(12 * 60, '09:00', '17:00'), true);
  assert.equal(inQuietHours(18 * 60, '09:00', '17:00'), false);
  assert.equal(inQuietHours(12 * 60, '', '17:00'), false);
  assert.equal(inQuietHours(12 * 60, '9:00', '9:00'), false);
  assert.equal(inQuietHours(12 * 60, 'nope', '17:00'), false);
});

test('polling needs the switch, a visible page and a due interval', () => {
  const now = at('2026-12-09T12:00:00Z');
  const base = { settings: settings(), now, lastPoll: 0, visible: true, busy: false };
  assert.equal(shouldPoll(base), true);
  assert.equal(shouldPoll({ ...base, settings: settings({ notify: false }) }), false);
  assert.equal(shouldPoll({ ...base, visible: false }), false);
  assert.equal(shouldPoll({ ...base, busy: true }), false);
  assert.equal(shouldPoll({ ...base, lastPoll: now - 29 * 60 * 1000 }), false);
  assert.equal(shouldPoll({ ...base, lastPoll: now - 30 * 60 * 1000 }), true);
  assert.equal(
    shouldPoll({ ...base, lastPoll: now - 5 * 60 * 1000, settings: settings({ notifyInterval: 1 }) }),
    false,
  );
  assert.equal(
    shouldPoll({
      ...base,
      lastPoll: now - NOTIFY_INTERVAL.min * 60 * 1000,
      settings: settings({ notifyInterval: NOTIFY_INTERVAL.min }),
    }),
    true,
  );
});

test('settings clamp the interval and the per-check maximum', () => {
  const normalized = normalizeNotifySettings({
    notifyInterval: 1,
    notifyMax: 99,
    notifyScope: 'nope',
    notifyQuietFrom: '22:00',
    notifyQuietTo: 'bad',
  });
  assert.equal(normalized.interval, NOTIFY_INTERVAL.min);
  assert.equal(normalized.max, NOTIFY_MAX.max);
  assert.equal(normalized.scope, 'groups');
  assert.equal(normalized.quietFrom, '22:00');
  assert.equal(normalized.quietTo, '');
});

test('channel selection dedupes by identity and honours the scope', () => {
  const groups = [
    { channels: [channel('1'), channel('2', '@a')] },
    { channels: [channel('2', '@a'), channel('3', '@b')] },
  ];
  assert.deepEqual(
    selectChannels({ scope: 'groups', groups }).map((entry) => entry.id),
    ['UC1', 'UC2', 'UC3'],
  );
  assert.deepEqual(
    selectChannels({ scope: 'all', all: [channel('4'), channel('4')] }).map((entry) => entry.id),
    ['UC4'],
  );
  assert.deepEqual(selectChannels({ scope: 'nope', groups }), []);
});

test('an unseen channel seeds silently instead of announcing its backlog', () => {
  const now = at('2026-12-09T12:00:00Z');
  const state = normalizeState(null);
  const result = planCheck({
    state,
    feeds: feed('UC1', [video('a', '2026-12-08T00:00:00Z'), video('b', '2026-12-01T00:00:00Z')]),
    settings: settings(),
    now,
  });
  assert.deepEqual(result.notifications, []);
  assert.equal(result.state.channels.UC1.lastVideoId, 'a');
  assert.equal(result.state.channels.UC1.checkedAt, now);
});

test('a new upload is announced once and the next check stays quiet', () => {
  const first = at('2026-12-09T12:00:00Z');
  const second = at('2026-12-09T12:30:00Z');
  const seeded = planCheck({
    state: normalizeState(null),
    feeds: feed('UC1', [video('a', '2026-12-08T00:00:00Z')]),
    settings: settings(),
    now: first,
  }).state;

  const next = planCheck({
    state: seeded,
    feeds: feed('UC1', [video('b', '2026-12-09T12:10:00Z'), video('a', '2026-12-08T00:00:00Z')]),
    settings: settings(),
    now: second,
  });
  assert.deepEqual(next.notifications.map((entry) => entry.id), ['b']);
  assert.equal(next.state.channels.UC1.lastVideoId, 'b');

  const again = planCheck({
    state: next.state,
    feeds: feed('UC1', [video('b', '2026-12-09T12:10:00Z'), video('a', '2026-12-08T00:00:00Z')]),
    settings: settings(),
    now: second + 30 * 60 * 1000,
  });
  assert.deepEqual(again.notifications, []);
});

test('the per-check maximum keeps the rest in a deduped pending queue', () => {
  const now = at('2026-12-09T12:00:00Z');
  const seeded = planCheck({
    state: normalizeState(null),
    feeds: feed('UC1', [video('old', '2026-12-01T00:00:00Z')]),
    settings: settings(),
    now,
  }).state;

  const many = [
    video('n1', '2026-12-09T12:05:00Z'),
    video('n2', '2026-12-09T12:04:00Z'),
    video('n3', '2026-12-09T12:03:00Z'),
  ];
  const first = planCheck({
    state: seeded,
    feeds: feed('UC1', many),
    settings: settings({ notifyMax: 2 }),
    now: now + 30 * 60 * 1000,
  });
  assert.deepEqual(first.notifications.map((entry) => entry.id), ['n1', 'n2']);
  assert.deepEqual(first.state.pending.map((entry) => entry.id), ['n3']);

  const second = planCheck({
    state: first.state,
    feeds: feed('UC1', many),
    settings: settings({ notifyMax: 2 }),
    now: now + 60 * 60 * 1000,
  });
  assert.deepEqual(second.notifications.map((entry) => entry.id), ['n3']);
  assert.deepEqual(second.state.pending, []);
});

test('quiet hours suppress notifications but still record the new upload', () => {
  const now = at('2026-12-09T12:00:00Z');
  const seeded = planCheck({
    state: normalizeState(null),
    feeds: feed('UC1', [video('a', '2026-12-01T00:00:00Z')]),
    settings: settings(),
    now,
  }).state;
  const quiet = planCheck({
    state: seeded,
    feeds: feed('UC1', [video('b', '2026-12-09T12:10:00Z')]),
    settings: settings(),
    now: now + 30 * 60 * 1000,
    quiet: true,
  });
  assert.deepEqual(quiet.notifications, []);
  assert.equal(quiet.state.channels.UC1.lastVideoId, 'b');
});

test('a late RSS entry is announced even when it was published before the check', () => {
  const now = at('2026-12-09T12:00:00Z');
  const seeded = planCheck({
    state: normalizeState(null),
    feeds: feed('UC1', [video('a', '2026-12-09T11:59:00Z')]),
    settings: settings(),
    now,
  }).state;
  const late = planCheck({
    state: seeded,
    feeds: feed('UC1', [
      video('b', '2026-12-09T11:58:00Z'),
      video('a', '2026-12-09T11:59:00Z'),
    ]),
    settings: settings(),
    now: now + 30 * 60 * 1000,
  });
  assert.deepEqual(late.notifications.map((entry) => entry.id), ['b']);
  assert.equal(late.state.channels.UC1.lastVideoId, 'a');
});

test('a failed feed keeps its previous state and announces nothing', () => {
  const now = at('2026-12-09T12:00:00Z');
  const seeded = planCheck({
    state: normalizeState(null),
    feeds: feed('UC1', [video('a', '2026-12-01T00:00:00Z')]),
    settings: settings(),
    now,
  }).state;
  const result = planCheck({
    state: seeded,
    feeds: [{ channel: { id: 'UC1' }, id: 'UC1', videos: [], failed: true }],
    settings: settings(),
    now: now + 30 * 60 * 1000,
  });
  assert.deepEqual(result.notifications, []);
  assert.equal(result.state.channels.UC1.lastVideoId, 'a');
});

test('disabling clears the pending queue and malformed state is repaired', () => {
  const state = normalizeState({ version: 1, channels: { UC1: { lastVideoId: 'a', checkedAt: 5 } }, pending: [{ id: 'p' }] });
  assert.equal(state.channels.UC1.lastVideoId, 'a');
  assert.deepEqual(clearPending(state).pending, []);
  assert.deepEqual(normalizeState('nope').channels, {});
  assert.deepEqual(normalizeState({ channels: { bad: { checkedAt: 'x' } } }).channels, {});
});
