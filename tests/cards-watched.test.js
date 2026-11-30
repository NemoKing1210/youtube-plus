import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const { shouldScanWatched, videoIdFromHref } = await import(
  '../src/features/cards/watched-scan.js'
);
const { shouldTrackWatched } = await import('../src/core/watched.js');

test('a card link resolves to its video id', () => {
  assert.equal(videoIdFromHref('/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(videoIdFromHref('/watch?v=dQw4w9WgXcQ&t=42s&list=PL1'), 'dQw4w9WgXcQ');
  assert.equal(videoIdFromHref('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(videoIdFromHref('https://m.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(videoIdFromHref('https://youtu.be/dQw4w9WgXcQ?t=3'), 'dQw4w9WgXcQ');
  assert.equal(videoIdFromHref('/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(videoIdFromHref('https://www.youtube.com/shorts/dQw4w9WgXcQ/'), 'dQw4w9WgXcQ');
});

test('anything that is not a watch or Shorts link is ignored', () => {
  assert.equal(videoIdFromHref('/watch'), null);
  assert.equal(videoIdFromHref('/watch?list=PL1'), null);
  assert.equal(videoIdFromHref('/'), null);
  assert.equal(videoIdFromHref('/@channel'), null);
  assert.equal(videoIdFromHref('/shorts'), null);
  assert.equal(videoIdFromHref('/shorts/'), null);
  assert.equal(videoIdFromHref('https://example.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(videoIdFromHref('https://youtu.be/'), null);
  assert.equal(videoIdFromHref(''), null);
  assert.equal(videoIdFromHref(null), null);
  assert.equal(videoIdFromHref(undefined), null);
});

test('only an enabled feature with tracking on scans the page', () => {
  assert.equal(shouldScanWatched(null), false);
  assert.equal(shouldScanWatched({}), false);
  assert.equal(shouldScanWatched({ enabled: true }), false);
  assert.equal(shouldScanWatched({ enabled: false, trackWatched: true }), false);
  assert.equal(shouldScanWatched({ enabled: true, trackWatched: true }), true);
});

test('the player writes history under exactly the same rule as the scan', () => {
  // The cards master switch owns the history: disabling the feature stops the
  // cards scan AND the player's write, so the two must not drift apart.
  for (const cfg of [
    null,
    {},
    { enabled: true },
    { trackWatched: true },
    { enabled: false, trackWatched: true },
    { enabled: 'yes', trackWatched: true },
    { enabled: true, trackWatched: 'yes' },
    { enabled: true, trackWatched: true },
  ]) {
    assert.equal(shouldTrackWatched(cfg), shouldScanWatched(cfg), JSON.stringify(cfg));
  }
  assert.equal(shouldTrackWatched({ enabled: false, trackWatched: true }), false);
  assert.equal(shouldTrackWatched({ enabled: true, trackWatched: true }), true);
});

