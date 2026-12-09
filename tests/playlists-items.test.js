import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bucketOfSeconds,
  parseProgress,
  playlistItem,
  readPlaylistItem,
} from '../src/features/playlists/items.js';

function itemNode({ href = '/watch?v=abc123', title = '  A video  ', duration = '12:34', progress = null } = {}) {
  return {
    querySelector: (selector) => {
      if (selector.includes('video-title') || selector.includes('wc-endpoint') || selector.includes('/watch')) {
        return { getAttribute: (name) => (name === 'href' ? href : null), textContent: title };
      }
      if (selector.includes('time-status')) {
        return { textContent: duration };
      }
      if (selector.includes('progress')) {
        return progress == null ? null : { getAttribute: () => `width: ${progress}%;` };
      }
      return null;
    },
  };
}

test('duration buckets split at ten minutes and one hour', () => {
  for (const [seconds, bucket] of [
    [0, 'short'],
    [599, 'short'],
    [600, 'medium'],
    [3600, 'medium'],
    [3601, 'long'],
  ]) {
    assert.equal(bucketOfSeconds(seconds), bucket, String(seconds));
  }
  for (const value of [null, undefined, NaN, -1, '600']) {
    assert.equal(bucketOfSeconds(value), 'unknown', String(value));
  }
});

test('progress is read from a width percentage', () => {
  assert.equal(parseProgress('width: 42%;'), 42);
  assert.equal(parseProgress('width:100%'), 100);
  assert.equal(parseProgress('width: 0%;'), 0);
  assert.equal(parseProgress('width: 12.5%;'), 12.5);
  for (const value of ['', 'height: 10px', null, undefined, 42, 'width: 140%;']) {
    assert.equal(parseProgress(value), null, String(value));
  }
});

test('a playlist item normalizes title, duration, key and watched state', () => {
  const base = {
    index: 3,
    href: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1&index=4',
    title: '  Never gonna give you up  ',
    durationText: '3:32',
  };
  assert.deepEqual(playlistItem(base), {
    key: 'dQw4w9WgXcQ',
    videoId: 'dQw4w9WgXcQ',
    title: 'Never gonna give you up',
    seconds: 212,
    watched: false,
  });

  assert.equal(playlistItem({ ...base, progress: 45 }).watched, false, 'partial is unwatched');
  assert.equal(playlistItem({ ...base, progress: 90 }).watched, true);
  assert.equal(playlistItem({ ...base, progress: 100 }).watched, true);
  assert.equal(playlistItem({ ...base, progress: 10, tracked: true }).watched, true);
  assert.equal(playlistItem({ ...base, tracked: false, progress: 95 }).watched, true);

  // No link: the row still gets a stable key from its position.
  const anonymous = playlistItem({ index: 2, title: 'Row', durationText: '' });
  assert.equal(anonymous.key, 'item-2');
  assert.equal(anonymous.videoId, null);
  assert.equal(anonymous.seconds, null);
});

test('readPlaylistItem reads one rendered row', () => {
  const node = itemNode({ progress: 30 });
  assert.deepEqual(readPlaylistItem(node, { index: 0 }), {
    key: 'abc123',
    videoId: 'abc123',
    title: 'A video',
    seconds: 754,
    watched: false,
  });

  const finished = itemNode({ duration: '1:02:03', progress: 96 });
  const read = readPlaylistItem(finished, { index: 1, isWatched: () => true });
  assert.equal(read.seconds, 3723);
  assert.equal(read.watched, true);
  assert.equal(read.key, 'abc123');
});
