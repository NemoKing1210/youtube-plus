import test from 'node:test';
import assert from 'node:assert/strict';
import { channelFromHref } from '../src/features/channels/collect.js';
import {
  serializeSubscriptions,
  subscriptionsFilename,
  toSubscriptionsCsv,
  toSubscriptionsJson,
} from '../src/features/channels/export.js';
import { loadAllChannels } from '../src/features/channels/load-all.js';

const uni = channelFromHref('/@uni', {
  name: 'Ünïcode, "Канал"',
  subscribers: '12K subscribers',
});
const plain = channelFromHref('/channel/UCabcDEF1234567890', { name: 'Plain' });

test('the file name uses the local date and the chosen format', () => {
  const date = new Date(2026, 11, 9);
  assert.equal(subscriptionsFilename('csv', date), 'youtube-subscriptions-2026-12-09.csv');
  assert.equal(subscriptionsFilename('json', date), 'youtube-subscriptions-2026-12-09.json');
  assert.equal(subscriptionsFilename('nope', date), 'youtube-subscriptions-2026-12-09.csv');
});

test('the CSV carries a BOM, escapes quotes and commas and keeps non-Latin names', () => {
  const text = toSubscriptionsCsv([uni, plain]);
  assert.equal(text.startsWith('﻿'), true);
  assert.equal(
    text,
    '﻿name,handle,url,id,subscribers\r\n'
      + '"Ünïcode, ""Канал""",@uni,https://www.youtube.com/@uni,,12K subscribers\r\n'
      + 'Plain,,https://www.youtube.com/channel/UCabcDEF1234567890,UCabcDEF1234567890,\r\n',
  );
});

test('newlines inside a name stay inside one quoted cell', () => {
  const channel = { name: 'two\nlines', handle: '@lines', url: 'https://www.youtube.com/@lines', id: '', subscribers: '' };
  const text = toSubscriptionsCsv([channel]);
  assert.equal(text.includes('"two\nlines"'), true);
  assert.equal(text.split('\r\n').length, 3);
});

test('JSON is valid, stable and keeps every exported field', () => {
  const parsed = JSON.parse(toSubscriptionsJson([plain]));
  assert.deepEqual(parsed, [{
    name: 'Plain',
    handle: '',
    url: 'https://www.youtube.com/channel/UCabcDEF1234567890',
    id: 'UCabcDEF1234567890',
    subscribers: '',
  }]);
  assert.equal(toSubscriptionsJson([plain]), toSubscriptionsJson([plain]));
});

test('an empty list produces no file for either format', () => {
  assert.equal(toSubscriptionsCsv([]), '');
  assert.equal(toSubscriptionsJson([]), '');
  assert.equal(serializeSubscriptions([], 'csv'), '');
  assert.equal(serializeSubscriptions([], 'json'), '');
});

test('serializeSubscriptions picks the writer', () => {
  assert.equal(serializeSubscriptions([plain], 'json'), toSubscriptionsJson([plain]));
  assert.equal(serializeSubscriptions([plain], 'csv'), toSubscriptionsCsv([plain]));
  assert.equal(serializeSubscriptions([plain], 'xml'), toSubscriptionsCsv([plain]));
});

/** A fake channels page: pages of cards behind a continuation. */
function fakePage(pages) {
  const state = { page: 0, clicks: 0, visible: [...pages[0]] };
  return {
    state,
    collect: () => state.visible,
    findMore: () => (state.page < pages.length - 1 ? { id: state.page } : null),
    clickMore: () => {
      state.clicks += 1;
      state.page += 1;
      state.visible = [...state.visible, ...(pages[state.page] ?? [])];
    },
  };
}

const cards = Array.from({ length: 6 }, (_, index) =>
  channelFromHref(`/@channel${index}`, { name: `Channel ${index}` }));

test('load-all clicks continuations until the list is complete', async () => {
  const page = fakePage([[cards[0]], [cards[1], cards[2]], [cards[3]]]);
  const seen = [];
  const result = await loadAllChannels({
    ...page,
    sleep: async () => {},
    onProgress: (count) => seen.push(count),
  });
  assert.deepEqual(result.channels.map((c) => c.name), ['Channel 0', 'Channel 1', 'Channel 2', 'Channel 3']);
  assert.equal(result.capped, false);
  assert.equal(result.stopped, false);
  assert.equal(page.state.clicks, 2);
  assert.deepEqual(seen, [1, 3, 4]);
});

test('load-all never exceeds the cap', async () => {
  const page = fakePage([cards.slice(0, 2), cards.slice(2)]);
  const result = await loadAllChannels({ ...page, cap: 3, sleep: async () => {} });
  assert.equal(result.channels.length, 3);
  assert.equal(result.capped, true);
  assert.equal(page.state.clicks, 1);
});

test('cancelling stops clicking and keeps what is loaded', async () => {
  const page = fakePage([[cards[0]], [cards[1]], [cards[2]]]);
  const result = await loadAllChannels({
    ...page,
    sleep: async () => {},
    isCancelled: () => page.state.clicks >= 1,
  });
  assert.equal(result.stopped, true);
  assert.equal(result.channels.length, 2);
  assert.equal(page.state.clicks, 1);
});

test('a list that stops growing ends the pass without spinning', async () => {
  const state = { visible: [cards[0]], clicks: 0 };
  const result = await loadAllChannels({
    collect: () => state.visible,
    findMore: () => true,
    clickMore: () => { state.clicks += 1; },
    sleep: async () => {},
    stallRounds: 2,
  });
  assert.equal(result.channels.length, 1);
  assert.equal(state.clicks, 2);
  assert.equal(result.capped, false);
});

test('an empty page returns an empty result without clicking', async () => {
  const state = { clicks: 0 };
  const result = await loadAllChannels({
    collect: () => [],
    findMore: () => true,
    clickMore: () => { state.clicks += 1; },
    sleep: async () => {},
  });
  assert.deepEqual(result.channels, []);
  assert.equal(state.clicks, 0);
  assert.equal(result.stopped, false);
});
