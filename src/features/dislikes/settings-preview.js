import { getLocale, t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { formatCount, ratingShare, ratingTooltip } from './format.js';

/**
 * A miniature YouTube rating row that shows what the Dislikes settings change:
 * the bar, the tooltip layout, the percentages and the number format.
 *
 * Decorative (`aria-hidden`), built from spans only, and redrawn from the
 * draft after every edit. The hovered control's part is outlined through
 * `ctx.watchSample`.
 */

const SAMPLE = { likes: 1200, dislikes: 240 };
/** YouTube's own compact rendering, used until likes are reformatted. */
const NATIVE_LIKES = '1.2K';

export function createDislikesPreview(ctx) {
  const board = el('div', 'yp-dislikes-demo yp-tab-demo');
  board.setAttribute('aria-hidden', 'true');

  const pill = el('div', 'yp-dislikes-demo__pill');
  const like = el('span', 'yp-dislikes-demo__button is-like');
  const likeCount = el('span', 'yp-dislikes-demo__count');
  like.append(iconNode('thumbUp', 13), likeCount);
  const dislike = el('span', 'yp-dislikes-demo__button is-dislike');
  const dislikeCount = el('span', 'yp-dislikes-demo__count');
  dislike.append(iconNode('thumbDown', 13), dislikeCount);
  pill.append(like, dislike);

  const bar = el('span', 'yp-dislikes-demo__bar');
  const barLikes = el('span', 'yp-dislikes-demo__bar-likes');
  const barDislikes = el('span', 'yp-dislikes-demo__bar-dislikes');
  bar.append(barLikes, barDislikes);

  const tooltip = el('div', 'yp-dislikes-demo__tooltip');
  const tooltipLine = el('span', 'yp-dislikes-demo__tooltip-line');
  tooltip.append(tooltipLine);

  const off = el('span', 'yp-dislikes-demo__off', t('dislikes.previewOff'));

  const rating = el('div', 'yp-dislikes-demo__rating');
  rating.append(pill, bar);
  board.append(rating, tooltip, off);

  function render(settings) {
    const locale = getLocale();
    const cfg = {
      showPercent: settings.showPercent === true,
      format: settings.format || 'compactShort',
      tooltipMode: settings.tooltipMode || 'dashLike',
    };
    const enabled = settings.enabled === true;

    board.classList.toggle('is-off', !enabled);
    likeCount.textContent = settings.reformatLikes === true
      ? formatCount(SAMPLE.likes, cfg.format, locale)
      : NATIVE_LIKES;
    dislikeCount.textContent = formatCount(SAMPLE.dislikes, cfg.format, locale);

    const share = ratingShare(SAMPLE) ?? 0.5;
    barLikes.style.inlineSize = `${share * 100}%`;
    bar.classList.toggle('is-color', settings.colorizeBar === true);
    bar.hidden = settings.showBar !== true;

    const lines = ratingTooltip(SAMPLE, cfg, locale).split('\n');
    tooltipLine.replaceChildren(...lines.map((text) => el('span', '', text)));
    tooltip.hidden = !enabled || settings.showBar !== true;
  }

  const targets = {
    enabled: [rating],
    showBar: [bar, tooltip],
    showPercent: [tooltip],
    colorizeBar: [bar],
    tooltipMode: [tooltip],
    format: [likeCount, dislikeCount, tooltip],
    reformatLikes: [likeCount],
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
