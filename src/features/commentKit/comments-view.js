import { t } from '../../i18n/index.js';
import { debounce, el } from '../../utils/dom.js';
import { commentRow, replaceCommentRows } from './comment-row.js';
import { paginate, threadResults } from './results.js';
import { filterComments, randomComment, sortComments, tallyOptions } from './search.js';
import { actionPopover, button, disclosure, exportControls, input, pager, searchBox, select } from './ui.js';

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
  const sort = select('commentKit.sort', [
    ['newest', 'commentKit.newest'], ['oldest', 'commentKit.oldest'], ['likes', 'commentKit.likes'],
    ['replies', 'commentKit.replies'], ['author', 'commentKit.author'],
  ]);
  const criteria = el('div', 'yp-ck-controls yp-ck-criteria');
  criteria.append(author.label, likes.label, regex.label, gif.label, link.label, reply.label, include.label, sort.label);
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
  const list = el('ol', 'yp-ck-list');
  list.setAttribute('aria-label', t('commentKit.comments'));
  const pagination = pager((page) => { activePage = page; render(); });
  tools.append(random, disclosure('commentKit.poll', poll),
    exportControls('comments', context.id, (all) => all ? allComments() : results));
  toolbar.append(filters, actionPopover('commentKit.actions', tools));
  node.append(search.label, toolbar, notice, list, pagination.node);

  let data;
  let activePage = 0;
  let results = [];
  let displayResults = [];
  let query;
  let rows = new Map();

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
      const filtered = filterComments(data.comments, query);
      query.error = filtered.error;
      results = sortComments(filtered.items, sort.node.value);
      displayResults = threadResults(results);
    }
    const page = paginate(displayResults, data.settings.pageSize, activePage);
    activePage = page.page;
    const fragment = document.createDocumentFragment();
    rows = new Map();
    for (const item of page.items) {
      const row = commentRow(context, data, item, query);
      rows.set(item.id, row);
      fragment.append(row);
    }
    replaceCommentRows(list, fragment);
    pagination.update(page.page, page.pages);
    random.disabled = !page.total;
    if (!table.hidden) renderPoll();
    renderStatus();
  }

  function renderStatus() {
    const key = data.commentError ? 'commentKit.loadFailed'
      : query.error ? 'commentKit.regexError'
        : data.loading ? 'commentKit.loading'
          : !results.length ? data.comments.length ? 'commentKit.noResults' : 'commentKit.noComments' : '';
    const text = key ? t(key) : '';
    if (notice.textContent !== text) notice.textContent = text;
    announce(displayResults.length);
  }

  function pick() {
    const match = randomComment(displayResults);
    if (!match) return;
    const page = Math.floor(displayResults.indexOf(match) / data.settings.pageSize);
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
      if (previous?.comments !== next.comments || previous?.commentNodes !== next.commentNodes
          || previous?.duration !== next.duration || previous?.settings.pageSize !== next.settings.pageSize
          || previous?.settings.includeReplies !== next.settings.includeReplies) render(true);
      else if (previous.replyRevision !== next.replyRevision) render();
      else renderStatus();
    },
  };
}
