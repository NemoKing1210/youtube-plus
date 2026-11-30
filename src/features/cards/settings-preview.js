import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { WATCHED_BLUR, WATCHED_STRENGTH, WATCHED_STYLES } from './settings.js';

/**
 * A decorative miniature of one video card. It follows the `cards` draft, so
 * the avatar, title, metadata, hover preview and watched mark change before
 * anything is saved. Hovering a control outlines the part it affects through
 * the renderer's `ctx.watchSample`.
 */

function clampStrength(value) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return WATCHED_STRENGTH.default;
  return Math.min(WATCHED_STRENGTH.max, Math.max(WATCHED_STRENGTH.min, number));
}

function clampBlur(value) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return WATCHED_BLUR.default;
  return Math.min(WATCHED_BLUR.max, Math.max(WATCHED_BLUR.min, number));
}

export function createCardPreview(ctx) {
  const board = el('div', 'yp-card-demo');
  board.setAttribute('aria-hidden', 'true');

  const card = el('article', 'yp-card-demo__card');

  const thumb = el('div', 'yp-card-demo__thumb');
  // The picture lives in its own layer, so the blur style applies to it while
  // the duration chip and resume bar stay crisp, exactly like cards/css.js.
  const picture = el('span', 'yp-card-demo__picture');
  const preview = el('span', 'yp-card-demo__preview');
  const previewLabel = el('span', '', t('cards.previewHover'));
  preview.append(iconNode('play', 10), previewLabel);
  const mark = el('span', 'yp-card-demo__mark');
  mark.append(iconNode('check', 12));
  const progress = el('span', 'yp-card-demo__progress');
  progress.append(el('span'));
  const dots = el('span', 'yp-card-demo__dots');
  dots.append(el('span'), el('span'), el('span'));
  const overlay = el('span', 'yp-card-demo__overlay');
  for (const icon of ['clock', 'plus']) {
    const chip = el('span', 'yp-card-demo__chip');
    const glyph = iconNode(icon, 9);
    if (glyph) chip.append(glyph);
    overlay.append(chip);
  }
  thumb.append(
    picture,
    preview,
    mark,
    dots,
    overlay,
    el('span', 'yp-card-demo__duration', '12:48'),
    progress,
  );

  const body = el('div', 'yp-card-demo__body');
  const avatar = el('span', 'yp-card-demo__avatar');
  const info = el('div', 'yp-card-demo__info');
  const title = el('p', 'yp-card-demo__title', t('cards.previewTitle'));
  const channel = el('p', 'yp-card-demo__channel', t('cards.previewChannel'));
  const meta = el('p', 'yp-card-demo__meta', t('cards.previewMeta'));
  info.append(title, channel, meta);
  body.append(avatar, info);
  card.append(thumb, body);

  const off = el('span', 'yp-card-demo__off', t('cards.previewOff'));
  board.append(card, off, el('p', 'yp-card-demo__legend', t('cards.previewLegend')));

  // The collapsed state replaces the miniature with the same strip the page
  // shows, so its label stays visible while the other states are hidden.
  const strip = el('div', 'yp-card-demo__strip');
  strip.append(
    el('span', 'yp-card-demo__strip-mark'),
    el('span', 'yp-card-demo__strip-label', t('cards.watched.collapsedLabel')),
  );
  card.append(strip);

  const hidden = el('div', 'yp-card-demo__hidden');
  hidden.append(iconNode('eyeOff', 14), el('span', '', t('cards.previewHidden')));
  board.append(hidden);

  const parts = new Map();
  const register = (id, ...nodes) => {
    parts.set(id, [...(parts.get(id) || []), ...nodes]);
  };
  register('enabled', board);
  register('hideAvatar', avatar);
  register('fullTitles', title);
  register('hideMetadata', meta);
  register('hoverPreview', preview);
  register('animatedThumbnails', thumb);
  register('hideThumbnailDots', dots);
  register('hideThumbnailOverlay', overlay);
  register('squareThumbnails', thumb);
  register('blurThumbnails', picture);
  // The page builds both pseudo-elements from the card root; the miniature
  // mirrors them when our own `is-sample` outline is on, so the sample class
  // is what un-hides the strip rather than a second class on the same node.
  register('watched.style', strip, hidden);
  register('watched.strength', thumb);
  register('watched.blur', picture);
  register('trackWatched', mark);
  register('lastWatched', progress);

  function render(section) {
    const enabled = section.enabled === true;
    const previewMode = section.hoverPreview || 'off';
    board.classList.toggle('is-off', !enabled);
    card.classList.toggle('is-no-avatar', section.hideAvatar === true);
    card.classList.toggle('is-full-title', section.fullTitles === true);
    card.classList.toggle('is-no-meta', section.hideMetadata === true);
    card.classList.toggle('is-no-preview', previewMode === 'hide');
    card.classList.toggle('is-no-dots', section.hideThumbnailDots === true);
    card.classList.toggle('is-no-overlay', section.hideThumbnailOverlay === true);
    card.classList.toggle('is-square', section.squareThumbnails === true);
    previewLabel.textContent =
      previewMode === 'mute' ? t('cards.previewMuted') : t('cards.previewHover');

    const thumbBlur = Math.max(0, Math.min(20, Math.round(Number(section.blurThumbnails) || 0)));
    card.style.setProperty('--yp-demo-thumb-blur', `${thumbBlur}px`);

    const style = section.watched?.style || 'off';
    for (const value of WATCHED_STYLES) {
      if (value === 'off') continue;
      board.classList.toggle(`is-watched-${value}`, style === value);
    }
    // The board mirrors the page's `display:none` for a hidden card; the board
    // itself stays visible, because it also hosts the placeholder.
    board.classList.toggle('is-watched-hide', style === 'hide');

    const strength = clampStrength(section.watched?.strength);
    card.style.setProperty('--yp-demo-dim', `${strength}%`);
    card.style.setProperty('--yp-demo-fade', `${Math.max(10, 100 - strength)}%`);
    card.style.setProperty('--yp-demo-blur', `${clampBlur(section.watched?.blur)}px`);
  }

  function sample(id) {
    for (const nodes of parts.values()) {
      for (const node of nodes) node.classList.remove('is-sample');
    }
    if (!id) return;
    for (const node of parts.get(id) || []) node.classList.add('is-sample');
  }

  ctx.watchDraft((draft) => render(draft.cards ?? {}));
  ctx.watchSample(sample);

  return { node: board, render, sample };
}
