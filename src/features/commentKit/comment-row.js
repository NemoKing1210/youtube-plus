import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { showToast } from '../../ui/toast.js';
import { el, reconcileChildren } from '../../utils/dom.js';
import { allowAuthor } from '../commentFilter/allow.js';
import { classifyComment, filterMode } from '../commentFilter/filter.js';
import { createKitTranslation } from '../translate/comment-kit.js';
import { nativeReplyTarget, nativeTranslate } from './extract.js';
import { highlightText } from './highlight.js';
import { actionsFor, replySkeletonCount, replyTotal } from './results.js';
import { rowInputsMatch, snapshotRowInputs } from './row-state.js';
import { parseTimestamps } from './timestamps.js';
import {
  actionPopover, authorAvatar, button, commentImage, commentLikes, copyText, seekButton, skeletonRows,
} from './ui.js';

let nextReplyPanelId = 0;

/** Inputs captured when a row was built; compared before every re-render. */
const ROW_INPUTS = new WeakMap();

/**
 * Dispose the translation target owned by a Comment Kit row (and by any reply
 * rows nested inside it). The row node itself stays untouched.
 */
export function releaseRowTranslation(root) {
  if (!root) return;
  const rows = root.querySelectorAll ? [root, ...root.querySelectorAll('li')] : [];
  for (const row of rows) {
    if (!row.__ypTranslate) continue;
    row.__ypTranslate.dispose();
    row.__ypTranslate = null;
  }
}

/** Full rebuild, for grouped lists (the timeline) that keep their own ordering. */
export function replaceCommentRows(list, fragment) {
  const active = document.activeElement;
  const threadId = list.contains(active) && active.dataset.ypReplyThread;
  list.replaceChildren(fragment);
  if (threadId) {
    [...list.querySelectorAll('[data-yp-reply-thread]')]
      .find((control) => control.dataset.ypReplyThread === threadId)?.focus({ preventScroll: true });
  }
}

/**
 * Reconcile a flat comment list in place. Rows whose rendering inputs did not
 * change keep their DOM node — and with it focus, scroll position and open
 * popovers — while stale rows are rebuilt and removed rows are detached.
 * Returns the visible rows keyed by comment id.
 */
export function updateCommentRows(list, items, context, data, query) {
  const previous = new Map();
  for (const child of list.children) {
    if (child.dataset.ypKey) previous.set(child.dataset.ypKey, child);
  }

  const active = document.activeElement;
  const owned = active !== null && list.contains(active);
  const focusedKey = owned ? active.closest('[data-yp-key]')?.dataset.ypKey : null;
  const focusedThread = owned ? active.dataset.ypReplyThread : null;

  const rows = new Map();
  const ordered = [];
  let enterIndex = 0;
  for (const item of items) {
    const key = item.id;
    if (rows.has(key)) continue;
    const thread = context.replyThreads.peek(item.id);
    const mode = filterMode(item, { action: data.filterAction, showFiltered: data.showFiltered });
    const cached = previous.get(key);
    const inputs = cached && ROW_INPUTS.get(cached);
    const fresh = inputs && rowInputsMatch(inputs, item, data, query, thread, mode);
    const row = fresh ? cached : commentRow(context, data, item, query, mode);
    if (!fresh && cached) releaseRowTranslation(cached);
    if (!fresh) {
      row.dataset.ypKey = key;
      ROW_INPUTS.set(row, snapshotRowInputs(item, data, query, thread, mode));
      if (!previous.has(key)) {
        row.classList.add('yp-ck-row-enter');
        row.style.setProperty('--yp-ck-row-delay', `${Math.min(enterIndex, 8) * 18}ms`);
        enterIndex += 1;
      }
    }
    rows.set(key, row);
    ordered.push(row);
  }

  const kept = new Set(ordered);
  for (const row of previous.values()) {
    if (!kept.has(row)) releaseRowTranslation(row);
  }
  reconcileChildren(list, ordered);

  if (focusedKey && document.activeElement !== active) {
    const row = rows.get(focusedKey);
    const target = focusedThread && row
      ? row.querySelector(`[data-yp-reply-thread="${CSS.escape(focusedThread)}"]`)
      : (active.isConnected ? active : row);
    target?.focus({ preventScroll: true });
  }
  return rows;
}

function replyBranch(context, data, item, query) {
  if (item.isReply || !data.settings.includeReplies) return null;
  const replies = data.repliesByParent.get(item.id) || [];
  const thread = context.replyThreads.state(item.id);
  const open = thread?.open === true;
  // YouTube's label can count replies that are gone; once the thread is fully
  // open with nothing left to request, the loaded list is the real total.
  const target = open && !thread.loader && !thread.failed
    ? nativeReplyTarget(data.commentNodes.get(item.id))
    : null;
  const complete = open && !thread.loader && !thread.failed && !target;
  const total = replyTotal({ reported: item.replyCount, loaded: replies.length, complete });
  if (!total) return null;

  const branch = el('div', 'yp-ck-reply-branch');
  const toggle = button('commentKit.replyCount', () => context.replyThreads.toggle(item.id), 'yp-ck-reply-toggle');
  toggle.replaceChildren(iconNode('chevronDown', 17), t('commentKit.replyCount', { count: total }));
  toggle.dataset.ypReplyThread = item.id;
  toggle.setAttribute('aria-expanded', String(open));
  const content = el('div', 'yp-ck-replies');
  content.id = `yp-ck-replies-${++nextReplyPanelId}`;
  content.hidden = !open;
  toggle.setAttribute('aria-controls', content.id);
  branch.append(toggle, content);
  if (!open) return branch;

  if (replies.length) {
    const list = el('ul', 'yp-ck-list');
    let hidden = 0;
    for (const reply of replies) {
      const mode = filterMode(reply, { showFiltered: data.showFiltered });
      if (mode === 'hidden') {
        hidden += 1;
        continue;
      }
      list.append(commentRow(context, data, reply, query, mode));
    }
    if (list.childElementCount) content.append(list);
    if (hidden) {
      content.append(el('p', 'yp-ck-reply-status', t('commentFilter.panelHiddenReplies', { count: hidden })));
    }
  }
  if (thread.loader) {
    content.append(skeletonRows(replySkeletonCount(total, replies.length), 'yp-ck-reply-skeletons'));
    const status = el('p', 'yp-ck-reply-status yp-ck-visually-hidden', t('commentKit.loadingReplies'));
    status.setAttribute('role', 'status');
    content.append(status);
  } else if (thread.failed && replies.length < total) {
    const status = el('p', 'yp-ck-reply-status', t('commentKit.replyLoadFailed'));
    status.setAttribute('role', 'status');
    content.append(status);
  }
  if (!thread.loader && replies.length < total && (thread.failed || target)) {
    const more = button(thread.failed ? 'commentKit.retryReplies' : 'commentKit.loadMoreReplies',
      () => context.replyThreads.load(item.id), 'yp-ck-reply-toggle');
    more.dataset.ypReplyThread = item.id;
    content.append(more);
  }
  return branch;
}

/**
 * Why a row was filtered, with the actions that make sense for the active
 * mode: reveal a blurred row, or stop filtering the author everywhere.
 */
function filterChip(item, mode, row) {
  const match = classifyComment(item);
  const first = match.matches?.[0];
  const extra = (match.matches?.length ?? 1) - 1;
  const label = first
    ? first.label || t(first.labelKey) || t('commentFilter.panelCustomMatch')
    : t('commentFilter.panelCustomMatch');
  const chip = el('div', 'yp-ck-filter-chip');
  chip.append(
    el('span', 'yp-ck-filter-chip-label', extra > 0 ? `${label} +${extra}` : label),
    el('span', 'yp-ck-filter-chip-score', t('commentFilter.panelScore', { score: match.score })),
  );
  if (mode === 'blur') {
    chip.append(button('commentFilter.panelShow', () => {
      row.classList.toggle('yp-ck-row-revealed');
    }, 'yp-ck-filter-chip-action'));
  }
  chip.append(button('commentFilter.panelAllow', () => allowAuthor(item.author), 'yp-ck-filter-chip-action'));
  return chip;
}

export function commentRow(context, data, item, query, mode = 'normal') {
  const row = el('li', 'yp-ck-row yp-ck-comment');
  row.tabIndex = -1;
  if (item.isReply) row.classList.add('yp-ck-reply');
  if (mode === 'blur' || mode === 'mark') row.classList.add('yp-ck-row-filtered', `yp-ck-row-${mode}`);
  const body = el('div', 'yp-ck-comment-body');
  row.append(authorAvatar(item), body);
  const meta = el('div', 'yp-ck-meta');
  if (item.author) {
    const author = el('strong');
    if (query) highlightText(author, item.author, query.text, query.regex);
    else author.textContent = item.author;
    meta.append(author);
  }
  if (item.publishedText) meta.append(el('span', '', item.publishedText));
  if (item.replyCount && !data.settings.includeReplies) {
    meta.append(el('span', '', t('commentKit.replyCount', { count: item.replyCount })));
  }
  const text = el('p', 'yp-ck-text');
  if (query) highlightText(text, item.text, query.text, query.regex);
  else text.textContent = item.text;
  body.append(meta);
  if (mode === 'blur' || mode === 'mark') body.append(filterChip(item, mode, row));
  if (item.text) body.append(text);
  const image = commentImage(item);
  if (image) body.append(image);

  if (query && data.watch) {
    const times = parseTimestamps(item.text, data.duration);
    if (times.length) {
      const links = el('div', 'yp-ck-controls');
      for (const { raw, seconds } of times) links.append(seekButton(context.page, seconds, raw));
      body.append(links);
    }
  }

  const toolbar = el('div', 'yp-ck-controls yp-ck-row-actions');
  toolbar.append(commentLikes(item, {
    accent: data.settings.likeAccent === true,
    maxLikes: data.likeAccentMax,
  }));
  const available = actionsFor(item, nativeTranslate(data.commentNodes.get(item.id)));
  const translation = createKitTranslation({
    key: item.id,
    text: item.text,
    anchor: text,
    buttonHost: toolbar,
  });
  if (translation) {
    row.__ypTranslate = translation.target;
    translation.button.classList.add('yp-ck-translate-slot');
  } else if (available.translate) {
    const fallback = button('commentKit.translate', () => {
      const control = nativeTranslate(context.commentNode(item.id));
      if (control) control.click();
      else showToast(t('commentKit.unavailable'), { type: 'info' });
    }, 'yp-ck-quiet yp-ck-translate-slot');
    toolbar.append(fallback);
  }
  const actions = el('div', 'yp-ck-controls yp-ck-menu-actions');
  if (available.copy) actions.append(button('commentKit.copyText', () => copyText(item.text)));
  if (item.imageUrl) {
    const image = el('a', 'yp-ck-action', t('commentKit.openImage'));
    image.href = item.imageUrl;
    image.target = '_blank';
    image.rel = 'noopener noreferrer';
    actions.append(image);
  }
  if (available.permalink) actions.append(button('commentKit.copyLink', () => copyText(item.permalink)));
  if (available.author) {
    const anchor = el('a', 'yp-ck-action', t('commentKit.openAuthor'));
    anchor.href = item.authorUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    actions.append(anchor);
  }
  toolbar.append(actionPopover('commentKit.actions', actions, { icon: 'more', compact: true }));
  body.append(toolbar);
  const replies = replyBranch(context, data, item, query);
  if (replies) body.append(replies);
  return row;
}
