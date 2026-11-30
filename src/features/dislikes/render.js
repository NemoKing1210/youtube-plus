import { getLocale, t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { createRatingBar } from './bar.js';
import { formatCount } from './format.js';
import { appendShortsButton, applyShortsLook, findShortsButtonTemplate, findShortsLook } from './shorts-appearance.js';
import { createLikeTextOverride } from './watch.js';

export function createDislikesRenderer() {
  const updateBar = createRatingBar();
  const likeOverride = createLikeTextOverride();
  let count = null;

  function updateCount(placement, votes, cfg, locale) {
    const template = placement?.readOnly && votes
      ? findShortsButtonTemplate(placement.host, placement.after)
      : null;
    if (!placement || !votes || count?.node.parentElement !== placement.host ||
        count.readOnly !== placement.readOnly || count.shorts !== placement.shorts || count.template !== template) {
      count?.node.remove();
      count = null;
    }
    if (!placement || !votes) return;

    if (!count) {
      const { readOnly, shorts } = placement;
      const node = el(readOnly ? 'div' : 'span', shorts ? 'yp-shorts-dislike' : 'yp-dislike-count');
      const text = readOnly ? el('span') : node;
      if (readOnly) {
        const icon = iconNode('thumbDownOutline', 24);
        icon.classList.add('yp-shorts-dislike__glyph');
        node.setAttribute('role', 'img');
        if (template) {
          node.classList.add('yp-shorts-dislike--native-style');
          appendShortsButton(node, icon, text, template);
        } else {
          const frame = el('span', 'yp-shorts-dislike__icon');
          frame.append(icon);
          node.classList.add('yp-shorts-dislike--standalone');
          node.append(frame, text);
        }
      }
      count = { node, text, readOnly, shorts, template };
    }

    const { host, prepend, after } = placement;
    if (after) {
      if (after.nextElementSibling !== count.node) after.after(count.node);
    } else if (prepend) {
      if (host.firstElementChild !== count.node) host.prepend(count.node);
    } else if (count.node.parentElement !== host) {
      host.append(count.node);
    }

    // The template carries the native look; without one (and for a native
    // dislike control) take the colours from the action column itself so the
    // estimate stays readable over the video in the overlay layout.
    if (placement.shorts && (!placement.readOnly || !template)) {
      applyShortsLook(count.node, findShortsLook(placement, count.node));
    }

    const formatted = formatCount(votes.dislikes, cfg.format, locale);
    const title = t('dislikes.estimate', { count: formatted });
    if (count.text.textContent !== formatted) count.text.textContent = formatted;
    if (count.node.title !== title) {
      count.node.title = title;
      count.node.setAttribute('aria-label', title);
    }
  }

  return function render(target, votes, cfg) {
    const locale = getLocale();
    updateCount(target?.placement, votes, cfg, locale);
    updateBar(target?.barAnchor, votes, cfg, locale);
    if (cfg?.reformatLikes && target?.likeText && votes) {
      likeOverride.set(target.likeText, formatCount(votes.likes, cfg.format, locale));
    } else {
      likeOverride.restore();
    }
  };
}
