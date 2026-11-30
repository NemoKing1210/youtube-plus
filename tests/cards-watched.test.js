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

/** Just enough DOM for `el()` and the history row to render outside a browser. */
function fakeElement(tag) {
  return {
    tagName: tag,
    className: '',
    textContent: '',
    dataset: {},
    attributes: new Map(),
    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    },
    getAttribute(name) {
      return this.attributes.has(name) ? this.attributes.get(name) : null;
    },
    addEventListener() {},
    append() {},
  };
}

test('every custom card control renders a node the panel can host', async () => {
  // The renderer treats a custom control's return value as the node itself and
  // writes `dataset.ypFind` on it, so a spec that returned `{ node, refresh }`
  // silently broke the whole tab. Guard the contract, not one renderer.
  globalThis.document = { createElement: (tag) => fakeElement(tag) };
  try {
    const { videoCardSection } = await import('../src/features/cards/settings.js');
    const flatten = (controls) =>
      (controls || []).flatMap((control) =>
        control.type === 'group' ? flatten(control.controls) : [control],
      );
    // The tracked-history row is the custom control that appears with tracking.
    const custom = flatten(videoCardSection().controls).find(
      (control) => control.type === 'custom' && typeof control.showIf === 'function',
    );
    assert.ok(custom, 'the tracked-history row must be a custom control');
    const node = custom.render({});
    assert.equal(typeof node.dataset, 'object');
    assert.equal(typeof node.addEventListener, 'function');
    assert.equal(typeof node.setAttribute, 'function');
  } finally {
    delete globalThis.document;
  }
});
