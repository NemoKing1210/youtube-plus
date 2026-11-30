import { detectTheme } from '../../core/theme.js';
import { el } from '../../utils/dom.js';
import { ensureStyle } from '../../utils/style.js';
import { nightActive, nightLayers } from './night.js';

/**
 * Night mode on the page: two fixed, click-through layers above everything.
 *
 * The overlay is used instead of `filter: brightness()` on `<html>` because a
 * filter makes the root a containing block for fixed descendants — the
 * masthead and the player would scroll away. `mix-blend-mode: multiply` makes
 * the black dim and the amber blue-light cast behave like a display filter
 * while the DOM stays untouched.
 *
 * A scheduled window is re-evaluated every minute and when the tab becomes
 * visible again. Fullscreen renders the fullscreen element in the top layer,
 * above any normal fixed node, so the overlay is moved inside that element
 * while it is fullscreen (unless the element is the `<video>` itself, which
 * cannot host children); otherwise it lives on `<body>`.
 */

export const NIGHT_OVERLAY_ID = 'yp-night-overlay';
export const NIGHT_STYLE_ID = 'yp-night-style';

const BASE_CSS = [
  `#${NIGHT_OVERLAY_ID}{position:fixed;inset:0;z-index:2147483647;pointer-events:none;overflow:hidden}`,
  `#${NIGHT_OVERLAY_ID}[hidden]{display:none!important}`,
  `#${NIGHT_OVERLAY_ID} .yp-night__layer{position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply}`,
  `#${NIGHT_OVERLAY_ID} .yp-night__layer[hidden]{display:none!important}`,
].join('\n');

/** One minute: the schedule's resolution, and cheap enough to stay on. */
const TICK_MS = 60_000;

let overlay = null;
let dimLayer = null;
let blueLayer = null;
let timer = 0;
let fsBound = false;
let visibilityBound = false;
/** @type {object|null} */
let current = null;

function ensureBaseStyle() {
  const node = ensureStyle(NIGHT_STYLE_ID);
  if (node.textContent !== BASE_CSS) node.textContent = BASE_CSS;
}

function buildOverlay() {
  if (overlay) return overlay;
  ensureBaseStyle();
  const node = el('div', 'yp-night');
  node.id = NIGHT_OVERLAY_ID;
  node.setAttribute('aria-hidden', 'true');
  dimLayer = el('span', 'yp-night__layer yp-night__layer--dim');
  blueLayer = el('span', 'yp-night__layer yp-night__layer--blue');
  node.append(dimLayer, blueLayer);
  overlay = node;
  placeOverlay();
  return node;
}

function placeOverlay() {
  if (!overlay) return;
  const fullscreen = document.fullscreenElement;
  const target =
    (fullscreen && fullscreen.tagName !== 'VIDEO' ? fullscreen : null) ||
    document.body ||
    document.documentElement;
  if (target && overlay.parentElement !== target) target.append(overlay);
}

function setLayer(node, layer) {
  if (!node) return;
  if (!layer) {
    node.hidden = true;
    node.style.removeProperty('background-color');
    node.style.removeProperty('opacity');
    return;
  }
  node.hidden = false;
  node.style.backgroundColor = layer.color;
  node.style.opacity = String(layer.opacity);
}

function removeOverlay() {
  overlay?.remove();
  overlay = null;
  dimLayer = null;
  blueLayer = null;
}

function isActive(cfg) {
  const schedule =
    cfg.nightSchedule === 'fixed' || cfg.nightSchedule === 'system' ? cfg.nightSchedule : 'off';
  if (schedule === 'off') return true;
  return nightActive({
    schedule,
    from: cfg.nightFrom,
    to: cfg.nightTo,
    now: new Date(),
    systemDark: detectTheme() === 'dark',
  });
}

function paint() {
  if (!current) return;
  const cfg = current;
  const layers = nightLayers(cfg);
  if (!layers.dim && !layers.blueLight) {
    removeOverlay();
    return;
  }
  if (cfg.enabled === false || !isActive(cfg)) {
    if (overlay) overlay.hidden = true;
    return;
  }
  const node = buildOverlay();
  node.hidden = false;
  setLayer(dimLayer, layers.dim);
  setLayer(blueLayer, layers.blueLight);
}

function stopRuntime() {
  if (timer) {
    clearInterval(timer);
    timer = 0;
  }
  if (fsBound) {
    document.removeEventListener('fullscreenchange', placeOverlay);
    fsBound = false;
  }
  if (visibilityBound) {
    document.removeEventListener('visibilitychange', paint);
    visibilityBound = false;
  }
}

/** Tie the timer and listeners to what the current section needs. */
function syncRuntime(cfg) {
  const any = Number(cfg.dim) > 0 || Number(cfg.blueLight) > 0;
  const scheduled =
    any &&
    cfg.enabled !== false &&
    (cfg.nightSchedule === 'fixed' || cfg.nightSchedule === 'system');

  if (any && !fsBound) {
    document.addEventListener('fullscreenchange', placeOverlay);
    fsBound = true;
  } else if (!any && fsBound) {
    document.removeEventListener('fullscreenchange', placeOverlay);
    fsBound = false;
  }

  if (scheduled && !timer) timer = setInterval(paint, TICK_MS);
  else if (!scheduled && timer) {
    clearInterval(timer);
    timer = 0;
  }

  if (scheduled && !visibilityBound) {
    document.addEventListener('visibilitychange', paint);
    visibilityBound = true;
  } else if (!scheduled && visibilityBound) {
    document.removeEventListener('visibilitychange', paint);
    visibilityBound = false;
  }
}

/**
 * Apply the `appearance` section's night options. Idempotent and cheap: the
 * overlay is reused, and only a changed layer is rewritten.
 * @param {object} [section]
 */
export function applyNight(section = {}) {
  if (typeof document === 'undefined') return;
  if (!section || typeof section !== 'object' || section.enabled === false) {
    clearNight();
    return;
  }
  current = section;
  paint();
  syncRuntime(section);
}

/** Remove the overlay, the generated sheet, the timer and the listeners. */
export function clearNight() {
  if (typeof document === 'undefined') {
    current = null;
    return;
  }
  stopRuntime();
  removeOverlay();
  document.getElementById(NIGHT_STYLE_ID)?.remove();
  current = null;
}
