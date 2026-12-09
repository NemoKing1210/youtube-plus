import { PLAYLIST_ITEM_SELECTOR, bucketOfSeconds, readPlaylistItem } from './items.js';

/**
 * Playlist filter rules.
 *
 * Pure decisions plus one reconciliation pass: a non-matching row gets
 * `data-yp-pl-filtered` and a generated sheet hides it. Rows are never
 * removed, so YouTube's own index, playback order and continuation keep
 * working.
 */

export const WATCHED_MODES = ['all', 'unwatched', 'watched'];
export const DURATION_MODES = ['all', 'short', 'medium', 'long'];
export const PLAYLIST_FILTER_STYLE_ID = 'yp-playlist-style';
export const FILTERED_ATTR = 'data-yp-pl-filtered';

/**
 * `'page'` on a full playlist, `'panel'` on the watch-page queue, `null`
 * everywhere else. Mixes (`list=RD…`) are read-only and never filtered.
 */
export function playlistSurfaceFor(pathname, search = '') {
  const raw = String(pathname || '');
  if (!raw) return null;
  const list = new URLSearchParams(String(search || '')).get('list') || '';
  if (list.startsWith('RD')) return null;
  const path = raw.replace(/\/+$/u, '') || '/';
  if (path === '/playlist') return 'page';
  if (path === '/watch' && list) return 'panel';
  return null;
}

export function filtersActive(filters) {
  return (
    Boolean(String(filters?.query || '').trim()) ||
    (filters?.watched || 'all') !== 'all' ||
    (filters?.duration || 'all') !== 'all'
  );
}

/** Whether one normalized item is visible under these filters. */
export function matchesItem(item, filters) {
  const query = String(filters?.query || '').trim().toLowerCase();
  if (query && !String(item?.title || '').toLowerCase().includes(query)) return false;

  const watched = filters?.watched || 'all';
  if (watched === 'watched' && item?.watched !== true) return false;
  if (watched === 'unwatched' && item?.watched === true) return false;

  const duration = filters?.duration || 'all';
  if (duration !== 'all' && bucketOfSeconds(item?.seconds) !== duration) return false;
  return true;
}

export function buildPlaylistCss() {
  return `[${FILTERED_ATTR}]{display:none!important}`;
}

function setFlag(node, hidden) {
  if (hidden) {
    if (node.hasAttribute?.(FILTERED_ATTR)) return false;
    node.setAttribute?.(FILTERED_ATTR, '');
    return true;
  }
  if (!node.hasAttribute?.(FILTERED_ATTR)) return false;
  node.removeAttribute?.(FILTERED_ATTR);
  return true;
}

/**
 * Reconcile every row below `root` with the filters. Returns the total and
 * visible counts and whether any mark changed.
 */
export function applyFilters(root, filters, { isWatched = () => false } = {}) {
  const nodes = [...(root?.querySelectorAll?.(PLAYLIST_ITEM_SELECTOR) || [])];
  const active = filtersActive(filters);
  const items = nodes.map((node, index) => readPlaylistItem(node, { index, isWatched }));
  let visible = 0;
  let changed = false;
  nodes.forEach((node, index) => {
    const match = matchesItem(items[index], filters);
    if (match) visible += 1;
    changed = setFlag(node, active && !match) || changed;
  });
  return { total: nodes.length, visible, changed, items };
}

/** Remove every filter mark below `root`; returns how many went. */
export function clearFilterMarks(root = document) {
  let removed = 0;
  for (const node of root.querySelectorAll?.(`[${FILTERED_ATTR}]`) || []) {
    node.removeAttribute?.(FILTERED_ATTR);
    removed += 1;
  }
  return removed;
}
