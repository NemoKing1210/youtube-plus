import { THEME_ATTR } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { timeLabel } from '../../core/parse.js';
import { commentImage, commentLikes } from './ui.js';

const PREVIEW_ID = 'yp-ck-marker-preview';
const MAX_COMMENTS = 5;

export function createMarkerPreview() {
  let popup;
  let anchor;
  let hideTimer;

  function dismiss(event) {
    if (event.key === 'Escape') hide();
  }

  function hide() {
    clearTimeout(hideTimer);
    if (!popup) return;
    anchor.removeAttribute('aria-describedby');
    popup.remove();
    popup = null;
    anchor = null;
    window.removeEventListener('keydown', dismiss, true);
  }

  function scheduleHide() {
    if (!popup) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!anchor?.matches(':hover, :focus-visible') && !popup?.matches(':hover')) hide();
    }, 180);
  }

  function position() {
    if (!popup) return;
    const host = popup.parentElement;
    if (!host || !anchor.isConnected) return hide();
    const bounds = host.getBoundingClientRect();
    const marker = anchor.getBoundingClientRect();
    const center = (marker.left + marker.right) / 2 - bounds.left;
    const width = popup.getBoundingClientRect().width;
    const left = Math.max(8, Math.min(center - width / 2, bounds.width - width - 8));
    popup.style.left = `${left}px`;
    popup.style.bottom = `${Math.max(0, bounds.bottom - marker.top)}px`;
    popup.style.maxHeight = `${Math.max(0, Math.min(240, marker.top - bounds.top - 8))}px`;
  }

  function show(player, marker, entries, theme, likes = {}) {
    if (!marker.isConnected) return;
    if (popup && popup.parentElement !== player) hide();
    clearTimeout(hideTimer);
    if (anchor === marker) return;
    if (!popup) {
      popup = el('div', 'yp-comment-kit yp-ck-marker-preview');
      popup.id = PREVIEW_ID;
      popup.setAttribute('role', 'tooltip');
      popup.addEventListener('pointerenter', () => clearTimeout(hideTimer));
      popup.addEventListener('pointerleave', scheduleHide);
      player.append(popup);
      window.addEventListener('keydown', dismiss, true);
    }
    anchor?.removeAttribute('aria-describedby');
    anchor = marker;
    anchor.setAttribute('aria-describedby', PREVIEW_ID);
    if (theme !== 'auto') popup.setAttribute(THEME_ATTR, theme);
    else popup.removeAttribute(THEME_ATTR);
    const list = el('ul', 'yp-ck-preview-list');
    for (const { comment, seconds } of entries.slice(0, MAX_COMMENTS)) {
      const row = el('li');
      const meta = el('div', 'yp-ck-meta');
      meta.append(el('span', 'yp-ck-preview-time', timeLabel(seconds)), el('strong', '', comment.author));
      const counts = commentLikes(comment, likes);
      if (counts) meta.append(counts);
      row.append(meta);
      if (comment.text) row.append(el('p', 'yp-ck-text', comment.text));
      const image = commentImage(comment, 'yp-ck-image-compact');
      if (image) row.append(image);
      list.append(row);
    }
    popup.replaceChildren(list);
    if (entries.length > MAX_COMMENTS) {
      popup.append(el('div', 'yp-ck-preview-count', t('commentKit.count', { count: entries.length })));
    }
    position();
  }

  return { show, hide, scheduleHide, position };
}
