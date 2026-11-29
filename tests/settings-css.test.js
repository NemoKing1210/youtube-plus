import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const css = readFileSync(
  join(import.meta.dirname, '..', 'src', 'styles', 'settings.css'),
  'utf8',
);

/** Return the declaration block of the first rule whose selector matches. */
function ruleBlock(selectorPattern) {
  const match = css.match(new RegExp(`${selectorPattern}\\s*\\{([^}]*)\\}`));
  return match ? match[1] : null;
}

test('hidden attribute wins over component display rules', () => {
  const block = ruleBlock(String.raw`\.yp-settings\s+\[hidden\]`);
  assert.ok(block, 'settings.css must scope a [hidden] rule to the rail');
  assert.match(block, /display:\s*none/);
});

test('conditional rows have reveal and hide animations', () => {
  assert.match(css, /\.is-revealing[^{]*\{[^}]*animation:/);
  assert.match(css, /\.is-hiding[^{]*\{[^}]*animation:/);
  assert.match(css, /@keyframes\s+yp-reveal-in/);
  assert.match(css, /@keyframes\s+yp-reveal-out/);
});

test('the page is pushed only while the rail is docked', () => {
  assert.match(
    css,
    /html\.yp-settings-docked body\s*\{[^}]*padding-right:\s*var\(--yp-settings-dock[^)]*\)\s*!important/,
  );
  assert.match(css, /html\.yp-settings-docked body\s*\{[^}]*box-sizing:\s*border-box/);
  assert.doesNotMatch(css, /(^|\n)body\s*\{[^}]*padding-right/m);
});

test('the rail is a fixed-height panel on the right edge', () => {
  const dock = ruleBlock(String.raw`\.yp-settings-dock`);
  assert.match(dock, /position:\s*fixed/);
  assert.match(dock, /inset:\s*0/);
  const rail = ruleBlock(String.raw`\.yp-settings`);
  assert.match(rail, /position:\s*absolute/);
  assert.match(rail, /right:\s*0/);
  assert.match(rail, /width:\s*var\(--yp-settings-panel/);
  assert.match(rail, /height:\s*100(d)?vh/);
  assert.match(rail, /transform:\s*translateX\(100%\)/);
});

test('the resizer sits on the rail’s left edge', () => {
  const body = ruleBlock(String.raw`\.yp-settings-dock__resizer`);
  assert.match(body, /right:\s*calc\(var\(--yp-settings-panel/);
});

test('a narrow rail keeps an icon tab strip', () => {
  const body = ruleBlock(String.raw`\.yp-settings-dock\.is-compact \.yp-settings__tabs`);
  assert.match(body, /flex-basis:\s*60px/);
  assert.match(css, /is-compact \.yp-settings__tab-label[^{]*\{[^}]*clip-path:\s*inset\(50%\)/);
});

test('the modal backdrop is gone', () => {
  assert.doesNotMatch(css, /yp-settings-backdrop/);
  assert.doesNotMatch(css, /is-narrow/);
});

test('right-anchored toasts move with the page shift', () => {
  assert.match(
    css,
    /html\.yp-settings-docked \.yp-toast-host--top-right[^{]*\{[^}]*right:\s*calc\(var\(--yp-settings-dock/,
  );
});

test('the body scrolls and keeps the action footer visible', () => {
  assert.match(ruleBlock(String.raw`\.yp-settings__body`), /overflow:\s*auto/);
  assert.match(ruleBlock(String.raw`\.yp-settings__actions`), /border-top:/);
});

test('new settings entrances and press effects require full motion', () => {
  const start = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  const end = css.indexOf('@media (prefers-reduced-motion: reduce)', start);
  assert.ok(start >= 0 && end > start);
  const motion = css.slice(start, end);
  assert.match(motion, /\.yp-settings__panel\b/);
  assert.match(motion, /\.yp-hits:not\(\[hidden\]\)/);
  assert.match(motion, /\.yp-confirm\s*\{[^}]*animation:/);
  assert.match(motion, /\.yp-settings__tab:active/);
  assert.match(motion, /\.yp-switch__input:active/);
});
