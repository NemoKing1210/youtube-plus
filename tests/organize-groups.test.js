import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GROUPS_VERSION,
  MAX_ASSIGNMENTS,
  MAX_GROUPS,
  channelKey,
  groupChannelKeys,
  normalizeGroups,
  sameChannel,
  slug,
} from '../src/features/organize/groups.js';
import { channelIdentity } from '../src/features/organize/identity.js';
import {
  buildGroupCss,
  cardGroupState,
  groupFilterActive,
} from '../src/features/organize/filter.js';

const channel = (overrides = {}) => ({ id: '', handle: '', name: 'Channel', ...overrides });

test('a channel key prefers id, then handle, then name', () => {
  assert.equal(channelKey(channel({ id: 'UC1', handle: '@one', name: 'One' })), 'id:UC1');
  assert.equal(channelKey(channel({ handle: '@One', name: 'One' })), 'handle:one');
  assert.equal(channelKey(channel({ name: '  Two  ' })), 'name:two');
  assert.equal(channelKey(channel({ name: '   ' })), '');
  assert.equal(channelKey(null), '');
});

test('sameChannel compares by the best shared identity', () => {
  const byId = channel({ id: 'UC1', name: 'One' });
  assert.equal(sameChannel(byId, channel({ id: 'UC1', name: 'Renamed' })), true);
  assert.equal(sameChannel(byId, channel({ id: 'UC2', name: 'One' })), false);

  const byHandle = channel({ handle: '@One', name: 'One' });
  assert.equal(sameChannel(byHandle, channel({ handle: '@one', name: 'Other' })), true);
  assert.equal(sameChannel(channel({ name: 'Fallback' }), channel({ name: 'fallback' })), true);
  assert.equal(sameChannel(channel({ name: 'A' }), channel({ name: 'B' })), false);
  assert.equal(sameChannel(null, byHandle), false);
});

test('normalizeGroups validates names, colors, ids and channels', () => {
  const result = normalizeGroups({
    version: 9,
    items: [
      {
        id: 'news',
        name: '  News  ',
        color: '#ABC',
        channels: [
          { id: 'UC1', name: 'One' },
          { id: 'UC1', name: 'One again' },
          { handle: 'two', name: 'Two' },
          { handle: '@Two', name: 'Two again' },
          { name: 'Three' },
          { name: '   ' },
          null,
        ],
      },
      { name: '   ' },
      null,
      { name: 'No id', channels: [{ handle: '@solo' }] },
    ],
  });

  assert.equal(result.version, GROUPS_VERSION);
  assert.deepEqual(result.items.map((group) => group.name), ['News', 'No id']);
  assert.equal(result.items[0].id, 'news');
  assert.equal(result.items[0].color, '#aabbcc');
  assert.deepEqual(result.items[0].channels, [
    { id: 'UC1', handle: '', name: 'One' },
    { id: '', handle: '@two', name: 'Two' },
    { id: '', handle: '', name: 'Three' },
  ]);
  assert.equal(slug('No id'), 'no-id');
  assert.equal(result.items[1].id, 'no-id');
});

test('normalizeGroups caps groups, assignments and long names', () => {
  const many = Array.from({ length: MAX_GROUPS + 5 }, (_, index) => ({
    id: `g${index}`,
    name: `Group ${index}`,
  }));
  assert.equal(normalizeGroups({ items: many }).items.length, MAX_GROUPS);

  const assignments = Array.from({ length: MAX_ASSIGNMENTS + 10 }, (_, index) => ({
    id: `UC${index}`,
  }));
  const result = normalizeGroups({ items: [{ name: 'Big', channels: assignments }] });
  assert.equal(result.items[0].channels.length, MAX_ASSIGNMENTS);

  const long = normalizeGroups({ items: [{ name: 'x'.repeat(80) }] });
  assert.equal(long.items[0].name.length, 40);
});

test('duplicate group ids and non-object input fall back safely', () => {
  const result = normalizeGroups({
    items: [
      { id: 'same', name: 'First' },
      { id: 'same', name: 'Second' },
    ],
  });
  assert.deepEqual(result.items.map((group) => group.id), ['same', 'same-2']);

  assert.deepEqual(normalizeGroups(null), { version: GROUPS_VERSION, items: [] });
  assert.deepEqual(normalizeGroups('nope'), { version: GROUPS_VERSION, items: [] });
  assert.deepEqual(normalizeGroups({ items: 'nope' }), { version: GROUPS_VERSION, items: [] });
});

test('normalization returns a fresh object and is idempotent', () => {
  const source = { items: [{ id: 'a', name: 'A', channels: [{ id: 'UC1' }] }] };
  const once = normalizeGroups(source);
  const twice = normalizeGroups(once);
  assert.deepEqual(once, twice);
  once.items[0].name = 'Changed';
  once.items[0].channels[0].id = 'UCX';
  assert.equal(source.items[0].name, 'A');
  assert.equal(source.items[0].channels[0].id, 'UC1');
});

test('group membership and the filter decision', () => {
  const group = normalizeGroups({
    items: [{ id: 'g', name: 'G', channels: [{ id: 'UC1' }, { handle: '@two' }] }],
  }).items[0];
  const keys = groupChannelKeys(group);
  assert.deepEqual([...keys], ['id:UC1', 'handle:two']);

  assert.equal(groupFilterActive(group), true);
  assert.equal(groupFilterActive({ channels: [] }), false);
  assert.equal(groupFilterActive(null), false);

  assert.equal(cardGroupState(channel({ id: 'UC1' }), group), 'in');
  assert.equal(cardGroupState(channel({ handle: '@two' }), group), 'in');
  assert.equal(cardGroupState(channel({ id: 'UC9' }), group), 'out');
  assert.equal(cardGroupState(channel({ id: 'UC9' }), { channels: [] }), null);
  assert.equal(cardGroupState(channel({ id: 'UC9' }), null), null);
  assert.match(buildGroupCss(), /data-yp-group="out"/);
});

test('a card channel is read from a handle or id href', () => {
  assert.deepEqual(channelIdentity({ href: '/@someName', name: ' Some ' }), {
    id: '',
    handle: '@someName',
    name: 'Some',
  });
  assert.deepEqual(channelIdentity({ href: '/channel/UCabcDEF1234567890', name: 'By id' }), {
    id: 'UCabcDEF1234567890',
    handle: '',
    name: 'By id',
  });
  assert.deepEqual(channelIdentity({ href: '/feed/subscriptions', name: 'Name only' }), {
    id: '',
    handle: '',
    name: 'Name only',
  });
  assert.equal(channelIdentity({ href: '/feed/subscriptions' }), null);
  assert.equal(channelIdentity(null), null);
});

test('groups survive a backup round-trip; unknown blobs fall back to defaults', async () => {
  const { normalizeFields } = await import('../src/core/schema.js');
  const { organizeFields } = await import('../src/features/organize/settings.js');
  const fields = organizeFields();
  const saved = {
    groups: normalizeGroups({
      items: [{ id: 'news', name: 'News', color: '#2962ff', channels: [{ id: 'UC1' }, { handle: '@two' }] }],
    }),
  };
  const imported = JSON.parse(JSON.stringify(saved));
  assert.deepEqual(normalizeFields(fields, imported).groups, saved.groups);

  const fallback = { version: GROUPS_VERSION, items: [] };
  assert.deepEqual(normalizeFields(fields, { groups: 'garbage' }).groups, fallback);
  assert.deepEqual(normalizeFields(fields, {}).groups, fallback);
  assert.deepEqual(normalizeFields(fields, { groups: { version: 99, items: [] } }).groups, fallback);
});
