import { Codes, logError } from '../../core/debug.js';
import { getFeatureSettings } from '../../core/settings.js';
import { watchedStore } from '../../core/watched.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { debounce, el } from '../../utils/dom.js';
import { ensureStyle } from '../../utils/style.js';
import { confirmDialog } from '../settings/confirm.js';
import {
  DURATION_MODES,
  PLAYLIST_FILTER_STYLE_ID,
  WATCHED_MODES,
  applyFilters,
  buildPlaylistCss,
  clearFilterMarks,
  filtersActive,
  playlistSurfaceFor,
} from './filter.js';
import { PLAYLIST_ITEM_SELECTOR, readPlaylistItem } from './items.js';
import { removeRow } from './native-remove.js';
import { resetMultiSelect, syncMultiSelect } from './multi-select.js';
import { runRemovals } from './remove-watched.js';
import { formatDuration, summarize } from './summary.js';

/**
 * Playlist filter toolbar and pass.
 *
 * One toolbar above the list carries the search box, the watched select and
 * the length select. It appears only on a full playlist and on the watch-page
 * queue, never on feeds, mixes or channel pages. The pass only marks rows;
 * hiding is done by a generated sheet, so YouTube's own order and index stay
 * intact.
 */

const TOOLBAR_CLASS = 'yp-playlist-filter';
const EMPTY_CLASS = 'yp-playlist-empty';
const PAGE_HOST = 'ytd-playlist-video-list-renderer';
const PANEL_HOST = 'ytd-playlist-panel-renderer';

let cfg = null;
/** Bumped by navigation, teardown and a new run so an old removal stops. */
let removalToken = 0;
const state = {
  query: '',
  watched: 'all',
  duration: 'all',
  listId: null,
  toolbar: null,
  refs: null,
};

function defaultWatched() {
  const value = cfg?.defaultWatched;
  return WATCHED_MODES.includes(value) ? value : 'all';
}

function resetFilters() {
  state.query = '';
  state.watched = defaultWatched();
  state.duration = 'all';
}

function select(labelKey, modes) {
  const prefix = labelKey.replace(/\.label$/u, '');
  const control = el('select', 'yp-playlist-filter__select');
  control.setAttribute('aria-label', t(labelKey));
  for (const mode of modes) {
    const option = el('option', '', t(`${prefix}.${mode}`));
    option.value = mode;
    control.append(option);
  }
  return control;
}

function buildToolbar() {
  const root = el('div', TOOLBAR_CLASS);
  root.setAttribute('role', 'search');
  root.setAttribute('aria-label', t('playlists.title'));

  const search = el('input', 'yp-playlist-filter__search');
  search.type = 'search';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.placeholder = t('playlists.searchPlaceholder');
  search.setAttribute('aria-label', t('playlists.searchPlaceholder'));
  search.addEventListener('input', () => {
    state.query = search.value;
    schedule();
  });

  const watched = select('playlists.watched.label', WATCHED_MODES);
  watched.addEventListener('change', () => {
    state.watched = watched.value;
    schedule();
  });

  const duration = select('playlists.duration.label', DURATION_MODES);
  duration.addEventListener('change', () => {
    state.duration = duration.value;
    schedule();
  });

  const count = el('span', 'yp-playlist-filter__count');
  count.setAttribute('aria-live', 'polite');

  const summary = el('span', 'yp-playlist-filter__summary');
  const remove = el('button', 'yp-playlist-remove');
  remove.type = 'button';
  remove.textContent = t('playlists.removeWatched');
  remove.addEventListener('click', () => {
    void startRemoval();
  });

  root.append(search, watched, duration, summary, count, remove);
  return { root, search, watched, duration, count, summary, remove };
}

function dropToolbar() {
  state.toolbar?.remove();
  state.toolbar = null;
  state.refs = null;
}

function dropEmptyRows() {
  for (const node of document.querySelectorAll(`.${EMPTY_CLASS}`)) node.remove();
}

function ensureToolbar(host) {
  if (state.toolbar?.isConnected && state.toolbar.parentElement === host) return state.refs;
  dropToolbar();
  const refs = buildToolbar();
  host.insertBefore(refs.root, host.firstChild);
  state.toolbar = refs.root;
  state.refs = refs;
  return refs;
}

function syncControls(refs) {
  refs.search.value = state.query;
  refs.search.hidden = cfg?.search === false;
  refs.watched.value = state.watched;
  refs.duration.value = state.duration;
  refs.summary.hidden = cfg?.summary !== true;
  refs.remove.hidden = cfg?.removeWatched !== true;
}

function paintCount(refs, visible, total) {
  refs.count.textContent = total > 0 ? t('playlists.count', { visible, total }) : '';
}

/** Total item count and summed duration of the loaded rows. */
function paintSummary(refs, items) {
  if (cfg?.summary !== true) {
    refs.summary.textContent = '';
    return;
  }
  const { total, known, seconds } = summarize(items);
  if (!total) {
    refs.summary.textContent = '';
    return;
  }
  const count = t('playlists.summary.count', { count: total });
  const duration = known
    ? formatDuration(seconds, {
      hours: t('playlists.summary.hours'),
      minutes: t('playlists.summary.minutes'),
      lessThanMinute: t('playlists.summary.lessThanMinute'),
    })
    : '';
  refs.summary.textContent = duration ? `${count} · ${duration}` : count;
}

function paintEmpty(host, toolbar, visible, total) {
  let node = host.querySelector(`.${EMPTY_CLASS}`);
  if (total === 0 || visible > 0) {
    node?.remove();
    return;
  }
  if (!node) {
    node = el('div', EMPTY_CLASS, t('playlists.noMatch'));
    node.setAttribute('role', 'status');
    toolbar.after(node);
  }
}

function renderSheet(active) {
  const existing = document.getElementById(PLAYLIST_FILTER_STYLE_ID);
  if (!active) {
    existing?.remove();
    return;
  }
  const node = existing || ensureStyle(PLAYLIST_FILTER_STYLE_ID);
  if (node.textContent !== buildPlaylistCss()) node.textContent = buildPlaylistCss();
}

function currentHost() {
  const surface = playlistSurfaceFor(location.pathname, location.search);
  if (!surface) return null;
  return document.querySelector(surface === 'page' ? PAGE_HOST : PANEL_HOST);
}

/**
 * Remove the finished rows through YouTube's own menu, one at a time, after a
 * confirmation that names the exact count. A failure, a navigation or a
 * settings change stops the run and reports the partial result.
 */
async function startRemoval() {
  if (cfg?.removeWatched !== true) return;
  const host = currentHost();
  if (!host) return;
  const token = ++removalToken;
  const snapshot = cfg;
  const nodes = [...(host.querySelectorAll?.(PLAYLIST_ITEM_SELECTOR) || [])];
  const items = nodes.map((node, index) => readPlaylistItem(node, {
    index,
    isWatched: (videoId) => watchedStore.has(videoId),
  }));
  const targets = nodes.filter((node, index) => items[index].watched === true);
  if (!targets.length) return;

  const result = await runRemovals(targets, {
    confirm: (count) => confirmDialog({
      title: t('playlists.remove.title'),
      message: t('playlists.remove.message', { count }),
      confirmLabel: t('playlists.remove.confirm', { count }),
      danger: true,
    }),
    removeOne: (row) => removeRow(row).catch((error) => {
      logError(Codes.PLAYLIST_REMOVE, 'playlist removal failed', { error });
      throw error;
    }),
    isCancelled: () => token !== removalToken || cfg !== snapshot || cfg?.enabled !== true,
    delayMs: 250,
  });

  // A navigation or a settings change owns the page now; stay quiet.
  if (token !== removalToken) return;
  if (!result.confirmed) return;
  if (result.removed === 0) {
    showToast(t('playlists.remove.failed'), { type: 'error' });
  } else if (result.stopped) {
    showToast(
      t('playlists.remove.partial', { removed: result.removed, total: result.total }),
      { type: 'warning' },
    );
  } else {
    showToast(t('playlists.remove.done', { count: result.removed }), { type: 'success' });
  }
  runNow();
}

function teardown() {
  removalToken += 1;
  resetMultiSelect();
  dropToolbar();
  dropEmptyRows();
  document.getElementById(PLAYLIST_FILTER_STYLE_ID)?.remove();
  clearFilterMarks(document);
  state.listId = null;
  resetFilters();
}

function runNow() {
  if (!cfg) return;
  if (!cfg.enabled) {
    teardown();
    return;
  }
  const surface = playlistSurfaceFor(location.pathname, location.search);
  if (!surface) {
    teardown();
    return;
  }

  try {
    const listId = new URLSearchParams(location.search).get('list') || '';
    const key = `${surface}:${listId}`;
    if (key !== state.listId) {
      state.listId = key;
      resetFilters();
      dropToolbar();
    }

    const host = document.querySelector(surface === 'page' ? PAGE_HOST : PANEL_HOST);
    if (!host) {
      // The page is still rendering: drop our UI but keep the saved filters.
      dropToolbar();
      dropEmptyRows();
      renderSheet(false);
      clearFilterMarks(document);
      return;
    }

    const refs = ensureToolbar(host);
    syncControls(refs);
    const filters = { query: state.query, watched: state.watched, duration: state.duration };
    const { total, visible, items } = applyFilters(host, filters, {
      isWatched: (videoId) => watchedStore.has(videoId),
    });
    paintCount(refs, visible, total);
    paintSummary(refs, items);
    refs.remove.disabled = !items.some((item) => item.watched === true);
    paintEmpty(host, refs.root, visible, total);
    renderSheet(filtersActive(filters));
    syncMultiSelect({
      host,
      nodes: [...(host.querySelectorAll?.(PLAYLIST_ITEM_SELECTOR) || [])],
      items,
      cfg,
      refresh: runNow,
    });
  } catch (error) {
    logError(Codes.PLAYLIST_FILTER, 'playlist filtering failed', { error });
  }
}

const schedule = debounce(runNow, 150);

export function applyPlaylistSettings(next) {
  cfg = next;
  resetMultiSelect();
  dropToolbar();
  runNow();
}

export function playlistScan(root) {
  if (!cfg) cfg = getFeatureSettings('playlists');
  if (!cfg?.enabled) return;
  // Only a page with playlist rows is worth a pass; the scan runs on every
  // mutation, so gate before scheduling the debounce.
  if (!root?.querySelector?.(PLAYLIST_ITEM_SELECTOR) && !state.toolbar) return;
  schedule();
}

export function playlistNavigate() {
  removalToken += 1;
  resetMultiSelect();
  runNow();
}

/** Test hook: forget the toolbar and the per-playlist state. */
export function resetPlaylistEngine() {
  state.listId = null;
  state.query = '';
  state.watched = 'all';
  state.duration = 'all';
  dropToolbar();
}
