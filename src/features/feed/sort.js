/**
 * Feed ordering decisions, pure and testable.
 *
 * The DOM engine collects `{ node, seconds, views, index }` items; this module
 * decides their order. `index` is the card's current DOM position, so a tie
 * keeps YouTube's order and the pass stays stable.
 */

export const SORT_MODES = ['default', 'longest', 'shortest', 'views'];

/**
 * Which server-rendered feed a pathname belongs to, or `null`.
 * @param {string} pathname
 * @returns {'home'|'subscriptions'|'channel'|null}
 */
export function feedSurfaceFor(pathname) {
  const raw = String(pathname || '');
  if (!raw) return null;
  const path = raw.replace(/\/+$/u, '') || '/';
  if (path === '/') return 'home';
  if (path === '/feed/subscriptions') return 'subscriptions';
  if (/^\/(?:@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/videos$/u.test(path)) return 'channel';
  return null;
}

/** Whether a surface switch is on; an unknown surface is never enabled. */
export function isSurfaceEnabled(surface, surfaces) {
  return Boolean(surface && surfaces && surfaces[surface] === true);
}

function finite(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function sortKey(mode, item) {
  return finite(mode === 'views' ? item?.views : item?.seconds);
}

/**
 * The order to restore: saved cards that are still on the page, in their saved
 * order, followed by cards YouTube appended since then. A removed card is
 * dropped; a card YouTube re-rendered counts as new and lands at the end.
 * @param {unknown[]|null|undefined} saved
 * @param {unknown[]} current
 */
export function mergeOriginalOrder(saved, current) {
  const list = Array.isArray(saved) ? saved : [];
  const present = new Set(current);
  const kept = list.filter((node) => present.has(node));
  const known = new Set(kept);
  return [...kept, ...current.filter((node) => !known.has(node))];
}

/**
 * The order to put on screen for one mode, derived only from the recorded
 * YouTube order. Applying it is idempotent: an already-sorted grid produces
 * the same target, so a scan cannot keep re-ordering the page.
 * @param {unknown[]} original
 * @param {string} mode
 * @param {(node: unknown) => { seconds: number|null, views: number|null }} read
 */
export function planOrder(original, mode, read) {
  const list = [...original];
  if (!SORT_MODES.includes(mode) || mode === 'default') return list;
  const items = list.map((node, index) => ({ node, ...read(node), index }));
  return sortItems(items, mode).map((item) => item.node);
}

/**
 * Sort items for one mode. The input array is not mutated. An unparsed value
 * always sorts after a parsed one; equal values keep their DOM order.
 *
 * @param {{ node: unknown, seconds: number|null, views: number|null, index: number }[]} items
 * @param {string} mode
 */
export function sortItems(items, mode) {
  const list = [...items];
  if (!SORT_MODES.includes(mode) || mode === 'default') return list;
  return list.sort((a, b) => {
    const left = sortKey(mode, a);
    const right = sortKey(mode, b);
    if (left == null && right == null) return a.index - b.index;
    if (left == null) return 1;
    if (right == null) return -1;
    if (left === right) return a.index - b.index;
    return mode === 'shortest' ? left - right : right - left;
  });
}
