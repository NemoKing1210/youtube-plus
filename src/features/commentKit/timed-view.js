import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { commentRow, replaceCommentRows } from './comment-row.js';
import { paginate } from './results.js';
import { buildTimedIndex, groupTimedComments, timedGroupAt } from './timestamps.js';
import { button, input, pager, seekButton } from './ui.js';

export function createTimedView(context) {
  const node = el('div', 'yp-ck-view yp-ck-timeline');
  const toolbar = el('div', 'yp-ck-timeline-bar');
  const caption = el('div', 'yp-ck-timeline-caption');
  const count = el('span', 'yp-ck-timeline-count');
  count.setAttribute('role', 'status');
  const follow = input('commentKit.autoScroll', 'checkbox');
  follow.label.classList.add('yp-ck-follow');
  follow.node.checked = true;
  caption.append(iconNode('clock', 15), count);
  toolbar.append(caption, follow.label);
  const notice = el('p', 'yp-ck-status');
  notice.setAttribute('role', 'status');
  const list = el('ol', 'yp-ck-list yp-ck-timeline-list');
  list.setAttribute('aria-label', t('commentKit.timedComments'));
  const pagination = pager((page) => {
    follow.node.checked = false;
    activePage = page;
    render();
    list.scrollTop = 0;
    markCurrent();
  });
  node.append(toolbar, notice, list, pagination.node);

  let data;
  let entries = [];
  let groups = [];
  let activePage = 0;
  const markers = new Map();
  const manuallyOpened = new Set();
  let timedRows = [];
  let visibleThrough;
  let marked;
  let revealed;
  let active = false;
  let video;

  function visibilityLimit(at) {
    if (!data.settings.hideFutureTimedComments) return Infinity;
    return Number.isFinite(at) ? at : -Infinity;
  }

  function rowFor(entry, through) {
    if (entry.seconds > through && !manuallyOpened.has(entry.comment.id)) return entry.placeholder;
    return entry.content ??= commentRow(context, data, entry.comment);
  }

  function updateVisibility(through, force = false) {
    if (!force && through === visibleThrough) return;
    visibleThrough = through;
    for (const entry of timedRows) {
      const next = rowFor(entry, through);
      if (entry.row === next) continue;
      const hadFocus = entry.row.contains(document.activeElement);
      entry.row.replaceWith(next);
      entry.row = next;
      if (hadFocus) (next === entry.placeholder ? entry.reveal : next).focus({ preventScroll: true });
    }
  }

  function render() {
    const size = data.settings.pageSize;
    const page = paginate(entries, size, activePage);
    activePage = page.page;
    markers.clear();
    timedRows = [];
    visibleThrough = visibilityLimit(data.video?.currentTime);
    marked = null;
    revealed = undefined;
    const fragment = document.createDocumentFragment();
    for (const { seconds, comments } of groupTimedComments(entries, activePage * size, (activePage + 1) * size)) {
      const group = el('li', 'yp-ck-time-group');
      const heading = el('div', 'yp-ck-time-heading');
      heading.append(seekButton(context.page, seconds));
      const rows = el('ul', 'yp-ck-list');
      for (const comment of comments) {
        const placeholder = el('li', 'yp-ck-timed-placeholder');
        const reveal = button('commentKit.revealTimedComment', () => {
          manuallyOpened.add(comment.id);
          updateVisibility(visibleThrough, true);
        }, 'yp-ck-reveal');
        reveal.prepend(iconNode('eyeOff', 15));
        placeholder.append(reveal);
        const entry = { seconds, comment, placeholder, reveal };
        entry.row = rowFor(entry, visibleThrough);
        timedRows.push(entry);
        rows.append(entry.row);
      }
      group.append(heading, rows);
      markers.set(seconds, group);
      fragment.append(group);
    }
    replaceCommentRows(list, fragment);
    pagination.update(page.page, page.pages);
  }

  function markCurrent() {
    const index = timedGroupAt(groups, video?.currentTime);
    const group = groups[index];
    const page = group ? Math.floor(group.offset / data.settings.pageSize) : 0;
    const scroll = follow.node.checked && !follow.node.disabled && !list.contains(document.activeElement);
    // Keep the focused comment available to keyboard users during playback.
    if (scroll && !pagination.node.contains(document.activeElement) && activePage !== page) {
      activePage = page;
      render();
      list.scrollTop = 0;
    }
    updateVisibility(visibilityLimit(group?.seconds));
    const next = markers.get(group?.seconds) || null;
    if (marked !== next) {
      marked?.removeAttribute('aria-current');
      marked = next;
      marked?.setAttribute('aria-current', 'time');
      revealed = undefined;
    }
    if (!scroll || revealed === marked) return;
    revealed = marked;
    if (!marked) {
      if (index < 0) list.scrollTop = 0;
      return;
    }
    const bounds = list.getBoundingClientRect();
    const top = marked.getBoundingClientRect().top;
    if (top < bounds.top || top >= bounds.bottom - 48) list.scrollTop += top - bounds.top;
  }

  const onTime = () => markCurrent();
  follow.node.addEventListener('change', () => {
    revealed = undefined;
    markCurrent();
  });

  function bindVideo() {
    const next = active ? data.video : null;
    if (next === video) return;
    for (const event of ['timeupdate', 'seeked']) video?.removeEventListener(event, onTime);
    video = next;
    revealed = undefined;
    for (const event of ['timeupdate', 'seeked']) video?.addEventListener(event, onTime, { passive: true });
  }

  return {
    node,
    setActive(value) {
      active = value;
      bindVideo();
      if (active) markCurrent();
    },
    destroy() {
      active = false;
      bindVideo();
    },
    update(next) {
      const previous = data;
      data = next;
      const changed = previous?.comments !== next.comments || previous?.duration !== next.duration;
      if (changed) {
        entries = buildTimedIndex(next.comments, next.duration);
        groups = groupTimedComments(entries);
        count.textContent = t('commentKit.timedCount', { count: groups.length });
      }
      if (changed || previous?.commentNodes !== next.commentNodes
          || previous?.replyRevision !== next.replyRevision || previous?.settings.includeReplies !== next.settings.includeReplies
          || previous?.settings.pageSize !== next.settings.pageSize) render();
      const key = next.commentError ? 'commentKit.loadFailed' : next.loading ? 'commentKit.loading'
        : !groups.length ? 'commentKit.noTimed' : '';
      const text = key ? t(key) : '';
      if (notice.textContent !== text) notice.textContent = text;
      follow.node.disabled = !groups.length || !next.video;
      bindVideo();
      if (active) markCurrent();
    },
  };
}
