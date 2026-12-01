import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultsOf, field, normalizeField } from '../src/core/schema.js';
import {
  bestTextColor,
  contrastRatio,
  ensureContrast,
  isLight,
  mixHex,
  normalizeHex,
  rgba,
} from '../src/utils/color.js';
import {
  ACCENT_PRESETS,
  BACKGROUND_MODES,
  DEFAULT_ACCENT,
  FONT_MODES,
  FONT_STACKS,
  THEMES,
  isValidFont,
  resolveFont,
} from '../src/features/appearance/config.js';
import {
  basePalette,
  buildAppearanceCss,
  derivePalette,
  THEME_BASE,
} from '../src/features/appearance/palette.js';
import {
  appearanceBadge,
  appearanceFields,
  appearanceTab,
} from '../src/features/appearance/settings.js';
import { buildIndex } from '../src/features/settings/search.js';
import { ICON_NAMES } from '../src/ui/icons.js';
import en from '../src/i18n/locales/en.js';

/* Colour toolkit ------------------------------------------------------- */

test('normalizeHex accepts short, long and bare hex and rejects everything else', () => {
  assert.equal(normalizeHex('#ABC'), '#aabbcc');
  assert.equal(normalizeHex('ff0033'), '#ff0033');
  assert.equal(normalizeHex('#ff0033'), '#ff0033');
  assert.equal(normalizeHex('rgb(1, 2, 3)', '#000000'), '#000000');
  assert.equal(normalizeHex(null, '#123456'), '#123456');
});

test('mixHex and rgba produce predictable CSS colours', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(mixHex('#ff0000', '#0000ff', 0), '#ff0000');
  assert.equal(mixHex('#ff0000', '#0000ff', 1), '#0000ff');
  assert.equal(rgba('#ff0000', 0.5), 'rgba(255, 0, 0, 0.5)');
});

test('contrast helpers find readable text', () => {
  assert.ok(Math.abs(contrastRatio('#000000', '#ffffff') - 21) < 0.01);
  assert.equal(isLight('#ffffff'), true);
  assert.equal(isLight('#000000'), false);
  assert.equal(bestTextColor('#ffffff'), '#0f0f0f');
  assert.ok(contrastRatio(bestTextColor('#000000'), '#000000') >= 4.5);
  assert.ok(contrastRatio(ensureContrast('#777777', '#888888', 3), '#888888') >= 3);
});

test('field.color stores a normalized hex or falls back to its default', () => {
  const spec = field.color('#ff0033');
  assert.equal(normalizeField(spec, '#ABC'), '#aabbcc');
  assert.equal(normalizeField(spec, 'indigo'), '#ff0033');
  assert.equal(normalizeField(spec, 42), '#ff0033');
});

/* Config --------------------------------------------------------------- */

test('font stacks are validated before they reach CSS', () => {
  assert.equal(isValidFont("'Noto Sans', Arial, sans-serif"), true);
  assert.equal(isValidFont('Arial'), true);
  assert.equal(isValidFont(''), false);
  assert.equal(isValidFont('Arial; color: red'), false);
  assert.equal(isValidFont('Arial}'), false);
  assert.equal(isValidFont('a'.repeat(121)), false);
  assert.equal(resolveFont('serif'), FONT_STACKS.serif);
  assert.equal(resolveFont('custom', 'Arial'), 'Arial');
  assert.equal(resolveFont('custom', 'bad;'), FONT_STACKS.default);
  assert.equal(resolveFont('unknown'), FONT_STACKS.default);
});

test('the option lists and presets are stable', () => {
  assert.deepEqual(THEMES, ['auto', 'light', 'dark']);
  assert.deepEqual(BACKGROUND_MODES, ['theme', 'tint', 'custom']);
  assert.deepEqual(FONT_MODES, ['default', 'system', 'serif', 'mono', 'custom']);
  assert.equal(ACCENT_PRESETS[0].color, DEFAULT_ACCENT);
  assert.equal(new Set(ACCENT_PRESETS.map((preset) => preset.id)).size, ACCENT_PRESETS.length);
});

/* Palette -------------------------------------------------------------- */

test('the untouched default still repaints YouTube with the theme palette', () => {
  const base = basePalette('dark');
  const palette = derivePalette({
    theme: 'dark',
    base,
    accent: DEFAULT_ACCENT,
    accentChanged: false,
    background: 'theme',
  });
  assert.equal(palette.customSurface, false);
  assert.equal(palette.primary, base.primary);
  assert.equal(palette.accent, DEFAULT_ACCENT);
  assert.equal(palette.surface, base.surface);
  // The skin is part of the look, so even the untouched defaults carry it;
  // only the script's own `--yp-*` overrides stay unwritten.
  const css = buildAppearanceCss(palette, { background: 'theme' });
  assert.doesNotMatch(css, /--yp-primary:/);
  assert.match(css, /html\[data-yp-skin\]/);
  assert.match(css, /--yt-spec-base-background: #0f0f0f !important/);
});

test('a changed accent replaces primary, accent and brand', () => {
  const palette = derivePalette({
    theme: 'dark',
    base: basePalette('dark'),
    accent: '#00ff00',
    accentChanged: true,
    background: 'theme',
  });
  assert.equal(palette.primary, '#00ff00');
  assert.equal(palette.accent, '#00ff00');
  assert.equal(palette.brand, '#00ff00');
  const css = buildAppearanceCss(palette, { accentChanged: true, background: 'theme' });
  assert.match(css, /--yp-primary: #00ff00 !important/);
  assert.match(css, /--yp-accent: #00ff00 !important/);
  assert.match(css, /--yp-brand: #00ff00 !important/);
  assert.match(css, /--yp-accent-tint: #\w{6} !important/);
  assert.match(css, /--yp-accent-border: rgba\(0, 255, 0, [\d.]+\) !important/);
  assert.ok(contrastRatio(palette.accentInk, palette.accentTint) >= 4.5);
  assert.doesNotMatch(css, /--yp-surface:/);
});

test('a custom background derives readable text, borders and controls', () => {
  const palette = derivePalette({
    theme: 'dark',
    base: basePalette('dark'),
    accent: DEFAULT_ACCENT,
    accentChanged: false,
    background: 'custom',
    backgroundCustom: '#f5e6c8',
  });
  assert.equal(palette.surface, '#f5e6c8');
  assert.equal(palette.customSurface, true);
  assert.equal(palette.lightSurface, true);
  assert.ok(contrastRatio(palette.fg, palette.surface) >= 4.5);
  assert.ok(contrastRatio(palette.muted, palette.surface) >= 3);
  assert.ok(contrastRatio(palette.primary, palette.surface) >= 3);
  assert.equal(palette.bg, '#f5e6c8');

  const css = buildAppearanceCss(palette, { background: 'custom' });
  assert.match(css, /--yp-bg: #f5e6c8 !important/);
  assert.match(css, /--yp-surface: #f5e6c8 !important/);
  assert.match(css, /--yp-fg: #0f0f0f !important/);
  assert.match(css, /--yp-accent-tint: #\w{6} !important/);
  assert.match(css, /color-scheme: light !important/);
});

test('a tint mixes the accent into the theme surface', () => {
  const base = basePalette('light');
  const palette = derivePalette({
    theme: 'light',
    base,
    accent: '#00b8d4',
    accentChanged: true,
    background: 'tint',
  });
  assert.equal(palette.customSurface, true);
  assert.notEqual(palette.surface, base.surface);
  assert.notEqual(palette.bg, base.bg);
  assert.equal(palette.lightSurface, true);
});

test('basePalette lets live tokens win over the built-in theme', () => {
  const palette = basePalette('dark', { primary: '#abcdef', surface: '#101010' });
  assert.equal(palette.primary, '#abcdef');
  assert.equal(palette.surface, '#101010');
  assert.equal(palette.fg, THEME_BASE.dark.fg);
});

test('the font and the YouTube skin reach the generated sheet', () => {
  const palette = derivePalette({ theme: 'dark', base: basePalette('dark') });
  const fontCss = buildAppearanceCss(palette, {
    font: "'Noto Sans', Arial, sans-serif",
  });
  assert.match(fontCss, /--yp-font: 'Noto Sans', Arial, sans-serif !important/);
  // A font alone never changes the page; the skin keeps YouTube's own font.
  assert.doesNotMatch(fontCss, /font-family: 'Noto Sans'/);

  const skinCss = buildAppearanceCss(palette, {
    font: 'Arial',
    siteFont: true,
  });
  assert.match(skinCss, /html\[data-yp-skin\]/);
  assert.match(skinCss, /--yt-spec-base-background: #0f0f0f !important/);
  assert.match(skinCss, /--yt-spec-text-primary: #f1f1f1 !important/);
  assert.match(skinCss, /html\[data-yp-skin\] body/);
  assert.match(skinCss, /font-family: Arial !important/);
  assert.match(skinCss, /ytd-app/);
  // The guide, the visible menu cards and the search pill follow the accent.
  assert.match(skinCss, /ytd-guide-renderer/);
  // Shorts paints the watch-while rail from a literal internal property, so
  // the sheet has to drop it and let the page canvas show through.
  assert.match(
    skinCss,
    /html\[data-yp-skin\] :is\(ytd-shorts\[is-watch-while-mode\] \.navigation-container, \.ytd-shorts\[is-watch-while-mode\] \.navigation-container\) \{\n\s+background-color: transparent !important;\n\}/,
  );
  // The Shorts cinematic ambience is a canvas layer behind the player; the
  // tinted page canvas replaces it.
  assert.match(
    skinCss,
    /html\[data-yp-skin\] :is\(ytd-shorts #shorts-cinematic-container, \.ytd-shorts #shorts-cinematic-container\) \{\n\s+display: none !important;\n\}/,
  );
  assert.match(skinCss, /ytd-menu-popup-renderer/);
  assert.match(skinCss, /tp-yt-paper-listbox\.dropdown-content/);
  assert.doesNotMatch(skinCss, /:is\(tp-yt-iron-dropdown/);
  assert.doesNotMatch(skinCss, /:is\(ytd-popup-container/);
  assert.match(skinCss, /\.ytSearchboxComponentInputBox/);
  assert.match(skinCss, /\.ytSearchboxComponentSearchButton/);
  // The pill's left half takes the accent edge too, and its focus state turns
  // the edge to the accent with a soft ring; YouTube's own ring is dropped.
  assert.match(
    skinCss,
    /html\[data-yp-skin\] \.ytSearchboxComponentInputBox \{\n\s+border-color: rgba\([\d., ]+\) !important;\n\s+box-shadow: none !important;\n\}/,
  );
  assert.match(
    skinCss,
    /html\[data-yp-skin\] \.ytSearchboxComponentInputBox:focus-within \{\n\s+border-color: #[0-9a-f]{6} !important;\n\s+box-shadow: 0 0 0 3px rgba\([\d., ]+\) !important;\n\}/,
  );
  assert.match(skinCss, /:not\(\[data-yp-ui\]\)/);
  assert.match(
    skinCss,
    /:is\(\.ytSearchboxComponentInput, ytd-searchbox input#search, ytd-searchbox #search-input\) \{\n\s+background-color: transparent !important/,
  );
  assert.match(skinCss, /--yt-spec-menu-background: #[0-9a-f]{6} !important/);
  assert.match(skinCss, /--yt-spec-badge-chip-background: rgba\(/);
});

/* Settings tab --------------------------------------------------------- */

const flatten = (controls) =>
  (controls || []).flatMap((control) =>
    control.type === 'group' ? flatten(control.controls) : [control],
  );

test('the Appearance tab has a preview, live samples and localised labels', () => {
  const tab = appearanceTab();
  assert.equal(tab.id, 'appearance');
  assert.ok(tab.titleKey in en);
  assert.ok(ICON_NAMES.includes(tab.icon), tab.icon);

  const preview = tab.sections[0];
  assert.equal(preview.controls[0].type, 'custom');
  assert.equal(typeof preview.controls[0].render, 'function');

  const controls = tab.sections.flatMap((section) => flatten(section.controls));
  for (const section of tab.sections) {
    assert.ok(section.titleKey in en, section.titleKey);
    assert.ok(section.descKey in en, `${section.titleKey} needs a description`);
  }
  for (const control of controls) {
    if (control.labelKey) assert.ok(control.labelKey in en, control.labelKey);
    if (control.hintKey) assert.ok(control.hintKey in en, control.hintKey);
    if (control.textKey) assert.ok(control.textKey in en, control.textKey);
    if (!control.path) continue;
    assert.equal(control.sampleId, control.path, `${control.path} needs a preview sample`);
  }

  const paths = controls.filter((control) => control.path).map((control) => control.path);
  assert.equal(new Set(paths).size, paths.length, 'duplicate control path');
});

test('option lists and accent presets point at existing translations', () => {
  const controls = appearanceTab().sections.flatMap((section) => flatten(section.controls));
  const byPath = (path) => controls.find((control) => control.path === path);

  const theme = byPath('theme');
  assert.deepEqual(theme.options.map((option) => option.value), THEMES);
  for (const option of theme.options) assert.ok(option.labelKey in en);

  const background = byPath('background');
  assert.deepEqual(background.options.map((option) => option.value), BACKGROUND_MODES);
  for (const option of background.options) assert.ok(option.labelKey in en);

  const font = byPath('font');
  assert.deepEqual(font.options.map((option) => option.value), FONT_MODES);
  for (const option of font.options) assert.ok(option.labelKey in en);

  const accent = byPath('accent');
  assert.equal(accent.type, 'color');
  assert.equal(accent.presets.length, ACCENT_PRESETS.length);
  for (const preset of accent.presets) assert.ok(preset.labelKey in en, preset.labelKey);
});

test('conditional controls follow the draft', () => {
  const controls = appearanceTab().sections.flatMap((section) => flatten(section.controls));
  const byPath = (path) => controls.find((control) => control.path === path);

  assert.equal(byPath('enabled').showIf, undefined);
  assert.equal(byPath('accent').showIf({ enabled: true }, {}), true);
  assert.equal(byPath('accent').showIf({ enabled: false }, {}), false);

  const customBackground = byPath('backgroundCustom');
  assert.equal(customBackground.showIf({ enabled: true, background: 'custom' }, {}), true);
  assert.equal(customBackground.showIf({ enabled: true, background: 'tint' }, {}), false);

  const customFont = byPath('fontCustom');
  assert.equal(customFont.showIf({ enabled: true, font: 'custom' }, {}), true);
  assert.equal(customFont.showIf({ enabled: true, font: 'serif' }, {}), false);

  const siteFont = byPath('siteFont');
  assert.equal(siteFont.showIf({ enabled: true, font: 'system' }, {}), true);
  assert.equal(siteFont.showIf({ enabled: true, font: 'default' }, {}), false);
  assert.equal(siteFont.showIf({ enabled: false, font: 'system' }, {}), false);

  // The skin has no switch and no "turn it on" hint: enabling Appearance is
  // enough. Both must stay gone from the tab.
  assert.equal(byPath('siteSkin'), undefined);
  assert.equal(
    controls.find((control) => control.textKey === 'appearance.skinHint'),
    undefined,
  );
});

test('the badge counts non-default choices and shows Off when disabled', () => {
  const defaults = defaultsOf(appearanceFields());
  assert.equal(appearanceBadge({ appearance: defaults }), '');
  assert.equal(appearanceBadge({ appearance: { ...defaults, enabled: false } }), en['common.off']);
  assert.equal(
    appearanceBadge({
      appearance: { ...defaults, theme: 'light', accent: '#00ff00', glass: true },
    }),
    '3',
  );
});

test('the rail shows a dot and the tab head the count', () => {
  const tab = appearanceTab();
  const defaults = defaultsOf(appearanceFields());
  assert.equal(tab.railBadge, false);
  assert.equal(tab.badge({ appearance: defaults }), '');
  assert.equal(tab.navBadge({ appearance: defaults }), '');
  assert.equal(tab.navBadge(undefined), '');
  assert.equal(tab.navBadge({ appearance: { ...defaults, accent: '#00ff00' } }), '1');
  assert.equal(tab.navBadge({ appearance: { ...defaults, enabled: false } }), en['common.off']);
});

test('search finds the accent picker by a preset name', () => {
  const index = buildIndex([appearanceTab()]);
  const hits = index.filter((entry) => entry.id === 'accent');
  assert.equal(hits.length, 1);
  assert.match(hits[0].text.toLowerCase(), /yellow/);
});
