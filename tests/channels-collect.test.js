import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_CHANNELS,
  channelFromHref,
  channelIdFromHref,
  dedupeChannels,
  handleFromHref,
  normalizeChannel,
} from '../src/features/channels/collect.js';

test('channel ids and handles are read from subscription hrefs', () => {
  assert.equal(channelIdFromHref('/channel/UCabcDEF1234567890'), 'UCabcDEF1234567890');
  assert.equal(channelIdFromHref('/channel/UCabcDEF1234567890/videos'), 'UCabcDEF1234567890');
  assert.equal(channelIdFromHref('/@someName'), '');
  assert.equal(channelIdFromHref('https://www.youtube.com/channel/UCabcDEF1234567890'), 'UCabcDEF1234567890');
  assert.equal(channelIdFromHref(''), '');

  assert.equal(handleFromHref('/@someName'), '@someName');
  assert.equal(handleFromHref('/@someName/videos'), '@someName');
  assert.equal(handleFromHref('https://www.youtube.com/@someName?si=x'), '@someName');
  assert.equal(handleFromHref('/channel/UCabcDEF1234567890'), '');
  assert.equal(handleFromHref('/c/LegacyName'), '');
  assert.equal(handleFromHref(''), '');
});

test('a channel is normalized to the exported shape', () => {
  assert.deepEqual(
    channelFromHref('/@someName', { name: ' Some Name ', subscribers: ' 1.2M subscribers ' }),
    {
      name: 'Some Name',
      handle: '@someName',
      url: 'https://www.youtube.com/@someName',
      id: '',
      subscribers: '1.2M subscribers',
    },
  );
  assert.deepEqual(
    channelFromHref('https://www.youtube.com/channel/UCabcDEF1234567890', { name: 'Channel' }),
    {
      name: 'Channel',
      handle: '',
      url: 'https://www.youtube.com/channel/UCabcDEF1234567890',
      id: 'UCabcDEF1234567890',
      subscribers: '',
    },
  );
  assert.equal(channelFromHref('', { name: 'nowhere' }), null);
  assert.equal(channelFromHref('/feed/channels', { name: 'not a channel' }), null);
  assert.equal(normalizeChannel(null), null);
});

test('duplicates collapse by id or normalized handle and keep the first entry', () => {
  const first = channelFromHref('/@SomeName', { name: 'First' });
  const byHandle = channelFromHref('/@somename?x=1', { name: 'Second' });
  const byId = channelFromHref('/channel/UCabcDEF1234567890', { name: 'By id' });
  const sameId = channelFromHref('/channel/UCabcDEF1234567890/videos', { name: 'Same id' });
  const other = channelFromHref('/@other', { name: 'Other' });

  const list = dedupeChannels([first, byHandle, byId, sameId, other, null]);
  assert.deepEqual(list.map((channel) => channel.name), ['First', 'By id', 'Other']);
  assert.equal(list.length, 3);
});

test('the cap is five thousand channels', () => {
  assert.equal(MAX_CHANNELS, 5000);
});
