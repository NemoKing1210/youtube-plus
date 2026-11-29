/**
 * Appearance options: the values the settings schema, the palette builder and
 * the settings tab share. Pure data — `scripts/check-i18n.mjs` imports it to
 * register the generated label keys.
 */

/** Theme choices for the script's UI; `auto` follows YouTube. */
export const THEMES = ['auto', 'light', 'dark'];

/** How the surface colour is chosen. */
export const BACKGROUND_MODES = ['theme', 'tint', 'custom'];

/** Font choices; `default` keeps the current YouTube-matching stack. */
export const FONT_MODES = ['default', 'system', 'serif', 'mono', 'custom'];

export const DEFAULT_ACCENT = '#ff0033';

/** Curated accent swatches shown above the colour picker. */
export const ACCENT_PRESETS = [
  { id: 'red', color: '#ff0033' },
  { id: 'orange', color: '#ff7a00' },
  { id: 'yellow', color: '#ffd400' },
  { id: 'green', color: '#2ba640' },
  { id: 'teal', color: '#00b8d4' },
  { id: 'blue', color: '#3ea6ff' },
  { id: 'violet', color: '#8b5cf6' },
  { id: 'pink', color: '#f91880' },
  { id: 'slate', color: '#607d8b' },
];

/** Locally available font stacks; no font is downloaded. */
export const FONT_STACKS = {
  default: "'Roboto', 'Arial', sans-serif",
  system:
    "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
  serif: "Georgia, 'Times New Roman', Times, serif",
  mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

/** Attributes, ids and the generated stylesheet used by the feature. */
export const STYLE_ID = 'yp-appearance-style';
export const SKIN_ATTR = 'data-yp-skin';
export const GLASS_ATTR = 'data-yp-glass';
export const REDUCE_MOTION_ATTR = 'data-yp-reduce-motion';
export const FONT_ATTR = 'data-yp-font';
/** Set when a derived surface decides the native colour scheme of our UI. */
export const SCHEME_ATTR = 'data-yp-scheme';

/** A font value is a list of plain family names; declarations cannot be injected. */
const FONT_VALUE_RE = /^[a-zA-Z0-9\s,'"_-]+$/;

/** @param {string} value */
export function isValidFont(value) {
  const text = String(value ?? '').trim();
  return text.length > 0 && text.length <= 120 && FONT_VALUE_RE.test(text);
}

/** Resolve the chosen font to a CSS font-family stack. */
export function resolveFont(font, custom = '') {
  if (font === 'custom') return isValidFont(custom) ? custom.trim() : FONT_STACKS.default;
  return FONT_STACKS[font] || FONT_STACKS.default;
}
