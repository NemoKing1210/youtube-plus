import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { WATCHED_STRENGTH, WATCHED_STYLES } from './settings.js';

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

export function createCardPreview(ctx) {
  const board = el('div', 'yp-card-demo');
  board.setAttribute('aria-hidden', 'true');

  const card = el('article', 'yp-card-demo__card');

  const thumb = el('div', 'yp-card-demo__thumb');
  const preview = el('span', 'yp-card-demo__preview');
  preview.append(iconNode('play', 10), el('span', '', t('cards.previewHover')));
  const mark = el('span', 'yp-card-demo__mark');
  mark.append(iconNode('check', 12));
  const progress = el('span', 'yp-card-demo__progress');
  progress.append(el('span'));
  thumb.append(
    preview,
    mark,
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

  const parts = new Map();
  const register = (id, ...nodes) => {
    parts.set(id, [...(parts.get(id) || []), ...nodes]);
  };
  register('enabled', board);
  register('hideAvatar', avatar);
  register('fullTitles', title);
  register('hideMetadata', meta);
  register('hoverPreview', preview);
  register('watched.style', card);
  register('watched.strength', thumb);

  function render(section) {
    const enabled = section.enabled === true;
    board.classList.toggle('is-off', !enabled);
    card.classList.toggle('is-no-avatar', section.hideAvatar === true);
    card.classList.toggle('is-full-title', section.fullTitles === true);
    card.classList.toggle('is-no-meta', section.hideMetadata === true);
    card.classList.toggle('is-no-preview', section.hoverPreview === true);

    const style = section.watched?.style || 'off';
    for (const value of WATCHED_STYLES) {
      if (value === 'off') continue;
      card.classList.toggle(`is-watched-${value}`, style === value);
    }

    const strength = clampStrength(section.watched?.strength);
    card.style.setProperty('--yp-demo-dim', `${strength}%`);
    card.style.setProperty('--yp-demo-fade', `${Math.max(10, 100 - strength)}%`);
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
