import { THEME_ATTR } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { timeLabel } from '../../core/parse.js';
import { timedOpacityFor } from './settings.js';
import { authorAvatar, commentImage, commentLikes, iconButton, renderCommentText } from './ui.js';

export function createTimedOverlay(player, dismiss, onRelease, page = null) {
  const node = el('aside', 'yp-comment-kit yp-ck-timed');
  node.setAttribute('aria-label', t('commentKit.playerComments'));
  const header = el('div', 'yp-ck-timed-header');
  header.append(el('strong', '', t('commentKit.timedComments')), iconButton('commentKit.dismiss', 'close', dismiss));
  const list = el('ul', 'yp-ck-timed-list');
  node.append(header, list);

  let held = false;
  let tabStop = false;

  /** Move focus off a card that is about to become inert. */
  function returnFocus() {
    if (!node.contains(document.activeElement)) return;
    player.focus({ preventScroll: true });
    if (document.activeElement === player) return;
    // `#movie_player` is not focusable on its own; give it a tab stop for the
    // moment of the focus transfer and take it back when focus leaves.
    player.tabIndex = -1;
    tabStop = true;
    player.focus({ preventScroll: true });
  }

  /**
   * Take the temporary tab stop back once focus has left the player, and —
   * if the player never accepted it — before the next hide tries again.
   */
  function dropTabStop() {
    if (!tabStop) return;
    tabStop = false;
    if (!player.contains(document.activeElement)) player.removeAttribute('tabindex');
  }

  function hold() {
    held = true;
  }

  function release() {
    if (!held) return;
    held = false;
    onRelease?.();
  }

  node.addEventListener('pointerenter', hold);
  node.addEventListener('pointerleave', release);
  node.addEventListener('focusin', hold);
  node.addEventListener('focusout', (event) => {
    if (event.relatedTarget && node.contains(event.relatedTarget)) return;
    release();
  });

  function hide() {
    held = false;
    returnFocus();
    node.inert = true;
    node.removeAttribute('data-yp-visible');
  }

  // The cards live inside the player, so a click would otherwise reach
  // YouTube's play/pause handler: clicking a card's text or timestamp would
  // toggle playback. Keep the card's own clicks to the card.
  node.addEventListener('click', (event) => event.stopPropagation());
  node.addEventListener('focusout', () => queueMicrotask(dropTabStop));
  window.addEventListener('focusin', dropTabStop);

  return {
    show(entries, settings, maxLikes = 0) {
      node.style.setProperty('--yp-ck-timed-rest-opacity', String(timedOpacityFor(settings)));
      if (settings.theme === 'auto') node.removeAttribute(THEME_ATTR);
      else node.setAttribute(THEME_ATTR, settings.theme);
      node.dataset.ypPosition = settings.timedPosition;
      node.toggleAttribute('data-yp-animate', settings.timedAnimation);
      if (entries) {
        const rows = entries.map(({ comment, seconds }) => {
          const row = el('li', 'yp-ck-timed-card');
          const body = el('div', 'yp-ck-comment-body');
          const meta = el('div', 'yp-ck-meta');
          const timestamp = el('time', 'yp-ck-timed-time', timeLabel(seconds));
          timestamp.dateTime = `PT${seconds}S`;
          meta.append(timestamp);
          if (comment.author) meta.append(el('strong', '', comment.author));
          body.append(meta);
          if (comment.text) {
            const text = el('p', 'yp-ck-text');
            renderCommentText(text, comment, { page, watch: Boolean(page), duration: Infinity });
            body.append(text);
          }
          const image = commentImage(comment, 'yp-ck-image-compact');
          if (image) body.append(image);
          const likes = commentLikes(comment, { accent: settings.likeAccent === true, maxLikes });
          if (likes) body.append(likes);
          row.append(authorAvatar(comment), body);
          return row;
        });
        list.replaceChildren(...rows);
      }
      node.inert = false;
      node.setAttribute('data-yp-visible', '');
      if (!node.isConnected) player.append(node);
    },
    hide,
    isHeld: () => held,
    remove() {
      hide();
      dropTabStop();
      window.removeEventListener('focusin', dropTabStop);
      node.remove();
    },
  };
}
