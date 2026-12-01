/**
 * Appearance palette: turns the user's theme / accent / background / font
 * choices into CSS custom properties.
 *
 * Pure and unit-tested. `THEME_BASE` mirrors the `--yp-*` values in
 * `src/styles/tokens.css`; the engine reads the live values from the document
 * on top of it, so a palette change in `tokens.css` keeps working. Everything
 * is derived from the actual surface colour, which keeps text readable on
 * tinted and custom backgrounds.
 */

import {
  bestTextColor,
  ensureContrast,
  isLight,
  mixHex,
  normalizeHex,
  rgba,
} from '../../utils/color.js';
import { DEFAULT_ACCENT } from './config.js';

const DARK_TEXT = '#0f0f0f';
const LIGHT_TEXT = '#f1f1f1';

/** The `--yp-*` palette of each theme (mirrors `src/styles/tokens.css`). */
export const THEME_BASE = {
  light: {
    bg: '#ffffff',
    primary: '#065fd4',
    primarySoft: 'rgba(6, 95, 212, 0.10)',
    onPrimary: '#ffffff',
    accent: '#ff0033',
    accentSoft: 'rgba(255, 0, 51, 0.14)',
    onAccent: '#ffffff',
    brand: '#ff0033',
    onBrand: '#ffffff',
    fg: DARK_TEXT,
    muted: '#606060',
    surface: '#ffffff',
    surface2: '#f2f2f2',
    surface3: '#e9e9e9',
    border: 'rgba(0, 0, 0, 0.14)',
    hover: 'rgba(0, 0, 0, 0.06)',
    scrim: 'rgba(0, 0, 0, 0.4)',
    danger: '#cc0000',
    success: '#137b48',
    warning: '#905800',
  },
  dark: {
    bg: '#0f0f0f',
    primary: '#3ea6ff',
    primarySoft: 'rgba(62, 166, 255, 0.16)',
    onPrimary: '#0f0f0f',
    accent: '#ff0033',
    accentSoft: 'rgba(255, 0, 51, 0.14)',
    onAccent: '#ffffff',
    brand: '#ff0033',
    onBrand: '#ffffff',
    fg: LIGHT_TEXT,
    muted: '#aaaaaa',
    surface: '#212121',
    surface2: '#181818',
    surface3: '#272727',
    border: 'rgba(255, 255, 255, 0.16)',
    hover: 'rgba(255, 255, 255, 0.08)',
    scrim: 'rgba(0, 0, 0, 0.6)',
    danger: '#ff4e45',
    success: '#66d899',
    warning: '#f6c462',
  },
};

/** Base palette of a theme, optionally overlaid with live `--yp-*` values. */
export function basePalette(theme, live = {}) {
  const base = THEME_BASE[theme] || THEME_BASE.dark;
  const out = { ...base };
  for (const [key, value] of Object.entries(live)) {
    if (typeof value === 'string' && value.trim()) out[key] = value.trim();
  }
  return out;
}

/**
 * Derive every role from the user's choices. `accentChanged` is true when the
 * accent differs from the theme's own accent: only then does it replace the
 * theme's primary/brand colours, so the untouched default look stays intact.
 *
 * @param {object} options
 * @param {'light'|'dark'} options.theme
 * @param {object} [options.base]                 base palette (see basePalette)
 * @param {string} [options.accent]
 * @param {boolean} [options.accentChanged]
 * @param {'theme'|'tint'|'custom'} [options.background]
 * @param {string} [options.backgroundCustom]
 */
export function derivePalette({
  theme = 'dark',
  base,
  accent,
  accentChanged = false,
  background = 'theme',
  backgroundCustom,
} = {}) {
  const fallback = THEME_BASE[theme] || THEME_BASE.dark;
  const source = { ...fallback, ...(base || {}) };
  const accentColor = normalizeHex(accent, source.accent || DEFAULT_ACCENT);
  const customSurface = background === 'tint' || background === 'custom';

  let surface = source.surface;
  let bg = source.bg;
  if (background === 'tint') {
    surface = mixHex(source.surface, accentColor, isLight(source.surface) ? 0.06 : 0.08);
    bg = mixHex(source.bg, accentColor, isLight(source.bg) ? 0.04 : 0.06);
  } else if (background === 'custom') {
    surface = normalizeHex(backgroundCustom, source.surface);
    // The picked colour is the canvas; layers above it stay slightly lighter.
    bg = surface;
  }

  const lightSurface = isLight(surface);
  const fg = customSurface ? bestTextColor(surface) : source.fg;
  const muted = customSurface ? ensureContrast(source.muted, surface, 3) : source.muted;
  const surface2 = customSurface ? mixHex(surface, fg, 0.05) : source.surface2;
  const surface3 = customSurface ? mixHex(surface, fg, lightSurface ? 0.1 : 0.12) : source.surface3;
  const border = customSurface ? rgba(fg, lightSurface ? 0.14 : 0.18) : source.border;
  const hover = customSurface ? rgba(fg, lightSurface ? 0.06 : 0.08) : source.hover;
  const scrim = customSurface ? (lightSurface ? THEME_BASE.light.scrim : THEME_BASE.dark.scrim) : source.scrim;

  const primarySource = accentChanged ? accentColor : source.primary;
  const primary = customSurface
    ? ensureContrast(primarySource, surface, 3)
    : primarySource;
  const accentOut = customSurface ? ensureContrast(accentColor, surface, 3) : accentColor;
  const brand = accentChanged
    ? accentOut
    : customSurface
      ? ensureContrast(source.brand, surface, 3)
      : source.brand;

  // Tints of the accent for controls, menus and navigation. Inputs and tonal
  // buttons sit on a faint accent wash, and their border keeps a stronger
  // accent edge; the ink is checked against that wash so it stays readable.
  const accentTint = mixHex(surface, accentOut, lightSurface ? 0.08 : 0.12);
  const accentTintStrong = mixHex(surface, accentOut, lightSurface ? 0.14 : 0.2);
  const accentBorder = rgba(accentOut, lightSurface ? 0.32 : 0.42);
  // The focus ring and the focused edge, at two strengths: the edge is the
  // accent itself, the ring is a soft halo around it.
  const accentRing = rgba(accentOut, lightSurface ? 0.22 : 0.28);
  const accentInk = ensureContrast(accentOut, accentTint, 4.5);

  return {
    theme,
    background,
    customSurface,
    lightSurface,
    bg,
    surface,
    surface2,
    surface3,
    fg,
    muted,
    border,
    hover,
    scrim,
    primary,
    primaryHover: mixHex(primary, '#000000', 0.08),
    primarySoft:
      accentChanged || customSurface ? rgba(primary, lightSurface ? 0.1 : 0.16) : source.primarySoft,
    onPrimary: bestTextColor(primary, ['#ffffff', DARK_TEXT, '#000000'], 3),
    accent: accentOut,
    accentSoft: rgba(accentOut, lightSurface ? 0.12 : 0.16),
    accentTint,
    accentTintStrong,
    accentBorder,
    accentRing,
    accentInk,
    onAccent: bestTextColor(accentOut, ['#ffffff', DARK_TEXT, '#000000'], 3),
    brand,
    onBrand: bestTextColor(brand, ['#ffffff', DARK_TEXT, '#000000'], 3),
    danger: source.danger,
    success: source.success,
    warning: source.warning,
  };
}

const decl = (name, value) => `  ${name}: ${value} !important;`;

/** The `--yp-*` declarations that follow from the user's choices. */
function ypDeclarations(palette, { accentChanged, background }) {
  const lines = [];
  const customSurface = background !== 'theme';
  if (accentChanged || customSurface) {
    lines.push(
      decl('--yp-primary', palette.primary),
      decl('--yp-primary-soft', palette.primarySoft),
      decl('--yp-on-primary', palette.onPrimary),
      decl('--yp-accent', palette.accent),
      decl('--yp-accent-soft', palette.accentSoft),
      decl('--yp-accent-tint', palette.accentTint),
      decl('--yp-accent-tint-strong', palette.accentTintStrong),
      decl('--yp-accent-border', palette.accentBorder),
      decl('--yp-accent-ring', palette.accentRing),
      decl('--yp-accent-ink', palette.accentInk),
      decl('--yp-brand', palette.brand),
      decl('--yp-on-brand', palette.onBrand),
    );
  }
  if (customSurface) {
    lines.push(
      decl('--yp-bg', palette.bg),
      decl('--yp-surface', palette.surface),
      decl('--yp-surface-2', palette.surface2),
      decl('--yp-surface-3', palette.surface3),
      decl('--yp-fg', palette.fg),
      decl('--yp-muted', palette.muted),
      decl('--yp-border', palette.border),
      decl('--yp-hover', palette.hover),
      decl('--yp-scrim', palette.scrim),
    );
  }
  return lines;
}

/**
 * YouTube reads its design tokens from `--yt-spec-*` (and, on newer builds,
 * `--yt-sys-color-baseline--*`). Repainting the site is part of the look
 * whenever Appearance is on, so these overrides are always emitted.
 */
function siteDeclarations(palette) {
  const layer = (alpha) => rgba(palette.fg, alpha);
  return [
    decl('--yt-spec-base-background', palette.bg),
    decl('--yt-spec-raised-background', palette.surface),
    decl('--yt-spec-menu-background', palette.accentTint),
    decl('--yt-spec-additive-background', palette.accentSoft),
    decl('--yt-spec-general-background-a', palette.bg),
    decl('--yt-spec-general-background-b', palette.surface),
    decl('--yt-spec-general-background-c', palette.surface2),
    decl('--yt-spec-brand-background-solid', palette.surface),
    decl('--yt-spec-brand-background-primary', palette.surface),
    decl('--yt-spec-text-primary', palette.fg),
    decl('--yt-spec-text-primary-inverse', palette.surface),
    decl('--yt-spec-text-secondary', palette.muted),
    decl('--yt-spec-text-disabled', mixHex(palette.muted, palette.surface, 0.45)),
    decl('--yt-spec-call-to-action', palette.primary),
    decl('--yt-spec-call-to-action-inverse', palette.surface),
    decl('--yt-spec-icon-active-other', palette.fg),
    decl('--yt-spec-icon-active-button', palette.fg),
    decl('--yt-spec-icon-inactive', palette.muted),
    decl('--yt-spec-icon-disabled', mixHex(palette.muted, palette.surface, 0.45)),
    decl('--yt-spec-badge-chip-background', palette.accentSoft),
    decl('--yt-spec-10-percent-layer', layer(0.1)),
    decl('--yt-spec-15-percent-layer', layer(0.15)),
    decl('--yt-spec-20-percent-layer', layer(0.2)),
    decl('--yt-spec-25-percent-layer', layer(0.25)),
    decl('--yt-spec-30-percent-layer', layer(0.3)),
    decl('--yt-spec-touch-response', palette.accentSoft),
    decl('--yt-spec-brand-button-background', palette.primary),
    decl('--yt-spec-brand-button-background-hover', palette.primaryHover),
    decl('--yt-spec-static-brand-red', palette.brand),
    decl('--yt-spec-wordmark-text', palette.fg),
    decl('--yt-spec-themed-blue', palette.primary),
    decl('--yt-spec-themed-green', palette.success),
    decl('--yt-spec-error-indicator', palette.danger),
    decl('--yt-sys-color-baseline--background', palette.surface),
    decl('--yt-sys-color-baseline--text-primary', palette.fg),
    decl('--yt-sys-color-baseline--text-secondary', palette.muted),
    decl('--yt-sys-color-baseline--tonal-background', palette.accentSoft),
    decl('--yt-sys-color-baseline--tonal-rim', palette.accentBorder),
    decl('--yt-sys-color-baseline--text-accent', palette.primary),
    decl('--yt-sys-color-baseline--text-brand', palette.brand),
  ];
}

/**
 * Build the one generated stylesheet.
 *
 * @param {ReturnType<typeof derivePalette>} palette
 * @param {object} options
 * @param {boolean} [options.accentChanged]  accent differs from the theme's own
 * @param {'theme'|'tint'|'custom'} [options.background]
 * @param {string} [options.font]            resolved font-family stack ('' = keep)
 * @param {boolean} [options.siteFont]       use the font on YouTube too
 */
export function buildAppearanceCss(palette, options = {}) {
  const {
    accentChanged = false,
    background = 'theme',
    font = '',
    siteFont = false,
  } = options;

  const blocks = [];
  const yp = [];
  if (font) yp.push(decl('--yp-font', font));
  yp.push(...ypDeclarations(palette, { accentChanged, background }));
  if (yp.length) blocks.push(`html {\n${yp.join('\n')}\n}`);

  // Native controls (selects, inputs, scrollbars) follow the derived surface,
  // not the theme YouTube happens to use. Scoped to our own surfaces: the page
  // gets its scheme from the skin rule below.
  if (palette.customSurface) {
    blocks.push(
      `html[data-yp-scheme] :is(.yp-settings, .yp-toast, .yp-confirm) {\n  color-scheme: ${palette.lightSurface ? 'light' : 'dark'} !important;\n}`,
    );
  }

  const body = [
    decl('background-color', palette.bg),
    decl('color', palette.fg),
  ];
  if (siteFont && font) body.push(decl('font-family', font));
  blocks.push(
    `html[data-yp-skin] {\n${[
      decl('background-color', palette.bg),
      decl('color-scheme', palette.lightSurface ? 'light' : 'dark'),
      ...siteDeclarations(palette),
    ].join('\n')}\n}`,
  );
  blocks.push(`html[data-yp-skin] body {\n${body.join('\n')}\n}`);
  // YouTube paints its page canvas on the app shell with a literal colour,
  // not through --yt-spec-*: without this the token changes stay hidden.
  blocks.push(
    `html[data-yp-skin] :is(ytd-app, ytd-app #content, ytd-app #page-manager, ytd-app #columns, ytd-masthead, #masthead-container) {\n  ${decl('background-color', palette.bg)}\n  ${decl('color', palette.fg)}\n}`,
  );
  // Shorts paints its watch-while navigation rail from an internal custom
  // property that holds a literal colour, so the token overrides never reach
  // it and the rail stays white beside the canvas. With our look on, drop the
  // wash entirely: the rail then reads as part of the page, like the guide.
  blocks.push(
    `html[data-yp-skin] :is(ytd-shorts[is-watch-while-mode] .navigation-container, .ytd-shorts[is-watch-while-mode] .navigation-container) {\n  ${decl('background-color', 'transparent')}\n}`,
  );
  // Shorts draws its cinematic ambience (the blurred canvas beside the
  // player) as canvas children of #shorts-cinematic-container, which only
  // exists in the dark layout and holds pictures, not controls. With our look
  // on, the page canvas is the ambience, so the layer is hidden.
  blocks.push(
    `html[data-yp-skin] :is(ytd-shorts #shorts-cinematic-container, .ytd-shorts #shorts-cinematic-container) {\n  ${decl('display', 'none')}\n}`,
  );
  // The guide and the popup layer: accent-washed navigation and dropdowns.
  blocks.push(
    `html[data-yp-skin] :is(#guide-content, ytd-guide-renderer, ytd-mini-guide-renderer, ytd-mini-guide-entry-renderer) {\n  ${decl('background-color', palette.accentTint)}\n  ${decl('color', palette.fg)}\n}`,
  );
  // The visible menu cards, not the positioning layers around them: painting
  // tp-yt-iron-dropdown or ytd-popup-container fills a square behind the
  // rounded card, which reads as lost corners.
  blocks.push(
    `html[data-yp-skin] :is(ytd-multi-page-menu-renderer, ytd-menu-popup-renderer, ytd-account-settings, yt-contextual-sheet-layout, ytd-sheet-layout, tp-yt-paper-dialog, yt-dropdown-menu tp-yt-paper-listbox, tp-yt-paper-listbox.dropdown-content, .ytSearchboxComponentSuggestionsContainer) {\n  ${decl('background-color', palette.accentTint)}\n  ${decl('border-color', palette.accentBorder)}\n  ${decl('color', palette.fg)}\n}`,
  );
  // Form controls: a faint accent wash with an accent edge. Skip the
  // script's own controls (`data-yp-ui`): they already read the --yp-accent-*
  // tokens, and a forced background would nest another field inside ours.
  blocks.push(
    `html[data-yp-skin] :is(input:not([type='checkbox']):not([type='radio']):not([type='range']):not([type='color']):not([type='file']), textarea, select):not([data-yp-ui]) {\n  ${decl('background-color', palette.accentTint)}\n  ${decl('border-color', palette.accentBorder)}\n  ${decl('color', palette.fg)}\n}`,
  );
  // The search box is a pill split in two halves; the input inside stays
  // transparent so the rounded halves, not a square field, carry the tint.
  blocks.push(
    `html[data-yp-skin] :is(.ytSearchboxComponentInputBox, .ytSearchboxComponentSearchButton, ytd-searchbox #container) {\n  ${decl('background-color', palette.accentTint)}\n}`,
  );
  blocks.push(
    `html[data-yp-skin] :is(.ytSearchboxComponentSearchButton, ytd-searchbox #search-icon) {\n  ${decl('border-color', palette.accentBorder)}\n}`,
  );
  // The input half owns the left, top and bottom edges of the pill, and it
  // paints them from the outline tokens, not the button's border: without
  // these it keeps YouTube's neutral edge (a grey line against a dark page)
  // and the pill only turns accent on its right half. `accentRing` is the
  // focus halo; the focused edge is the accent at full strength.
  blocks.push(
    `html[data-yp-skin] .ytSearchboxComponentInputBox {\n  ${decl('border-color', palette.accentBorder)}\n  ${decl('box-shadow', 'none')}\n}`,
  );
  blocks.push(
    `html[data-yp-skin] .ytSearchboxComponentInputBox:focus-within {\n  ${decl('border-color', palette.accent)}\n  ${decl('box-shadow', `0 0 0 3px ${palette.accentRing}`)}\n}`,
  );
  blocks.push(
    `html[data-yp-skin] :is(.ytSearchboxComponentInput, ytd-searchbox input#search, ytd-searchbox #search-input) {\n  ${decl('background-color', 'transparent')}\n  ${decl('border-color', 'transparent')}\n  ${decl('box-shadow', 'none')}\n}`,
  );

  return blocks.join('\n\n');
}
