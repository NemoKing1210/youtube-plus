import { t } from '../../i18n/index.js';
import { debounce, el } from '../../utils/dom.js';
import { classificationFor, filteredCount, visibleComments } from '../commentFilter/filter.js';
import { updateCommentRows } from './comment-row.js';
import { paginate, pageForIndex, threadResults } from './results.js';
import { filterComments, randomComment, sortComments, tallyOptions } from './search.js';
import {
  actionPopover, button, disclosure, exportControls, input, pager, searchBox, select, skeletonRows,
} from './ui.js';

export function createCommentsView(context, announce) {
  const node = el('div', 'yp-ck-view');
  const search = searchBox();
  const regex = input('commentKit.regex', 'checkbox');
  const author = input('commentKit.author', 'search');
  const likes = input('commentKit.minLikes', 'number', { min: 0 });
  const gif = input('commentKit.hasGif', 'checkbox');
  const link = input('commentKit.hasLink', 'checkbox');
  const reply = input('commentKit.hasReply', 'checkbox');
  const include = input('commentKit.includeReplies', 'checkbox');
  const showFiltered = input('commentFilter.panelShowFiltered', 'checkbox');
  const sort = select('commentKit.sort', [
    ['newest', 'commentKit.newest'], ['oldest', 'commentKit.oldest'], ['likes', 'commentKit.likes'],
    ['replies', 'commentKit.replies'], ['author', 'commentKit.author'],
  ]);
  const criteria = el('div', 'yp-ck-controls yp-ck-criteria');
  criteria.append(author.label, likes.label, regex.label, gif.label, link.label, reply.label, include.label,
    showFiltered.label, sort.label);
  const filters = actionPopover('commentKit.filters', criteria, { icon: 'filter', wide: true });
  const toolbar = el('div', 'yp-ck-tool-strip');
  const tools = el('div', 'yp-ck-search-tools');
  const random = button('commentKit.random', pick);
  const poll = el('div', 'yp-ck-poll-options');
  const pollOptions = input('commentKit.pollOptions', 'text', { maxLength: 500 });
  const table = el('table', 'yp-ck-poll');
  table.hidden = true;
  poll.append(pollOptions.label, button('commentKit.tally', renderPoll), table);
  const notice = el('p', 'yp-ck-status');
  notice.setAttribute('role', 'status');
  const filterNote = button('commentFilter.panelFilteredShow', () => data?.setShowFiltered?.(true), 'yp-ck-filter-note');
  filterNote.hidden = true;
  const list = el('ol', 'yp-ck-list yp-ck-results');
  list.setAttribute('aria-label', t('commentKit.comments'));
  const skeletons = skeletonRows(4);
  skeletons.hidden = true;
  const pagination = pager((page) => { activePage = page; render(); });
  tools.append(random, disclosure('commentKit.poll', poll),
    exportControls('comments', context.id, (all) => all ? allComments() : results));
  toolbar.append(filters, actionPopover('commentKit.actions', tools));
  node.append(search.label, toolbar, notice, filterNote, list, skeletons, pagination.node);

  let data;
  let activePage = 0;
  let results = [];
  let displayResults = [];
  let query;
  let rows = new Map();
  let classifiedComments = null;
  let classifiedResults = null;

  function allComments() {
    return data.comments.filter((item) => data.settings.includeReplies || !item.isReply);
  }

  function options() {
    return {
      text: search.node.value,
      regex: regex.node.checked,
      author: author.node.value,
      minLikes: likes.node.valueAsNumber,
      hasGif: gif.node.checked,
      hasLink: link.node.checked,
      hasReply: reply.node.checked,
      includeReplies: data.settings.includeReplies && include.node.checked,
    };
  }

  function renderPoll() {
    const counts = tallyOptions(results, pollOptions.node.value.split(','));
    table.hidden = !counts.length;
    const body = el('tbody');
    for (const { label, count } of counts) {
      const row = el('tr');
      const heading = el('th', '', label);
      heading.scope = 'row';
      row.append(heading, el('td', '', String(count)));
      body.append(row);
    }
    table.replaceChildren(body);
  }

  function render(refilter = false) {
    if (refilter || !query) {
      query = options();
      // One classification per comment for the whole render: the list, the
      // filtered count and the empty state all read from this map.
      const classified = classificationFor(data.comments);
      classifiedComments = data.comments;
      classifiedResults = classified;
      const filtered = filterComments(
        visibleComments(data.comments, { showFiltered: data.showFiltered, results: classified }), query);
      query.error = filtered.error;
      results = sortComments(filtered.items, sort.node.value);
      displayResults = threadResults(results);
    }
    const page = paginate(displayResults, data.settings.pageSize, activePage);
    activePage = page.page;
    rows = updateCommentRows(list, page.items, context, data, query);
    pagination.update(page.page, page.pages);
    random.disabled = !page.total;
    if (!table.hidden) renderPoll();
    renderStatus();
  }

  function renderStatus() {
    const loading = data.loading === true;
    skeletons.hidden = !loading;
    skeletons.classList.toggle('yp-ck-skeletons-more', displayResults.length > 0);
    // The status runs on every panel update, including each progress tick of a
    // load. Re-classifying the whole list each time would allocate two fresh
    // maps per poll for a filter that may well be off; the render path already
    // classified the list, so reuse it when it is current.
    const classified = data.comments === classifiedComments
      ? classifiedResults
      : classificationFor(data.comments);
    const filtered = filteredCount(data.comments, { results: classified });
    const showNote = data.filterAction === 'hide' && !data.showFiltered && filtered > 0;
    filterNote.hidden = !showNote;
    if (showNote) {
      const note = t('commentFilter.panelFilteredShow', { count: filtered });
      if (filterNote.textContent !== note) filterNote.textContent = note;
    }
    const allFiltered = !data.showFiltered && data.filterAction === 'hide' && filtered > 0
      && visibleComments(data.comments, { showFiltered: false, results: classified }).length === 0;
    const key = data.commentError ? 'commentKit.loadFailed'
      : query.error ? 'commentKit.regexError'
        : loading ? ''
          : !results.length
            ? allFiltered ? 'commentFilter.panelAllFiltered'
              : data.comments.length ? 'commentKit.noResults' : 'commentKit.noComments'
            : '';
    const text = key ? t(key) : '';
    if (notice.textContent !== text) notice.textContent = text;
    announce(displayResults.length);
  }

  function pick() {
    const match = randomComment(displayResults);
    if (!match) return;
    const page = pageForIndex(displayResults.indexOf(match), data.settings.pageSize);
    if (page !== activePage) {
      activePage = page;
      render();
    }
    const row = rows.get(match.id);
    if (!row) return;
    row.classList.remove('yp-ck-flash');
    row.scrollIntoView({ block: 'nearest' });
    row.focus({ preventScroll: true });
    requestAnimationFrame(() => row.classList.add('yp-ck-flash'));
  }

  const filter = () => { activePage = 0; render(true); };
  const onInput = debounce(filter, 150);
  for (const field of [search, author, likes]) field.node.addEventListener('input', onInput);
  for (const field of [regex, gif, link, reply, include, sort]) field.node.addEventListener('change', filter);
  showFiltered.node.addEventListener('change', () => {
    if (!data?.filterActive) return;
    data?.setShowFiltered?.(showFiltered.node.checked);
  });

  return {
    node,
    destroy: onInput.cancel,
    update(next) {
      const previous = data;
      data = next;
      if (previous?.settings.includeReplies !== next.settings.includeReplies) {
        include.node.disabled = !next.settings.includeReplies;
        include.node.checked = next.settings.includeReplies;
      }
      showFiltered.label.hidden = !(next.filterActive && next.filterAction === 'hide');
      if (showFiltered.node.checked !== Boolean(next.showFiltered)) {
        showFiltered.node.checked = Boolean(next.showFiltered);
      }
      const filterChanged = previous?.filterRevision !== next.filterRevision
        || previous?.filterAction !== next.filterAction
        || previous?.showFiltered !== next.showFiltered;
      const accentChanged = previous?.settings.likeAccent !== next.settings.likeAccent
        || previous?.likeAccentMax !== next.likeAccentMax;
      if (previous?.comments !== next.comments || previous?.commentNodes !== next.commentNodes
          || previous?.duration !== next.duration || previous?.settings.pageSize !== next.settings.pageSize
          || previous?.settings.includeReplies !== next.settings.includeReplies || filterChanged
          || accentChanged) render(true);
      else if (previous.replyRevision !== next.replyRevision
          || previous.translateRevision !== next.translateRevision) render();
      else renderStatus();
    },
  };
}
