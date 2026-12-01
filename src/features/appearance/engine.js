/**
 * Applies Appearance to the page.
 *
 * Everything lives in one generated `<style>` plus four attributes on
 * `<html>`, so applying is idempotent and cleaning up (disable / Cancel) is a
 * single path. The palette is derived from the theme's own `--yp-*` values,
 * which are read from the document so a palette change in `tokens.css` keeps
 * working; the generated sheet disables itself for that read so it never
 * reads back its own overrides.
 */

import { setForcedTheme } from '../../core/theme.js';
import { normalizeHex } from '../../utils/color.js';
import { ensureStyle } from '../../utils/style.js';
import {
  BACKGROUND_MODES,
  DEFAULT_ACCENT,
  FONT_ATTR,
  FONT_MODES,
  GLASS_ATTR,
  REDUCE_MOTION_ATTR,
  SCHEME_ATTR,
  SKIN_ATTR,
  STYLE_ID,
  THEMES,
  resolveFont,
} from './config.js';
import { basePalette, buildAppearanceCss, derivePalette } from './palette.js';

/** Palette roles and the CSS variable each is read from. */
const LIVE_VARS = {
  bg: '--yp-bg',
  primary: '--yp-primary',
  primarySoft: '--yp-primary-soft',
  onPrimary: '--yp-on-primary',
  accent: '--yp-accent',
  accentSoft: '--yp-accent-soft',
  brand: '--yp-brand',
  onBrand: '--yp-on-brand',
  fg: '--yp-fg',
  muted: '--yp-muted',
  surface: '--yp-surface',
  surface2: '--yp-surface-2',
  surface3: '--yp-surface-3',
  border: '--yp-border',
  hover: '--yp-hover',
  scrim: '--yp-scrim',
  danger: '--yp-danger',
  success: '--yp-success',
  warning: '--yp-warning',
};

function styleNode() {
  return document.getElementById(STYLE_ID);
}

/**
 * The theme's own palette, read from the document. The generated sheet is
 * disabled for the read: otherwise every value would come back as the
 * override we wrote last time (a tinted surface would keep tinting itself).
 */
function readBase(theme) {
  const root = document.documentElement;
  if (!root || typeof getComputedStyle !== 'function') return basePalette(theme);
  const node = styleNode();
  const wasDisabled = node?.disabled === true;
  if (node) node.disabled = true;
  try {
    const style = getComputedStyle(root);
    const live = {};
    for (const [role, property] of Object.entries(LIVE_VARS)) {
      const value = style.getPropertyValue(property).trim();
      if (value) live[role] = value;
    }
    return basePalette(theme, live);
  } catch {
    return basePalette(theme);
  } finally {
    if (node) node.disabled = wasDisabled;
  }
}

function setFlag(root, name, on) {
  if (!root) return;
  if (on) root.setAttribute(name, 'on');
  else root.removeAttribute(name);
}

/** Remove every trace of Appearance (feature off, or nothing to style). */
export function clearAppearance() {
  if (typeof document === 'undefined') return;
  styleNode()?.remove();
  const root = document.documentElement;
  setFlag(root, SKIN_ATTR, false);
  setFlag(root, GLASS_ATTR, false);
  setFlag(root, REDUCE_MOTION_ATTR, false);
  setFlag(root, FONT_ATTR, false);
  setFlag(root, SCHEME_ATTR, false);
  setForcedTheme(null);
}

/**
 * Guard against re-entry: `setForcedTheme` emits `theme` synchronously, and
 * the theme listener re-applies the appearance. Without the guard that nested
 * call runs the whole apply again — reading the palette and rewriting the
 * sheet — and can overwrite the settings that triggered it.
 */
let applying = false;

/**
 * @param {object} section  the `appearance` settings section
 * @returns {boolean} whether anything is applied
 */
export function applyAppearance(section = {}) {
  if (typeof document === 'undefined') return false;
  if (applying) return true;
  applying = true;
  try {
    return applyAppearanceNow(section);
  } finally {
    applying = false;
  }
}

function applyAppearanceNow(section) {
  if (section?.enabled === false) {
    clearAppearance();
    return false;
  }

  const themeChoice = THEMES.includes(section?.theme) ? section.theme : 'auto';
  const theme = setForcedTheme(themeChoice === 'auto' ? null : themeChoice);
  const base = readBase(theme);
  const accent = normalizeHex(section?.accent, base.accent || DEFAULT_ACCENT);
  const accentChanged = accent !== normalizeHex(base.accent, DEFAULT_ACCENT);
  const background = BACKGROUND_MODES.includes(section?.background)
    ? section.background
    : 'theme';
  const backgroundCustom = normalizeHex(section?.backgroundCustom, base.surface);
  const fontMode = FONT_MODES.includes(section?.font) ? section.font : 'default';
  const font = fontMode === 'default' ? '' : resolveFont(fontMode, section?.fontCustom);
  const siteFont = section?.siteFont === true;
  const glass = section?.glass === true;
  const reduceMotion = section?.reduceMotion === true;

  const palette = derivePalette({
    theme,
    base,
    accent,
    accentChanged,
    background,
    backgroundCustom,
  });
  const css = buildAppearanceCss(palette, {
    accentChanged,
    background,
    font,
    siteFont,
  });

  const root = document.documentElement;
  // The skin is part of the look: turning Appearance on repaints YouTube
  // with the same palette, and there is no separate switch for it.
  setFlag(root, SKIN_ATTR, true);
  setFlag(root, GLASS_ATTR, glass);
  setFlag(root, REDUCE_MOTION_ATTR, reduceMotion);
  setFlag(root, FONT_ATTR, Boolean(font));
  setFlag(root, SCHEME_ATTR, palette.customSurface);

  if (!css) {
    styleNode()?.remove();
  } else {
    const node = ensureStyle(STYLE_ID);
    if (node.textContent !== css) node.textContent = css;
  }
  return true;
}
