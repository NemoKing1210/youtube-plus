/**
 * A miniature YouTube page for the Appearance settings: a masthead, a small
 * settings card and a video tile drawn with the drafted theme, accent,
 * surface and font. Everything is decorative (`aria-hidden`) and redrawn from
 * the draft; hovering a control highlights the part it changes.
 */

import { THEME_ATTR } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { normalizeHex } from '../../utils/color.js';
import { el } from '../../utils/dom.js';
import {
  BACKGROUND_MODES,
  DEFAULT_ACCENT,
  FONT_STACKS,
  resolveFont,
} from './config.js';
import { basePalette, derivePalette } from './palette.js';
import { nightActive, nightLayers } from './night.js';

const THEME_VARS = [
  ['surface', '--yd-surface'],
  ['surface2', '--yd-surface2'],
  ['surface3', '--yd-surface3'],
  ['fg', '--yd-fg'],
  ['muted', '--yd-muted'],
  ['border', '--yd-border'],
  ['hover', '--yd-hover'],
  ['primary', '--yd-primary'],
  ['onPrimary', '--yd-on-primary'],
  ['primarySoft', '--yd-primary-soft'],
  ['accent', '--yd-accent'],
  ['onAccent', '--yd-on-accent'],
  ['accentTint', '--yd-accent-tint'],
  ['accentTintStrong', '--yd-accent-tint-strong'],
  ['accentBorder', '--yd-accent-border'],
  ['accentInk', '--yd-accent-ink'],
];

export function createAppearancePreview(ctx) {
  const board = el('div', 'yp-appearance-demo yp-tab-demo');
  board.setAttribute('aria-hidden', 'true');

  const frame = el('div', 'yp-appearance-demo__frame');
  const bar = el('div', 'yp-appearance-demo__bar');
  const brand = el('span', 'yp-appearance-demo__brand');
  const logo = el('span', 'yp-appearance-demo__logo');
  brand.append(logo, el('span', '', 'YouTube'));
  const barActions = el('span', 'yp-appearance-demo__bar-actions');
  const chip = el('span', 'yp-appearance-demo__chip', 'Plus');
  const avatar = el('span', 'yp-appearance-demo__avatar');
  barActions.append(chip, avatar);
  bar.append(brand, barActions);

  const body = el('div', 'yp-appearance-demo__body');

  const card = el('div', 'yp-appearance-demo__card');
  const cardTitle = el('span', 'yp-appearance-demo__card-title');
  const line = el('span', 'yp-appearance-demo__line');
  const lineShort = el('span', 'yp-appearance-demo__line is-short');
  const row = el('div', 'yp-appearance-demo__row');
  row.append(
    el('span', 'yp-appearance-demo__row-label', t('appearance.accent')),
    (() => {
      const toggle = el('span', 'yp-appearance-demo__switch');
      toggle.append(el('span'));
      return toggle;
    })(),
  );
  const button = el('span', 'yp-appearance-demo__button');
  card.append(cardTitle, line, lineShort, row, button);

  const video = el('div', 'yp-appearance-demo__video');
  const thumb = el('span', 'yp-appearance-demo__thumb');
  const play = el('span', 'yp-appearance-demo__play');
  const progress = el('span', 'yp-appearance-demo__progress');
  const progressFill = el('span');
  progress.append(progressFill);
  thumb.append(play, progress);
  const videoTitle = el('span', 'yp-appearance-demo__video-title');
  const videoMeta = el('span', 'yp-appearance-demo__video-meta');
  video.append(thumb, videoTitle, videoMeta);

  body.append(card, video);
  frame.append(bar, body);
  // The night overlay sits above the miniature and below nothing: it is the
  // same two-layer multiply stack the page gets, scaled down.
  const night = el('span', 'yp-appearance-demo__night');
  const nightDim = el('span', 'yp-appearance-demo__night-layer is-dim');
  const nightBlue = el('span', 'yp-appearance-demo__night-layer is-blue');
  night.append(nightDim, nightBlue);
  frame.append(night);
  const off = el('span', 'yp-appearance-demo__off');
  frame.append(off);
  board.append(frame);

  /* State ------------------------------------------------------------- */

  function currentTheme(cfg) {
    if (cfg.theme === 'light' || cfg.theme === 'dark') return cfg.theme;
    return document.documentElement?.getAttribute(THEME_ATTR) === 'light' ? 'light' : 'dark';
  }

  function applyLayer(node, layer) {
    node.hidden = !layer;
    node.style.backgroundColor = layer ? layer.color : '';
    node.style.opacity = layer ? String(layer.opacity) : '';
  }

  function render(cfg) {
    const theme = currentTheme(cfg);
    const base = basePalette(theme);
    const accent = normalizeHex(cfg.accent, DEFAULT_ACCENT);
    const accentChanged = accent !== normalizeHex(base.accent, DEFAULT_ACCENT);
    const background = BACKGROUND_MODES.includes(cfg.background) ? cfg.background : 'theme';
    const palette = derivePalette({
      theme,
      base,
      accent,
      accentChanged,
      background,
      backgroundCustom: cfg.backgroundCustom,
    });

    board.dataset.theme = theme;
    for (const [role, property] of THEME_VARS) {
      board.style.setProperty(property, palette[role]);
    }

    const font =
      cfg.font && cfg.font !== 'default'
        ? resolveFont(cfg.font, cfg.fontCustom)
        : FONT_STACKS.default;
    board.style.setProperty('--yd-font', font);

    const enabled = cfg.enabled !== false;
    board.classList.toggle('is-off', !enabled);
    board.classList.toggle('is-glass', cfg.glass === true);
    board.classList.toggle('is-still', cfg.reduceMotion === true);
    board.classList.toggle('is-skin', cfg.siteSkin === true);
    off.hidden = enabled;

    // Night mode: the same rule the page uses — no schedule means always,
    // system means dark, fixed follows the two times.
    const schedule = cfg.nightSchedule === 'system' || cfg.nightSchedule === 'fixed'
      ? cfg.nightSchedule
      : 'off';
    const active =
      enabled &&
      (schedule === 'off' ||
        nightActive({
          schedule,
          from: cfg.nightFrom,
          to: cfg.nightTo,
          now: new Date(),
          systemDark: theme === 'dark',
        }));
    const layers = nightLayers(cfg);
    const nightOn = active && Boolean(layers.dim || layers.blueLight);
    board.classList.toggle('is-night', nightOn);
    applyLayer(nightDim, layers.dim);
    applyLayer(nightBlue, layers.blueLight);

    cardTitle.textContent = t('appearance.previewTitle');
    button.textContent = t('appearance.previewButton');
    off.textContent = t('appearance.previewOff');
  }

  /* Hover samples ----------------------------------------------------- */

  const targets = {
    enabled: [frame, off],
    theme: [frame],
    siteSkin: [frame],
    accent: [button, chip, progressFill, logo],
    background: [frame],
    backgroundCustom: [frame],
    font: [card, video],
    fontCustom: [card, video],
    siteFont: [frame],
    glass: [card],
    reduceMotion: [progress],
    dim: [nightDim, night],
    blueLight: [nightBlue, night],
    nightSchedule: [night],
    nightFrom: [night],
    nightTo: [night],
  };

  function sample(id) {
    for (const nodes of Object.values(targets)) {
      for (const node of nodes) node.classList.remove('is-sample');
    }
    if (!id) return;
    for (const node of targets[id] || []) node.classList.add('is-sample');
  }

  ctx.watchDraft((draft) => render(draft[ctx.featureId] ?? {}));
  ctx.watchSample(sample);

  return { node: board, render, sample };
}
