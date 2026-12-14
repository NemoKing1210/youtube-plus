import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { filterMode, filteredCount, visibleComments } from '../commentFilter/filter.js';
import { commentRow, releaseRowTranslation, replaceCommentRows } from './comment-row.js';
import { paginate, pageForIndex } from './results.js';
import { groupTimedComments, timedGroupAt, timedIndexFor } from './timestamps.js';
import { timecodePreviewAnchor, timecodePreviewTarget } from './timecode-preview.js';
import { button, input, pager, seekButton } from './ui.js';

const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);

export function createTimedView(context) {
  const node = el('div', 'yp-ck-view yp-ck-timeline');
  const toolbar = el('div', 'yp-ck-timeline-bar');
  const caption = el('div', 'yp-ck-timeline-caption');
  const count = el('span', 'yp-ck-timeline-count');
  count.setAttribute('role', 'status');
  const follow = input('commentKit.autoScroll', 'checkbox');
  follow.label.classList.add('yp-ck-follow');
  follow.node.checked = true;
  const showFiltered = input('commentFilter.panelShowFiltered', 'checkbox');
  const filterNote = button('commentFilter.panelFilteredShow', () => data?.setShowFiltered?.(true), 'yp-ck-filter-note');
  filterNote.hidden = true;
  const tools = el('div', 'yp-ck-timeline-tools');
  tools.append(filterNote, showFiltered.label, follow.label);
  caption.append(iconNode('clock', 15), count);
  toolbar.append(caption, tools);
  const notice = el('p', 'yp-ck-status');
  notice.setAttribute('role', 'status');
  const list = el('ol', 'yp-ck-list yp-ck-timeline-list');
  list.setAttribute('aria-label', t('commentKit.timedComments'));
  list.tabIndex = 0;
  const pagination = pager((page) => {
    pauseFollowing();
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
  // While a held timestamp previews, its own group opens even when it sits in
  // the future; every other group stays exactly where the press found it.
  let previewSeconds = null;
  let marked;
  let revealed;
  let active = false;
  let video;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** Drop cached rows (and their translation targets) that a rebuild replaces. */
  function releaseEntries(list) {
    for (const entry of list) {
      const row = entry.content || entry.row;
      if (!row) continue;
      releaseRowTranslation(row);
      entry.content = null;
      entry.row = null;
    }
  }

  /**
   * The playhead the Timeline follows. A held timestamp previews elsewhere in
   * the video, but revealing or hiding comments and following playback must
   * stay on the moment the press started from; the real position returns when
   * the preview ends.
   */
  function playbackTime() {
    const anchor = timecodePreviewAnchor();
    return anchor ?? data?.video?.currentTime;
  }

  function visibilityLimit(at) {
    if (!data.settings.hideFutureTimedComments) return Infinity;
    return Number.isFinite(at) ? at : -Infinity;
  }

  function rowFor(entry, through) {
    const previewing = entry.seconds === previewSeconds;
    if (!previewing && entry.seconds > through && !manuallyOpened.has(entry.comment.id)) {
      return entry.placeholder;
    }
    if (!entry.content) {
      const mode = filterMode(entry.comment, { action: data.filterAction, showFiltered: data.showFiltered });
      entry.content = commentRow(context, data, entry.comment, undefined, mode);
    }
    return entry.content;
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
    cancelScroll();
    // A rebuild replaces every row: the translation targets they own must be
    // disposed here, or each rebuild leaves one target per cached row in the
    // translation controller's active set.
    releaseEntries(timedRows);
    const size = data.settings.pageSize;
    const page = paginate(entries, size, activePage);
    activePage = page.page;
    // A page size of 0 means no pagination: group the whole index.
    const start = size > 0 ? page.page * size : 0;
    const end = size > 0 ? start + size : entries.length;
    // A rebuild can happen while a row control has keyboard focus (a reply
    // load, a node-map change). Remember where the focused node sat in the
    // list and put focus back on the node at the same path afterwards.
    const active = document.activeElement;
    const focusPath = list.contains(active) ? nodePath(list, active) : null;
    markers.clear();
    timedRows = [];
    previewSeconds = timecodePreviewTarget();
    visibleThrough = visibilityLimit(playbackTime());
    marked = null;
    revealed = undefined;
    const fragment = document.createDocumentFragment();
    for (const { seconds, comments } of groupTimedComments(entries, start, end)) {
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
    if (focusPath) nodeAtPath(list, focusPath)?.focus({ preventScroll: true });
    pagination.update(page.page, page.pages);
  }

  function nodePath(root, node) {
    const path = [];
    let current = node;
    while (current && current !== root) {
      const parent = current.parentElement;
      if (!parent) return null;
      path.push([...parent.children].indexOf(current));
      current = parent;
    }
    return path.length ? path.reverse() : null;
  }

  function nodeAtPath(root, path) {
    let current = root;
    for (const index of path) {
      current = current?.children[index];
      if (!current) return null;
    }
    return current;
  }

  function markCurrent() {
    const target = timecodePreviewTarget();
    const previewChanged = target !== previewSeconds;
    previewSeconds = target;
    const index = timedGroupAt(groups, playbackTime());
    const group = groups[index];
    const page = group ? pageForIndex(group.offset, data.settings.pageSize) : 0;
    const focus = document.activeElement;
    const scroll = follow.node.checked && !follow.node.disabled
      && !list.contains(focus) && !pagination.node.contains(focus);
    const pageChanged = scroll && activePage !== page;
    if (pageChanged) {
      activePage = page;
      render();
    }
    updateVisibility(visibilityLimit(group?.seconds), previewChanged);
    const next = markers.get(group?.seconds) || null;
    if (marked !== next) {
      marked?.removeAttribute('aria-current');
      marked = next;
      marked?.setAttribute('aria-current', 'time');
      revealed = undefined;
    }
    if (!scroll || !list.clientHeight || revealed === marked) return;
    revealed = marked;
    if (!marked) {
      if (index < 0) list.scrollTo({ top: 0, behavior: reducedMotion.matches || pageChanged ? 'instant' : 'smooth' });
      return;
    }
    const offset = marked.getBoundingClientRect().top - list.getBoundingClientRect().top;
    const inset = Math.min(24, list.clientHeight * 0.12);
    if (pageChanged || offset < 0 || offset > list.clientHeight * 0.65) {
      const top = Math.max(0, Math.min(list.scrollTop + offset - inset, list.scrollHeight - list.clientHeight));
      list.scrollTo({ top, behavior: reducedMotion.matches || pageChanged ? 'instant' : 'smooth' });
    }
  }

  function cancelScroll() {
    list.scrollTo({ top: list.scrollTop, behavior: 'instant' });
  }

  function pauseFollowing() {
    if (!follow.node.checked) return;
    follow.node.checked = false;
    cancelScroll();
  }

  for (const event of ['wheel', 'touchmove']) {
    list.addEventListener(event, () => {
      if (list.scrollHeight > list.clientHeight) pauseFollowing();
    }, { passive: true });
  }
  list.addEventListener('pointerdown', (event) => {
    if (event.target === list && event.clientX >= list.getBoundingClientRect().left + list.clientWidth) pauseFollowing();
  }, { passive: true });
  list.addEventListener('keydown', (event) => {
    if (SCROLL_KEYS.has(event.key) && list.scrollHeight > list.clientHeight) pauseFollowing();
  });
  list.addEventListener('focusin', cancelScroll);
  node.addEventListener('focusout', () => queueMicrotask(() => {
    if (active) markCurrent();
  }));
  const onTime = () => markCurrent();
  follow.node.addEventListener('change', () => {
    if (!follow.node.checked) cancelScroll();
    revealed = undefined;
    markCurrent();
  });
  showFiltered.node.addEventListener('change', () => {
    if (!data?.filterActive) return;
    data?.setShowFiltered?.(showFiltered.node.checked);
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
      else cancelScroll();
    },
    destroy() {
      active = false;
      bindVideo();
      cancelScroll();
      releaseEntries(timedRows);
      entries = [];
      timedRows = [];
      markers.clear();
    },
    update(next) {
      const previous = data;
      data = next;
      const filterChanged = previous?.filterRevision !== next.filterRevision
        || previous?.filterAction !== next.filterAction
        || previous?.showFiltered !== next.showFiltered;
      const accentChanged = previous?.settings.likeAccent !== next.settings.likeAccent
        || previous?.likeAccentMax !== next.likeAccentMax;
      const changed = previous?.comments !== next.comments || previous?.duration !== next.duration
        || filterChanged
        || previous?.settings.timestampLimit !== next.settings.timestampLimit
        || previous?.settings.timestampSort !== next.settings.timestampSort
        // The API source merges replies into one list whatever the setting is;
        // the native extractor drops them itself. Filtering both views here
        // keeps "Include replies" honest on either source.
        || previous?.settings.includeReplies !== next.settings.includeReplies;
      if (changed) {
        releaseEntries(timedRows);
        entries = timedIndexFor(
          visibleComments(
            next.settings.includeReplies === false
              ? next.comments.filter((comment) => !comment.isReply)
              : next.comments,
            { showFiltered: next.showFiltered },
          ),
          next.duration,
          next.settings,
        );
        groups = groupTimedComments(entries);
        count.textContent = t('commentKit.timedCount', { count: groups.length });
      }
      if (changed || accentChanged || previous?.commentNodes !== next.commentNodes
          || previous?.replyRevision !== next.replyRevision
          || previous?.settings.includeReplies !== next.settings.includeReplies
          || previous?.translateRevision !== next.translateRevision
          || previous?.settings.pageSize !== next.settings.pageSize) render();
      showFiltered.label.hidden = !(next.filterActive && next.filterAction === 'hide');
      if (showFiltered.node.checked !== Boolean(next.showFiltered)) {
        showFiltered.node.checked = Boolean(next.showFiltered);
      }
      const filtered = filteredCount(next.comments);
      const showNote = next.filterAction === 'hide' && !next.showFiltered && filtered > 0;
      filterNote.hidden = !showNote;
      if (showNote) {
        const note = t('commentFilter.panelFilteredShow', { count: filtered });
        if (filterNote.textContent !== note) filterNote.textContent = note;
      }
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
