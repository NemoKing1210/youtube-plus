import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isLiveStream } from '../src/features/commentKit/live.js';

/** A watch page: attributes plus the live chat frame. */
function fakePage({ attrs = [], chat = false } = {}) {
  return {
    hasAttribute: (name) => attrs.includes(name),
    querySelector: (selector) => (chat && selector === 'ytd-live-chat-frame#chat' ? {} : null),
  };
}

function fakePlayer(classes = []) {
  return { classList: { contains: (name) => classes.includes(name) } };
}

test('a regular video is not a live stream', () => {
  assert.equal(isLiveStream({
    page: fakePage(),
    player: fakePlayer(['html5-video-player', 'ytp-livebadge-color']),
    video: { duration: 15.021 },
  }), false);
});

test('no page, player or video is not a live stream', () => {
  assert.equal(isLiveStream(), false);
  assert.equal(isLiveStream({}), false);
});

test('the live chat frame marks a stream', () => {
  assert.equal(isLiveStream({ page: fakePage({ chat: true }) }), true);
});

test('the watch-page live-chat attributes mark a stream before the frame renders', () => {
  assert.equal(isLiveStream({ page: fakePage({ attrs: ['live-chat-present'] }) }), true);
  assert.equal(isLiveStream({ page: fakePage({ attrs: ['live-chat-present-and-expanded'] }) }), true);
});

test('the player live marker covers a stream whose chat is disabled', () => {
  assert.equal(isLiveStream({ player: fakePlayer(['html5-video-player', 'ytp-live']) }), true);
});

test('an endless media duration covers a stream whose chat is disabled', () => {
  assert.equal(isLiveStream({ video: { duration: Infinity } }), true);
  assert.equal(isLiveStream({ video: { duration: Number.NaN } }), false);
});

test('the Comments page keeps its opener and panel off live streams', () => {
  const source = readFileSync(new URL('../src/features/commentKit/page.js', import.meta.url), 'utf8');
  assert.match(source, /const live = watch && isLiveStream\(\{\s*page,\s*player,\s*video\s*\}\)/);
  assert.match(source, /const sort = watch && !live/);
  assert.match(source, /const anchor = watch && !live/);
});
