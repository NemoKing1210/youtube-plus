import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cinemaState,
  isWatchPage,
  shouldForceTheater,
} from '../src/features/player/theater.js';

const base = {
  enabled: true,
  page: 'watch',
  isTheater: false,
  videoId: 'abc',
  latched: null,
};

test('theater is forced once per watch video', () => {
  assert.equal(shouldForceTheater(base), true);
  assert.equal(shouldForceTheater({ ...base, enabled: false }), false);
  assert.equal(shouldForceTheater({ ...base, page: 'home' }), false);
  assert.equal(shouldForceTheater({ ...base, videoId: null }), false);
  assert.equal(shouldForceTheater({ ...base, isTheater: true }), false);
  // Already tried for this video: a manual exit, or a click that did not take.
  assert.equal(shouldForceTheater({ ...base, latched: 'abc' }), false);
  // A new video gets a fresh attempt.
  assert.equal(shouldForceTheater({ ...base, latched: 'old' }), true);
});

test('only the watch page counts', () => {
  assert.equal(isWatchPage('/watch'), true);
  assert.equal(isWatchPage('/watch/'), true);
  assert.equal(isWatchPage('/'), false);
  assert.equal(isWatchPage('/shorts/abc'), false);
  assert.equal(isWatchPage('/results'), false);
  assert.equal(isWatchPage('/@channel'), false);
  assert.equal(isWatchPage(''), false);
  assert.equal(isWatchPage(undefined), false);
});

test('cinema follows play, fullscreen and the auto rule', () => {
  assert.equal(cinemaState({ enabled: false, auto: false, playing: true, fullscreen: false }), false);
  assert.equal(cinemaState({ enabled: true, auto: false, playing: false, fullscreen: false }), true);
  assert.equal(cinemaState({ enabled: true, auto: true, playing: true, fullscreen: false }), true);
  assert.equal(cinemaState({ enabled: true, auto: true, playing: false, fullscreen: false }), false);
  // Fullscreen is YouTube's own immersive mode; never stack ours on top.
  assert.equal(cinemaState({ enabled: true, auto: false, playing: true, fullscreen: true }), false);
  assert.equal(cinemaState({ enabled: true, auto: true, playing: true, fullscreen: true }), false);
});
