/** A page size of 0 turns pagination off: everything sits on one page. */
export function paginate(items, pageSize, page = 0) {
  if (!(pageSize > 0)) return { items, page: 0, pages: 1, total: items.length };
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const index = Math.min(Math.max(0, page), pages - 1);
  return { items: items.slice(index * pageSize, (index + 1) * pageSize), page: index, pages, total: items.length };
}

/** Page index that contains an item; 0 when pagination is off. */
export function pageForIndex(index, pageSize) {
  return pageSize > 0 ? Math.floor(index / pageSize) : 0;
}

export function actionsFor(item, translate) {
  return { copy: Boolean(item.text), permalink: Boolean(item.permalink), author: Boolean(item.authorUrl), translate: Boolean(translate) };
}

export function indexReplies(items) {
  const threads = new Map();
  for (const item of items) {
    if (!item.isReply || !item.parentId) continue;
    if (!threads.has(item.parentId)) threads.set(item.parentId, []);
    threads.get(item.parentId).push(item);
  }
  return threads;
}

/**
 * The number shown next to a reply toggle. YouTube's own label can count
 * replies that are no longer rendered, so once a thread finished loading and
 * has no more native pages, the replies we actually have are the truth.
 */
export function replyTotal({ reported = 0, loaded = 0, complete = false }) {
  return complete && loaded > 0 ? loaded : Math.max(reported, loaded);
}

/** Long threads still get a readable loading state instead of a wall of rows. */
export const REPLY_SKELETON_LIMIT = 8;

/** Placeholder rows for the replies that are still on their way. */
export function replySkeletonCount(total, loaded) {
  return Math.min(Math.max(1, total - loaded), REPLY_SKELETON_LIMIT);
}

export function threadResults(items) {
  const parents = new Set(items.filter(({ isReply }) => !isReply).map(({ id }) => id));
  return items.filter((item) => !item.isReply || !parents.has(item.parentId));
}
