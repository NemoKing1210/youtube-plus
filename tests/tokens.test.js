import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');

const REQUIRED = [
  '--yp-primary', '--yp-primary-soft', '--yp-on-primary', '--yp-danger',
  '--yp-brand', '--yp-surface', '--yp-surface-2', '--yp-surface-3',
  '--yp-border', '--yp-muted', '--yp-radius-card', '--yp-radius-dialog',
  '--yp-duration-fast', '--yp-duration', '--yp-duration-slow', '--yp-ease',
];

test('every required token is declared', () => {
  for (const token of REQUIRED) assert.match(css, new RegExp(`${token}:`), token);
});

test('dark and light define the theme-dependent tokens', () => {
  const dark = css.slice(css.indexOf("data-yp-theme='dark'"), css.indexOf("data-yp-theme='light'"));
  const light = css.slice(css.indexOf("data-yp-theme='light'"), css.indexOf(':root:not'));
  for (const token of ['--yp-primary', '--yp-surface', '--yp-surface-2', '--yp-border', '--yp-muted']) {
    assert.match(dark, new RegExp(`${token}:`), `dark ${token}`);
    assert.match(light, new RegExp(`${token}:`), `light ${token}`);
  }
  assert.match(dark, /--yp-primary:\s*#3ea6ff/i);
  assert.match(light, /--yp-primary:\s*#065fd4/i);
});

const CACHE_TOKENS = ['--yp-cache-translations', '--yp-cache-watched'];
const ACCENT_COLOURS = ['#ff0033', '#3ea6ff', '#065fd4', '#66d899', '#137b48'];

test('each storage entity owns a colour in every theme', () => {
  const blocks = [
    css.slice(css.indexOf("data-yp-theme='dark'"), css.indexOf("data-yp-theme='light'")),
    css.slice(css.indexOf("data-yp-theme='light'"), css.indexOf(':root:not')),
    css.slice(css.indexOf(':root:not([data-yp-theme])')),
  ];
  for (const block of blocks) {
    for (const token of CACHE_TOKENS) {
      assert.match(block, new RegExp(`${token}:\\s*#[0-9a-f]{6}\\b`, 'i'), token);
    }
  }
  for (const block of blocks) {
    const colours = CACHE_TOKENS.map((token) => block.match(new RegExp(`${token}:\\s*(#[0-9a-f]{6})`, 'i'))[1].toLowerCase());
    assert.notEqual(colours[0], colours[1], 'entities must be distinguishable from each other');
    for (const colour of colours) {
      assert.ok(!ACCENT_COLOURS.includes(colour), `${colour} is part of the accent family`);
    }
  }
});

test('the Comment Kit panel can pick a theme of its own', () => {
  // The settings' Theme control writes `data-yp-theme` on the panel, the
  // player cards and the marker preview. Every `--yp-*` token is declared on
  // `:root`, so each scoped selector must share the root's token block or the
  // override repaints nothing.
  for (const theme of ['dark', 'light']) {
    assert.match(
      css,
      new RegExp(`:root\\[data-yp-theme='${theme}'\\]\\s*,\\s*\\.yp-comment-kit\\[data-yp-theme='${theme}'\\]\\s*\\{`),
      `${theme} tokens reach the panel`,
    );
  }
});

