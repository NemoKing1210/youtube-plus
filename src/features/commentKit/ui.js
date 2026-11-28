import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { showToast } from '../../ui/toast.js';
import { el } from '../../utils/dom.js';
import { downloadExport } from './export.js';
import { timeLabel } from './parse.js';
import { seekTo } from './timestamps.js';

export function button(key, action, className = '') {
  const node = el('button', className, t(key));
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

export function iconButton(key, icon, action) {
  const node = button(key, action, 'yp-ck-icon');
  node.title = node.textContent;
  node.setAttribute('aria-label', node.textContent);
  node.replaceChildren(iconNode(icon, 16));
  return node;
}

export function authorAvatar(item) {
  const initial = Array.from(item.author.replace(/^@/u, ''))[0]?.toLocaleUpperCase() || '';
  const avatar = el('span', 'yp-ck-avatar');
  const fallback = el('span', '', initial);
  avatar.setAttribute('aria-hidden', 'true');
  avatar.append(fallback);
  if (item.avatarUrl) {
    const image = el('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('load', () => {
      fallback.hidden = true;
      image.classList.add('yp-ck-avatar-loaded');
    }, { once: true });
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = item.avatarUrl;
    avatar.append(image);
  }
  return avatar;
}

export function commentLikes({ likeText, likeCount }) {
  const value = likeText || String(likeCount ?? 0);
  const likes = el('span', 'yp-ck-likes');
  const count = el('span', '', value);
  const description = t('commentKit.likeCount', { count: value });
  likes.title = description;
  count.setAttribute('aria-hidden', 'true');
  likes.append(iconNode('thumbUp', 14), count, el('span', 'yp-ck-visually-hidden', description));
  return likes;
}

export function searchBox() {
  const label = el('label', 'yp-ck-search-box');
  const node = el('input');
  node.type = 'search';
  node.placeholder = t('commentKit.search');
  node.setAttribute('aria-label', node.placeholder);
  label.append(iconNode('search', 16), node);
  return { label, node };
}

export function disclosure(key, content, icon) {
  const details = el('details', 'yp-ck-disclosure');
  const summary = el('summary', 'yp-ck-chip');
  if (icon) summary.append(iconNode(icon, 15));
  summary.append(t(key), iconNode('chevronDown', 14));
  details.append(summary, content);
  return details;
}

let nextPopoverId = 0;

export function actionPopover(key, content, { icon, compact = false, wide = false } = {}) {
  const popup = el('div', 'yp-ck-popover');
  if (typeof popup.showPopover !== 'function') {
    if (!compact) return disclosure(key, content, icon);
    const details = el('details', 'yp-ck-row-menu');
    const summary = el('summary', 'yp-ck-icon');
    summary.append(iconNode(icon, 15));
    summary.setAttribute('aria-label', t(key));
    summary.title = t(key);
    details.append(summary, content);
    return details;
  }

  const wrapper = el('div', compact ? 'yp-ck-popover-anchor yp-ck-row-menu' : 'yp-ck-popover-anchor');
  popup.id = `yp-ck-popover-${++nextPopoverId}`;
  popup.setAttribute('popover', 'auto');
  popup.classList.toggle('yp-ck-popover-wide', wide);
  popup.append(content);
  const trigger = compact ? iconButton(key, icon, toggle) : button(key, toggle, 'yp-ck-chip');
  trigger.classList.add('yp-ck-popover-trigger');
  if (!compact) {
    if (icon) trigger.prepend(iconNode(icon, 15));
    trigger.append(iconNode('chevronDown', 14));
  }
  trigger.setAttribute('aria-controls', popup.id);
  trigger.setAttribute('aria-expanded', 'false');
  popup.addEventListener('toggle', () => {
    trigger.setAttribute('aria-expanded', String(popup.matches(':popover-open')));
  });
  if (compact) popup.addEventListener('click', (event) => {
    if (event.target.closest('button, a[href]')) popup.hidePopover();
  });
  wrapper.append(trigger, popup);
  return wrapper;

  function toggle() {
    if (popup.matches(':popover-open')) return popup.hidePopover();
    popup.style.removeProperty('max-block-size');
    popup.showPopover({ source: trigger });
    const viewport = popup.ownerDocument.documentElement;
    const rect = trigger.getBoundingClientRect();
    const x = compact ? rect.right - popup.offsetWidth : rect.left;
    const before = rect.top - 14;
    const after = viewport.clientHeight - rect.bottom - 14;
    const above = popup.offsetHeight > after && before > after;
    popup.style.left = `${Math.max(8, Math.min(x, viewport.clientWidth - popup.offsetWidth - 8))}px`;
    popup.style.top = above ? 'auto' : `${rect.bottom + 6}px`;
    popup.style.bottom = above ? `${viewport.clientHeight - rect.top + 6}px` : 'auto';
    popup.style.maxBlockSize = `${Math.max(1, above ? before : after)}px`;
    popup.style.setProperty('--yp-ck-popover-shift', above ? '5px' : '-5px');
  }
}

export function labeled(key, node) {
  const label = el('label', 'yp-ck-field');
  label.append(el('span', '', t(key)), node);
  return label;
}

export function input(key, type, options = {}) {
  const node = el('input');
  node.type = type;
  for (const [name, value] of Object.entries(options)) node[name] = value;
  const label = labeled(key, node);
  if (type === 'checkbox') label.classList.add('yp-ck-check');
  return { label, node };
}

export function select(key, options) {
  const node = el('select');
  for (const [value, title] of options) {
    const option = el('option', '', t(title));
    option.value = value;
    node.append(option);
  }
  return { label: labeled(key, node), node };
}

export function pager(change) {
  let index = 0;
  const previous = iconButton('commentKit.previous', 'chevronLeft', () => change(index - 1));
  const next = iconButton('commentKit.next', 'chevronRight', () => change(index + 1));
  const label = el('span');
  const node = el('div', 'yp-ck-pager');
  node.append(previous, label, next);
  return {
    node,
    update(page, pages) {
      index = page;
      previous.disabled = page <= 0;
      next.disabled = page >= pages - 1;
      label.textContent = t('commentKit.page', { page: page + 1, pages });
      node.hidden = pages <= 1;
    },
  };
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(t('commentKit.copied'), { type: 'success' });
  } catch {
    showToast(t('commentKit.copyFailed'), { type: 'error' });
  }
}

export function seekButton(page, seconds, label = timeLabel(seconds)) {
  const node = el('button', 'yp-ck-time', label);
  node.type = 'button';
  node.setAttribute('aria-label', t('commentKit.seek', { time: label }));
  node.addEventListener('click', () => {
    if (!seekTo(page, seconds)) showToast(t('commentKit.seekFailed'), { type: 'error' });
  });
  return node;
}

export function exportControls(source, id, getItems) {
  const body = el('div', 'yp-ck-export');
  const controls = el('div', 'yp-ck-controls');
  const all = input('commentKit.exportAll', 'checkbox');
  const anchor = el('a');
  anchor.hidden = true;
  for (const format of ['csv', 'json', 'txt']) {
    const action = el('button', '', format.toUpperCase());
    action.type = 'button';
    action.addEventListener('click', () => {
      const items = getItems(all.node.checked);
      if (!items.length) {
        showToast(t('commentKit.noExport'), { type: 'info' });
        return;
      }
      try {
        downloadExport(anchor, items, source, id, format);
      } catch {
        showToast(t('commentKit.exportFailed'), { type: 'error' });
      }
    });
    controls.append(action);
  }
  body.append(all.label, controls, anchor);
  return actionPopover('commentKit.export', body, { icon: 'download' });
}
