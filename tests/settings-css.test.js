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
  // Anchored to the start of a rule so the full-rail override for the same
  // element (which lists it after a parent selector) is not read instead.
  const body = ruleBlock(String.raw`(?:^|\n)\.yp-settings-dock__resizer`);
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

test('the empty search state is a centered, composed block', () => {
  const block = ruleBlock(String.raw`\.yp-hits__empty`);
  assert.match(block, /display:\s*flex/);
  assert.match(block, /flex-direction:\s*column/);
  assert.match(block, /align-items:\s*center/);
  assert.match(block, /justify-content:\s*center/);
  assert.match(block, /text-align:\s*center/);
  for (const part of ['icon', 'title', 'hint', 'action']) {
    assert.ok(ruleBlock(String.raw`\.yp-hits__empty-${part}`), part);
  }
});

test('new settings entrances and press effects require full motion', () => {
  const start = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  const end = css.indexOf('@media (prefers-reduced-motion: reduce)', start);
  assert.ok(start >= 0 && end > start);
  const motion = css.slice(start, end);
  // The pane fades only when it is first mounted; repeating that animation on
  // every tab click was a measurable cost with no visual value.
  assert.match(motion, /\.yp-settings__panel\.is-entering\b/);
  assert.doesNotMatch(motion, /\.yp-settings__panel,\s*\n\s*\.yp-hits/);
  assert.match(motion, /\.yp-hits:not\(\[hidden\]\)/);
  assert.match(motion, /\.yp-confirm\s*\{[^}]*animation:/);
  assert.match(motion, /\.yp-settings__tab:active/);
  assert.match(motion, /\.yp-switch__input:active/);
});

test('the Comments preview board has two palettes, a wrap-safe stage and sample highlights', () => {
  for (const theme of ['light', 'dark']) {
    const block = ruleBlock(String.raw`\.yp-ck-demo\[data-theme='${theme}'\]`);
    assert.ok(block, theme);
    assert.match(block, /--demo-surface:/);
    assert.match(block, /--demo-fg:/);
  }
  assert.match(ruleBlock(String.raw`\.yp-ck-demo__stage`), /flex-wrap:\s*wrap/);
  assert.match(ruleBlock(String.raw`\.yp-ck-demo__cards`), /position:\s*absolute/);
  assert.match(ruleBlock(String.raw`\.yp-ck-demo\s+\.is-sample`), /outline:\s*2px solid/);
  assert.match(ruleBlock(String.raw`\.yp-row::before`), /--yp-primary-soft/);
  assert.match(ruleBlock(String.raw`\.yp-row::before`), /opacity:\s*0/);
  assert.match(ruleBlock(String.raw`\.yp-row\.is-sample-source::before`), /opacity:\s*1/);
  assert.doesNotMatch(css, /inset 3px 0 0 var\(--yp-primary\)/);
  assert.match(css, /@keyframes\s+yp-ck-demo-life/);
});

test('every setting row fades in a hover wash', () => {
  assert.match(
    css,
    /\.yp-row:hover::before,\s*\.yp-row\.is-sample-source::before\s*\{[^}]*opacity:\s*1/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-row::before`),
    /transition:\s*opacity var\(--yp-duration\)/,
  );
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\) \{[^}]*\.yp-row::before[^}]*transition:\s*none/,
  );
});

test('the live preview card stands apart from ordinary settings groups', () => {
  assert.match(css, /:has\(\.yp-tab-demo\)\s*\{[^}]*position:\s*sticky/);
  assert.match(css, /:has\(\.yp-tab-demo\)\s*\{[^}]*radial-gradient/);
  assert.match(css, /:has\(\.yp-tab-demo\)\s*\{[^}]*box-shadow:\s*0 0 0 1px/);
  assert.match(css, /:has\(\.yp-tab-demo\)::before\s*\{[^}]*linear-gradient/);
  assert.match(css, /:has\(\.yp-tab-demo\)\s*>\s*\.yp-card__title\s*\{[^}]*--yp-primary/);
});

test('rule groups have a sticky preview, master switches and animated disclosures', () => {
  const wrap = ruleBlock(String.raw`\.yp-rule-demo-wrap`);
  assert.match(wrap, /position:\s*sticky/);
  assert.doesNotMatch(wrap, /border-radius/, 'the sticky preview has square corners');
  assert.match(ruleBlock(String.raw`\.yp-rule-demo-wrap--nav`), /max-block-size/);
  assert.match(ruleBlock(String.raw`\.yp-subgroup__items`), /border-inline-start/);
  assert.match(
    ruleBlock(String.raw`\.yp-switch__input:indeterminate \+ \.yp-switch__track::after`),
    /border-radius/,
  );
  assert.match(ruleBlock(String.raw`\.yp-card__body`), /box-sizing:\s*border-box/);
  assert.match(css, /\.yp-card__summary\s*\{[^}]*transition:/);
  assert.match(css, /\.yp-card__summary:hover\s*\{[^}]*background:/);
  assert.match(css, /\.yp-card__summary:focus-visible\s*\{[^}]*outline:/);
  assert.match(css, /\.yp-card__summary svg\s*\{[^}]*transition:\s*transform/);
});

test('an expanded section is marked by its outline, never by a different fill', () => {
  const open = ruleBlock(String.raw`\.yp-card--collapsible\[open\]`);
  assert.match(open, /border-color:\s*color-mix\(/);
  assert.match(open, /box-shadow:\s*0 0 0 1px color-mix\(/);
  assert.doesNotMatch(open, /background/);
  assert.doesNotMatch(css, /\.yp-card--collapsible\[open\]\s*\{[^}]*background/);
  const bar = ruleBlock(String.raw`\.yp-card--collapsible\[open\]::before`);
  assert.match(bar, /position:\s*absolute/);
  assert.match(bar, /inset-inline-start:\s*0/);
  assert.match(bar, /background:\s*var\(--yp-primary\)/);
  assert.match(ruleBlock(String.raw`\.yp-card--collapsible`), /transition:/);
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\) \{[^}]*\.yp-card--collapsible[^}]*transition:\s*none/,
  );
});

test('every tab preview board dims its off state and outlines hovered samples', () => {
  for (const board of ['.yp-player-demo', '.yp-dislikes-demo']) {
    assert.match(
      ruleBlock(String.raw`${board}\s+\.is-sample`),
      /outline:\s*2px solid var\(--yp-primary\)/,
      board,
    );
    assert.match(css, new RegExp(`${board.replace('.', '\\.')}\\.is-off`), board);
  }
  assert.match(ruleBlock(String.raw`\.yp-player-demo__frame`), /block-size:\s*190px/);
  assert.match(ruleBlock(String.raw`\.yp-player-demo__off`), /display:\s*none/);
  assert.match(ruleBlock(String.raw`\.yp-dislikes-demo__bar\.is-color \.yp-dislikes-demo__bar-likes`), /--yp-like/);
  assert.match(ruleBlock(String.raw`\.yp-dislikes-demo__bar\[hidden\]`), /display:\s*none/);
  assert.match(ruleBlock(String.raw`\.yp-rule-demo`), /border:\s*1px dashed/);
  assert.match(ruleBlock(String.raw`\.yp-rule-demo \.is-hidden-rule`), /opacity:\s*0\.26/);
  assert.match(ruleBlock(String.raw`\.yp-rule-demo\.is-off`), /opacity:\s*0\.55/);
});

test('the Video card preview mirrors every switch and watched style', () => {
  // The three "hidden part" selectors share one rule; only the last one
  // touches `{`, so check the list and the declaration separately.
  for (const state of ['is-no-avatar', 'is-no-meta', 'is-no-preview']) {
    assert.match(css, new RegExp(`\\.yp-card-demo__card\\.${state} \\.yp-card-demo__`), state);
  }
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__card\.is-no-preview \.yp-card-demo__preview`),
    /display:\s*none/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__card\.is-full-title \.yp-card-demo__title`),
    /-webkit-line-clamp:\s*unset/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__card\.is-watched-badge \.yp-card-demo__mark`),
    /display:\s*grid/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__card\.is-watched-dim \.yp-card-demo__thumb::before`),
    /--yp-demo-dim/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__card\.is-watched-fade`),
    /opacity:\s*var\(--yp-demo-fade\)/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__card\.is-watched-grayscale`),
    /filter:\s*grayscale\(1\)/,
  );
  // Watched blur composes with the global thumbnail blur instead of replacing
  // it, so both settings stay visible at once.
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__card\.is-watched-blur \.yp-card-demo__picture`),
    /filter:\s*blur\(calc\(var\(--yp-demo-blur[^)]*\) \+ var\(--yp-demo-thumb-blur/,
  );
  // The hover rule lists two selectors; only the last one touches `{`. Hover
  // clears the watched part only and keeps the thumbnail blur.
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__card\.is-watched-blur:focus-within \.yp-card-demo__picture`),
    /filter:\s*blur\(var\(--yp-demo-thumb-blur/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo__strip`),
    /display:\s*none/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo\.is-watched-collapse \.yp-card-demo__strip`),
    /display:\s*flex/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo\.is-watched-hide \.yp-card-demo__card`),
    /display:\s*none/,
  );
  assert.match(
    ruleBlock(String.raw`\.yp-card-demo\.is-watched-hide \.yp-card-demo__hidden`),
    /display:\s*flex/,
  );
  assert.match(ruleBlock(String.raw`\.yp-card-demo\.is-off \.yp-card-demo__card`), /opacity:\s*0\.4/);
  assert.match(ruleBlock(String.raw`\.yp-card-demo \.is-sample`), /outline:\s*2px solid/);
});

test('the General preview board moves the toast to every corner', () => {
  for (const position of ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right']) {
    const block = ruleBlock(String.raw`\.yp-general-demo__toast\.is-${position}`);
    assert.ok(block, position);
    assert.match(block, /inset-block/);
  }
  assert.match(ruleBlock(String.raw`\.yp-general-demo__toast\[hidden\]`), /display:\s*none/);
  assert.match(ruleBlock(String.raw`\.yp-general-demo__off\[hidden\]`), /display:\s*none/);
  assert.match(ruleBlock(String.raw`\.yp-general-demo__keys`), /inline-flex/);
  assert.match(ruleBlock(String.raw`\.yp-general-demo \.is-sample`), /outline:\s*2px solid/);
  assert.match(ruleBlock(String.raw`\.yp-general-demo \.is-dim`), /opacity:\s*0\.32/);
});

test('the header preview draws a compact masthead row', () => {
  assert.match(ruleBlock(String.raw`\.yp-rule-demo__masthead`), /display:\s*flex/);
  assert.match(ruleBlock(String.raw`\.yp-rule-demo__brand-mark`), /color:\s*var\(--yp-accent\)/);
  assert.match(ruleBlock(String.raw`\.yp-rule-demo__bell::after`), /var\(--yp-accent\)/);
  assert.match(ruleBlock(String.raw`\.yp-rule-demo__masthead-avatar`), /border-radius:\s*50%/);
});

test('cache entities keep their own colours, never the accent', () => {
  const tokens = { translate: '--yp-cache-translations', watched: '--yp-cache-watched' };
  for (const [entity, token] of Object.entries(tokens)) {
    const fill = ruleBlock(String.raw`\.yp-cache__lane\[data-entity='${entity}'\] \.yp-cache__fill`);
    assert.match(fill, new RegExp(`background:\\s*var\\(${token}\\)`), `${entity} fill`);
    assert.doesNotMatch(fill, /--yp-primary|--yp-success/, `${entity} fill is not the accent`);
    const dot = ruleBlock(String.raw`\.yp-cache__item\[data-entity='${entity}'\] \.yp-cache__dot`);
    assert.match(dot, new RegExp(`background:\\s*var\\(${token}\\)`), `${entity} dot`);
    // A tinted track keeps the entity readable in the empty part of the bar.
    const lane = ruleBlock(String.raw`\.yp-cache__lane\[data-entity='${entity}'\]`);
    const mix = lane.match(/color-mix\(in srgb,\s*var\((--yp-cache-[a-z]+)\)\s*(\d+)%/);
    assert.ok(mix, `${entity} lane tint`);
    assert.equal(mix[1], token);
    assert.ok(Number(mix[2]) >= 25, `${entity} lane tint is strong enough to see`);
  }
});

test('the masthead entrance mirrors the native round icon controls', () => {
  const block = ruleBlock(String.raw`\.yp-masthead-button`);
  assert.match(block, /width:\s*40px/);
  assert.match(block, /height:\s*40px/);
  assert.match(block, /border-radius:\s*50%/);
  assert.match(block, /color:\s*var\(--yp-fg\)/);
  assert.match(css, /\.yp-masthead-button:hover\s*\{[^}]*background:\s*var\(--yp-hover/);
  assert.match(css, /\.yp-masthead-button\[aria-expanded='true'\]\s*\{[^}]*color:\s*var\(--yp-primary/);
  assert.match(css, /\.yp-masthead-button > svg\s*\{[^}]*pointer-events:\s*none/);
});
