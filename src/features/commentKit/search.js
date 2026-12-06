import { makeMatcher } from '../../utils/pattern.js';

export { escapeRegex, expensivePattern, makeMatcher } from '../../utils/pattern.js';

export function filterText(items, query = {}, accept = () => true) {
  const { pattern, error } = makeMatcher(query.text, query.regex);
  return { items: items.filter((item) => accept(item) && (!pattern || pattern.test(item.text))), error };
}

export function includesText(value, search) {
  return !search || String(value || '').toLowerCase().includes(search.trim().toLowerCase());
}

export function filterComments(comments, query = {}) {
  return filterText(comments, query, (item) =>
    (query.includeReplies !== false || !item.isReply)
    && includesText(item.author, query.author)
    && (!query.minLikes || item.likeCount >= query.minLikes)
    && (!query.hasGif || item.hasGif)
    && (!query.hasLink || item.hasLink)
    && (!query.hasReply || item.replyCount > 0));
}

/** Comparator for one of the shared comment orders; unknown names use page order. */
export function commentComparator(sort = 'newest') {
  const byOrder = (a, b) => a.order - b.order;
  const compare = {
    newest: byOrder,
    oldest: (a, b) => byOrder(b, a),
    likes: (a, b) => b.likeCount - a.likeCount || byOrder(a, b),
    replies: (a, b) => b.replyCount - a.replyCount || byOrder(a, b),
    author: (a, b) => a.author.localeCompare(b.author) || byOrder(a, b),
  };
  return Object.hasOwn(compare, sort) ? compare[sort] : byOrder;
}

export function sortComments(comments, sort = 'newest') {
  return [...comments].sort(commentComparator(sort));
}

export function randomComment(items, random = Math.random) {
  return items[Math.floor(random() * items.length)] || null;
}

export function tallyOptions(items, labels) {
  const counts = new Map();
  for (const name of labels) {
    const label = name.trim();
    const key = label.toLowerCase();
    if (label && !counts.has(key)) counts.set(key, { label, count: 0 });
  }
  for (const item of items) {
    const vote = counts.get(item.text.trim().toLowerCase());
    if (vote) vote.count++;
  }
  return [...counts.values()];
}
