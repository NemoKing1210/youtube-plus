import { THEME_ATTR } from './constants.js';

/**
 * YouTube sets `dark` on <html> in dark mode and removes it in light mode.
 * Mirror that into data-yp-theme for our UI. Background luminance is a
 * fallback in case the attribute is renamed; a transparent root falls back
 * to <body>, and a fully transparent page is treated as light.
 *
 * Appearance may force a theme for the script's own UI: `setForcedTheme()`
 * makes data-yp-theme — the single source of truth for every `--yp-*` token —
 * ignore YouTube's flips until it is reset to `null`.
 */

function backgroundColor(element) {
  if (!element) return null;
  const background = getComputedStyle(element).backgroundColor;
  const match = background.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?/i);
  if (!match) return null;
  const alpha = match[4] === undefined ? 1 : Number(match[4]);
  if (alpha === 0) return null;
  return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
}

function luminance({ r, g, b }) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

/** @returns {'light'|'dark'} */
export function detectTheme() {
  const root = document.documentElement;
  if (root.hasAttribute('dark')) return 'dark';

  const color = backgroundColor(root) || backgroundColor(document.body);
  if (!color) return 'light';
  return luminance(color) < 0.4 ? 'dark' : 'light';
}

let forcedTheme = null;
let lastTheme = null;
/** @type {Set<(theme: 'light'|'dark') => void>} */
const themeListeners = new Set();

/** @param {unknown} theme @returns {'light'|'dark'|null} */
function normalizeTheme(theme) {
  return theme === 'light' || theme === 'dark' ? theme : null;
}

/** Write the effective theme and notify listeners only when it changed. */
function commit(theme) {
  const next = forcedTheme || normalizeTheme(theme) || 'light';
  const root = document.documentElement;
  if (root && root.getAttribute(THEME_ATTR) !== next) {
    root.setAttribute(THEME_ATTR, next);
  }
  const changed = next !== lastTheme;
  lastTheme = next;
  if (changed) {
    // Copy first: a listener may unsubscribe while being notified.
    for (const listener of [...themeListeners]) listener(next);
  }
  return next;
}

/** @param {'light'|'dark'} [theme] */
export function applyTheme(theme = detectTheme()) {
  return commit(theme);
}

/**
 * Force the theme used by the script's UI (`null` follows YouTube again).
 * @param {'light'|'dark'|null} theme
 * @returns {'light'|'dark'}
 */
export function setForcedTheme(theme) {
  forcedTheme = normalizeTheme(theme);
  return commit(detectTheme());
}

/** @returns {'light'|'dark'|null} */
export function getForcedTheme() {
  return forcedTheme;
}

/** Watch theme flips on <html>. Returns a disconnect function. */
export function observeTheme(onChange) {
  const initial = applyTheme();
  const listener = typeof onChange === 'function' ? onChange : null;
  if (listener) themeListeners.add(listener);
  listener?.(initial);

  const run = () => {
    // While a theme is forced, YouTube's flips cannot change the effective
    // theme; commit() still re-reads detection and stays a no-op.
    applyTheme();
  };

  const observer = new MutationObserver(run);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['dark', 'class', 'style'],
  });

  return () => {
    observer.disconnect();
    if (listener) themeListeners.delete(listener);
  };
}
