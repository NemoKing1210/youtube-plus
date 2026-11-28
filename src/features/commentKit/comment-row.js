import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { showToast } from '../../ui/toast.js';
import { el } from '../../utils/dom.js';
import { nativeReplyTarget, nativeTranslate } from './extract.js';
import { highlightText } from './highlight.js';
import { actionsFor } from './results.js';
import { parseTimestamps } from './timestamps.js';
import { actionPopover, authorAvatar, button, commentLikes, copyText, seekButton } from './ui.js';

let nextReplyPanelId = 0;

export function replaceCommentRows(list, fragment) {
  const active = document.activeElement;
  const threadId = list.contains(active) && active.dataset.ypReplyThread;
  list.replaceChildren(fragment);
  if (threadId) {
    [...list.querySelectorAll('[data-yp-reply-thread]')]
      .find((control) => control.dataset.ypReplyThread === threadId)?.focus({ preventScroll: true });
  }
}

function replyBranch(context, data, item, query) {
  if (item.isReply || !data.settings.includeReplies) return null;
  const replies = data.repliesByParent.get(item.id) || [];
  const total = Math.max(item.replyCount, replies.length);
  if (!total) return null;

  const thread = context.replyThreads.state(item.id);
  const open = thread?.open === true;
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
    for (const reply of replies) list.append(commentRow(context, data, reply, query));
    content.append(list);
  }
  if (thread.loader || thread.failed && replies.length < total) {
    const status = el('p', 'yp-ck-reply-status', t(thread.loader ? 'commentKit.loadingReplies' : 'commentKit.replyLoadFailed'));
    status.setAttribute('role', 'status');
    content.append(status);
  }
  if (!thread.loader && replies.length < total && (thread.failed || nativeReplyTarget(data.commentNodes.get(item.id)))) {
    const more = button(thread.failed ? 'commentKit.retryReplies' : 'commentKit.loadMoreReplies',
      () => context.replyThreads.load(item.id), 'yp-ck-reply-toggle');
    more.dataset.ypReplyThread = item.id;
    content.append(more);
  }
  return branch;
}

export function commentRow(context, data, item, query) {
  const row = el('li', 'yp-ck-row yp-ck-comment');
  row.tabIndex = -1;
  if (item.isReply) row.classList.add('yp-ck-reply');
  const body = el('div', 'yp-ck-comment-body');
  row.append(authorAvatar(item), body);
  const meta = el('div', 'yp-ck-meta');
  if (item.author) meta.append(el('strong', '', item.author));
  if (item.publishedText) meta.append(el('span', '', item.publishedText));
  if (item.replyCount && !data.settings.includeReplies) {
    meta.append(el('span', '', t('commentKit.replyCount', { count: item.replyCount })));
  }
  const text = el('p', 'yp-ck-text');
  if (query) highlightText(text, item.text, query.text, query.regex);
  else text.textContent = item.text;
  body.append(meta, text);

  if (query && data.watch) {
    const times = parseTimestamps(item.text, data.duration);
    if (times.length) {
      const links = el('div', 'yp-ck-controls');
      for (const { raw, seconds } of times) links.append(seekButton(context.page, seconds, raw));
      body.append(links);
    }
  }

  const toolbar = el('div', 'yp-ck-controls yp-ck-row-actions');
  toolbar.append(commentLikes(item));
  const available = actionsFor(item, nativeTranslate(data.commentNodes.get(item.id)));
  if (available.translate) toolbar.append(button('commentKit.translate', () => {
    const control = nativeTranslate(context.commentNode(item.id));
    if (control) control.click();
    else showToast(t('commentKit.unavailable'), { type: 'info' });
  }, 'yp-ck-quiet'));
  const actions = el('div', 'yp-ck-controls yp-ck-menu-actions');
  if (available.copy) actions.append(button('commentKit.copyText', () => copyText(item.text)));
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
