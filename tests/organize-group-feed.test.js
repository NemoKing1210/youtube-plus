import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CACHE_MAX_CHANNELS,
  channelIdFromPage,
  channelRssId,
  collectGroupFeed,
  feedUrl,
  freshEntry,
  mergeVideos,
  parseFeedXml,
  pruneCache,
  runQueue,
  selectGroupChannels,
} from '../src/features/organize/group-feed.js';

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015">
  <title>Test Channel</title>
  <entry>
    <yt:videoId>aaaaaaaaaaa</yt:videoId>
    <title>First &amp; best</title>
    <published>2026-12-08T10:00:00+00:00</published>
    <author><name>Test Channel</name></author>
  </entry>
  <entry>
    <yt:videoId>bbbbbbbbbbb</yt:videoId>
    <title><![CDATA[Second <b>video</b>]]></title>
    <published>2026-12-07T10:00:00+00:00</published>
    <author><name>Test Channel</name></author>
  </entry>
  <entry>
    <yt:videoId>../../evil</yt:videoId>
    <title>Broken</title>
    <published>not a date</published>
  </entry>
</feed>`;

test('a channel feed yields valid videos and skips broken entries', () => {
  const feed = parseFeedXml(FEED);
  assert.equal(feed.title, 'Test Channel');
  assert.deepEqual(feed.videos, [
    { id: 'aaaaaaaaaaa', title: 'First & best', published: '2026-12-08T10:00:00.000Z', channel: 'Test Channel' },
    { id: 'bbbbbbbbbbb', title: 'Second video', published: '2026-12-07T10:00:00.000Z', channel: 'Test Channel' },
  ]);
  assert.deepEqual(parseFeedXml('not xml'), { title: '', videos: [] });
  assert.deepEqual(parseFeedXml(null), { title: '', videos: [] });
});

test('the feed URL is public and only carries the channel id', () => {
  assert.equal(feedUrl('UC1234567890'), 'https://www.youtube.com/feeds/videos.xml?channel_id=UC1234567890');
  assert.equal(channelRssId({ id: 'UC1234567890' }), 'UC1234567890');
  assert.equal(channelRssId({ id: 'not-an-id' }), '');
  assert.equal(channelRssId({ handle: '@name' }), '');
});

test('a channel page resolves to its canonical id', () => {
  assert.equal(channelIdFromPage('{"channelId":"UCabcdefghijk"}'), 'UCabcdefghijk');
  assert.equal(channelIdFromPage('<meta itemprop="identifier" content="UCabcdefghijk">'), 'UCabcdefghijk');
  assert.equal(channelIdFromPage('<link rel="canonical" href="https://www.youtube.com/channel/UCabcdefghijk">'), 'UCabcdefghijk');
  assert.equal(channelIdFromPage('<html>nothing</html>'), '');
  assert.equal(channelIdFromPage(undefined), '');
});

test('merge keeps one copy of each video, newest first, within the age window', () => {
  const now = Date.parse('2026-12-09T12:00:00Z');
  const merged = mergeVideos([
    [
      { id: 'aaaaaaaaaaa', title: 'old', published: '2026-01-01T00:00:00Z' },
      { id: 'bbbbbbbbbbb', title: 'new', published: '2026-12-09T00:00:00Z' },
    ],
    [
      { id: 'bbbbbbbbbbb', title: 'duplicate', published: '2026-12-09T00:00:00Z' },
      { id: 'ccccccccccc', title: 'bad date', published: 'nope' },
    ],
  ], { now, maxAgeDays: 30 });
  assert.deepEqual(merged.map((video) => video.id), ['bbbbbbbbbbb']);

  const all = mergeVideos([[{ id: 'aaaaaaaaaaa', published: '2020-01-01T00:00:00Z' }]], { now, maxAgeDays: 0 });
  assert.equal(all.length, 1);
});

test('incomplete merge results are dropped and the merged list is capped', () => {
  const now = Date.parse('2026-12-09T12:00:00Z');
  const many = Array.from({ length: 12 }, (_, index) => ({
    id: `video${String(index).padStart(6, '0')}`,
    published: new Date(now - index * 1000).toISOString(),
  }));
  const merged = mergeVideos([many], { now, maxAgeDays: 30, max: 5 });
  assert.equal(merged.length, 5);
  assert.equal(merged[0].id, 'video000000');
  assert.equal(mergeVideos([[{ id: 'bad id', published: new Date(now).toISOString() }]], { now }).length, 0);
});

test('the cache is fresh for its TTL, capped and pruned', () => {
  const now = Date.parse('2026-12-09T12:00:00Z');
  assert.equal(freshEntry({ at: now - 10 * 60 * 1000 }, now, 30), true);
  assert.equal(freshEntry({ at: now - 31 * 60 * 1000 }, now, 30), false);
  assert.equal(freshEntry({}, now, 30), false);

  const cache = {
    UCaaaaaaaaaa: { at: now - 2 * 60 * 1000, videos: [] },
    UCbbbbbbbbbb: { at: now - 90 * 60 * 1000, videos: [] },
    nope: { at: now, videos: [] },
  };
  assert.deepEqual(Object.keys(pruneCache(cache, { now, minutes: 30 })), ['UCaaaaaaaaaa']);
  const many = Object.fromEntries(Array.from({ length: CACHE_MAX_CHANNELS + 5 }, (_, index) => [
    `UC${String(index).padStart(10, '0')}`,
    { at: now - index, videos: [] },
  ]));
  assert.equal(Object.keys(pruneCache(many, { now, minutes: 240 })).length, CACHE_MAX_CHANNELS);
});

test('the group cap is applied before requests and handles stay unresolved', () => {
  const group = {
    channels: [{ id: 'UCaaaaaaaaaa' }, { handle: '@name' }, { id: 'UCbbbbbbbbbb' }],
  };
  assert.equal(selectGroupChannels(group, 2).length, 2);
  assert.equal(selectGroupChannels(group, 100).length, 3);
  assert.equal(selectGroupChannels({}, 10).length, 0);
});

test('the queue never runs more workers than allowed and reports each failure', async () => {
  let active = 0;
  let peak = 0;
  const results = await runQueue([1, 2, 3, 4, 5], async (value) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 5));
    active -= 1;
    if (value === 3) throw new Error('boom');
    return value * 2;
  }, 2);
  assert.equal(peak, 2);
  assert.deepEqual(results.map((result) => result.ok), [true, true, false, true, true]);
  assert.equal(results[0].value, 2);
  assert.equal(results[2].error.message, 'boom');
});

const FEED_SETTINGS = {
  groupFeed: true,
  rssCacheMinutes: 30,
  rssMaxChannels: 25,
  rssMaxAgeDays: 30,
};
const GROUP = { channels: [{ id: 'UCaaaaaaaaaa', name: 'A' }] };
const FEED_XML = `<feed><title>A</title><entry>
  <yt:videoId>aaaaaaaaaaa</yt:videoId><title>New</title>
  <published>2026-12-09T00:00:00Z</published><author><name>A</name></author>
</entry></feed>`;

test('a disabled feed makes no request at all', async () => {
  let calls = 0;
  const result = await collectGroupFeed(GROUP, {
    settings: { ...FEED_SETTINGS, groupFeed: false },
    request: async () => { calls += 1; return FEED_XML; },
    persist: false,
  });
  assert.equal(calls, 0);
  assert.equal(result.disabled, true);
  assert.deepEqual(result.videos, []);
});

test('a fresh cache entry skips the request; an expired one refetches', async () => {
  const now = Date.parse('2026-12-09T12:00:00Z');
  const cache = { UCaaaaaaaaaa: { at: now - 5 * 60 * 1000, videos: [{ id: 'cached00001', title: 'Cached', published: '2026-12-09T00:00:00Z', channel: 'A' }] } };
  let calls = 0;
  const first = await collectGroupFeed(GROUP, {
    settings: FEED_SETTINGS, now, cache, ids: {}, persist: false,
    request: async () => { calls += 1; return FEED_XML; },
  });
  assert.equal(calls, 0);
  assert.equal(first.cached, 1);
  assert.deepEqual(first.videos.map((video) => video.id), ['cached00001']);

  const stale = { UCaaaaaaaaaa: { at: now - 60 * 60 * 1000, videos: [] } };
  const second = await collectGroupFeed(GROUP, {
    settings: FEED_SETTINGS, now, cache: stale, ids: {}, persist: false,
    request: async () => { calls += 1; return FEED_XML; },
  });
  assert.equal(calls, 1);
  assert.equal(second.fetched, 1);
  assert.deepEqual(second.videos.map((video) => video.id), ['aaaaaaaaaaa']);
});

test('handles resolve once and feed failures degrade to counts', async () => {
  const group = { channels: [{ handle: '@one' }, { handle: '@broken' }, { id: 'UCcccccccccc' }] };
  const urls = [];
  const request = async (url) => {
    urls.push(url);
    if (url.endsWith('/@one')) return '<meta itemprop="identifier" content="UCaaaaaaaaaa">';
    if (url.endsWith('/@broken')) return '<html>nothing</html>';
    if (url.includes('channel_id=UCaaaaaaaaaa')) return FEED_XML;
    throw Object.assign(new Error('HTTP 429'), { status: 429 });
  };
  const ids = {};
  const result = await collectGroupFeed(group, {
    settings: FEED_SETTINGS, request, now: Date.parse('2026-12-09T12:00:00Z'),
    cache: {}, ids, persist: false,
  });
  assert.equal(result.channels, 3);
  assert.equal(result.failed, 2);
  assert.equal(result.fetched, 1);
  assert.equal(result.videos.length, 1);
  assert.equal(ids.one, 'UCaaaaaaaaaa');
  assert.ok(urls.some((url) => url.endsWith('/@one')));
  assert.ok(urls.some((url) => url.includes('channel_id=UCaaaaaaaaaa')));
});
