import test from 'node:test';
import assert from 'node:assert/strict';
import { ICON_NAMES, iconMask } from '../src/ui/icons.js';

test('settings and tab icons exist', () => {
  for (const name of ['settings', 'close', 'search', 'info', 'eyeOff', 'grid', 'play', 'download', 'chevronDown']) {
    assert.ok(ICON_NAMES.includes(name), name);
  }
});

test('header preview icons exist', () => {
  for (const name of ['menu', 'bell', 'microphone', 'plus']) {
    assert.ok(ICON_NAMES.includes(name), name);
  }
});

test('player control icons have a mask form', () => {
  // Player-bar buttons mount during the player's own first render, and the
  // renderer never paints an inline <svg> inside them (the button background
  // does paint). The mask draws the same path without an SVG child.
  for (const name of [
    'rewind', 'forward', 'minus', 'plus', 'link', 'hash', 'transcript', 'stats',
    'pip', 'camera', 'expand',
  ]) {
    const mask = iconMask(name);
    assert.match(mask, /^url\("data:image\/svg\+xml,/u, name);
    assert.match(mask, /center \/ contain no-repeat$/u, name);
  }
  assert.equal(iconMask('nope'), '');
  // The path survives the encoding, so the mask draws the same glyph.
  assert.ok(
    decodeURIComponent(iconMask('plus')).includes("d='M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z'"),
  );
});
