import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stepSpeed } from '../src/features/player/speed.js';
import { qualityLevel } from '../src/features/player/quality.js';
import {
  shouldRestore, prunePositions, MAX_POSITIONS, TTL_MS, resumeStep, createPositionStore,
} from '../src/features/player/positions.js';
import {
  clampVolume,
  shouldPersistVolume,
  volumeFromPercent,
} from '../src/features/player/volume.js';
import { applyLoop } from '../src/features/player/loop.js';

test('stepSpeed moves by 0.25 and clamps', () => {
  assert.equal(stepSpeed(1, 0.25), 1.25);
  assert.equal(stepSpeed(2, 0.25), 2);
  assert.equal(stepSpeed(0.25, -0.25), 0.25);
  assert.equal(stepSpeed(1.1, 0.25), 1.35);
});

test('qualityLevel maps preferences', () => {
  assert.equal(qualityLevel('1080'), 'hd1080');
  assert.equal(qualityLevel('480'), 'large');
  assert.equal(qualityLevel('auto'), null);
  assert.equal(qualityLevel('unknown'), null);
});

test('qualityLevel maps 4K and 8K preferences', () => {
  assert.equal(qualityLevel('4320'), 'highres');
  assert.equal(qualityLevel('2160'), 'hd2160');
  assert.equal(qualityLevel('1440'), 'hd1440');
  assert.equal(qualityLevel('144'), 'tiny');
});

test('shouldRestore uses the 10s / duration-15s window', () => {
  assert.equal(shouldRestore({ t: 10 }, 100), true);
  assert.equal(shouldRestore({ t: 9.9 }, 100), false);
  assert.equal(shouldRestore({ t: 85 }, 100), true);
  assert.equal(shouldRestore({ t: 85.1 }, 100), false);
  assert.equal(shouldRestore(null, 100), false);
  assert.equal(shouldRestore({ t: 10 }, NaN), false);
});

test('volume helpers clamp and convert percentages', () => {
  assert.equal(volumeFromPercent(70), 0.7);
  assert.equal(volumeFromPercent(150), 1);
  assert.equal(volumeFromPercent(-5), 0);
  assert.equal(volumeFromPercent('x'), 1);
  assert.equal(clampVolume(0.4), 0.4);
  assert.equal(clampVolume(NaN, 0.5), 0.5);
});

test('shouldPersistVolume keeps manual changes and drops programmatic ones', () => {
  const base = { volumeEnabled: true, rememberVolume: true };
  // The assignment we made ourselves is not a user action.
  assert.equal(shouldPersistVolume({ ...base, applied: 0.7, current: 0.7 }), false);
  assert.equal(shouldPersistVolume({ ...base, applied: 0, current: 0 }), false);
  // A different value is a genuine change and must be saved.
  assert.equal(shouldPersistVolume({ ...base, applied: 0.7, current: 0.5 }), true);
  assert.equal(shouldPersistVolume({ ...base, applied: null, current: 0.5 }), true);
  assert.equal(shouldPersistVolume({ ...base, applied: undefined, current: 0 }), true);
  // Without an applied value every finite change is manual.
  assert.equal(shouldPersistVolume({ ...base, applied: null, current: NaN }), false);
  // The feature and the memory switch gate persistence.
  assert.equal(
    shouldPersistVolume({ ...base, rememberVolume: false, applied: null, current: 0.5 }),
    false,
  );
  assert.equal(
    shouldPersistVolume({ ...base, volumeEnabled: false, applied: null, current: 0.5 }),
    false,
  );
});

test('applyLoop sets the video loop flag', () => {
  const video = { loop: false };
  assert.equal(applyLoop(video, true), true);
  assert.equal(video.loop, true);
  assert.equal(applyLoop(video, false), true);
  assert.equal(video.loop, false);
  assert.equal(applyLoop(null, true), false);
});

test('prunePositions drops expired entries and keeps the newest 500', () => {
  const now = 10 * TTL_MS;
  const map = { old: { t: 20, at: now - TTL_MS - 1 }, fresh: { t: 30, at: now } };
  assert.deepEqual(Object.keys(prunePositions(map, now)), ['fresh']);

  const many = {};
  for (let i = 0; i < MAX_POSITIONS + 5; i += 1) {
    many[`v${i}`] = { t: 10, at: now - (MAX_POSITIONS + 5) + i };
  }
  const pruned = prunePositions(many, now);
  assert.equal(Object.keys(pruned).length, MAX_POSITIONS);
  assert.ok(!('v1' in pruned));
});

test('resumeStep waits for the real video and never latches during an ad', () => {
  // No duration yet: wait, do not latch.
  assert.equal(resumeStep({ resume: true, duration: NaN }), 'wait');
  // An ad reuses the <video> with a short duration: restore the movie later.
  assert.equal(resumeStep({ resume: true, ad: true, duration: 15 }), 'wait');
  assert.equal(resumeStep({ resume: true, duration: 600 }), 'restore');
  assert.equal(resumeStep({ resume: false, duration: 600 }), 'skip');
  // Once decided, this video is never restored twice.
  assert.equal(resumeStep({ done: true, resume: true, duration: 600 }), 'skip');
});

test('createPositionStore keeps one in-memory map and writes through', () => {
  let stored = { old: { t: 30, at: Date.now() } };
  let reads = 0;
  let now = Date.now();
  const store = createPositionStore(
    () => {
      reads += 1;
      return stored;
    },
    (map) => {
      stored = map;
      return true;
    },
    () => now,
  );

  assert.equal(store.get('old').t, 30);
  store.save('a', 42.6);
  store.save('b', 55);
  assert.equal(reads, 1, 'repeated saves reuse the loaded map');
  assert.deepEqual(stored.a, { t: 43, at: now });
  assert.equal(store.get('a').t, 43);

  store.clear('a');
  assert.equal(store.get('a'), null);
  assert.ok('b' in stored);

  // A too-early position is not stored at all.
  const before = Object.keys(stored).length;
  store.save('c', 4);
  assert.equal(Object.keys(stored).length, before);
});

test('player control buttons draw icons through a mask, not an inline SVG', () => {
  // A paint bug, not a DOM one: Chromium never paints an inline <svg> inside a
  // button mounted while the player renders its own control bar. No DOM-less
  // test can see paint, so guard the code path itself (see `iconMask`).
  const source = readFileSync(new URL('../src/features/player/buttons.js', import.meta.url), 'utf8');
  assert.match(source, /import \{[^}]*iconMaskNode[^}]*\} from '\.\.\/\.\.\/ui\/icons\.js'/u);
  assert.match(source, /iconMaskNode\(/u);
  assert.doesNotMatch(source, /iconNode\(/u);
});

test('the masked player icon centers itself regardless of button display', () => {
  // YouTube swaps the control bar's layout at narrow widths and wins the
  // `display` cascade, which silently turned our flex centering off and left
  // the icon at the button's left edge. Absolute centering does not care.
  const css = readFileSync(new URL('../src/styles/player.css', import.meta.url), 'utf8');
  const iconRule = /\.yp-player-button \.yp-icon-mask \{([^}]*)\}/u.exec(css)?.[1] ?? '';
  assert.match(iconRule, /position:\s*absolute/u);
  assert.match(iconRule, /inset:\s*0/u);
  assert.match(iconRule, /margin:\s*auto/u);
  const buttonRule = /\.ytp-button\.yp-player-button \{([^}]*)\}/u.exec(css)?.[1] ?? '';
  assert.match(buttonRule, /position:\s*relative/u);
});

test('fill mode lifts the player above YouTube page chrome', () => {
  // `#player-container` is a stacking context (view-transition-name), so the
  // player's own z-index is trapped inside it and the related list, metadata
  // and comments paint over the pinned player. The container must be lifted.
  const css = readFileSync(new URL('../src/styles/player.css', import.meta.url), 'utf8');
  const rule = /ytd-watch-flexy:has\(#movie_player\[data-yp-fill\]\) #player-container \{([^}]*)\}/u.exec(css)?.[1] ?? '';
  const z = Number(/z-index:\s*(\d+)/u.exec(rule)?.[1]);
  assert.ok(Number.isFinite(z), 'fill mode raises the player container');
  // Above YouTube's own chrome: masthead 2020, guide 2030, snackbar 20000.
  assert.ok(z > 20000, `z-index ${z} must outrank YouTube's page chrome`);
  // Below our own overlays, so settings, toasts and night mode stay usable.
  assert.ok(z < 2147483600, `z-index ${z} must stay below our settings layer`);
});
