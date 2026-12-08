import { makeMatcher } from '../../utils/pattern.js';

export { escapeRegex, expensivePattern, makeMatcher } from '../../utils/pattern.js';

export function filterText(items, query = {}, accept = () => true) {
  const { pattern, error } = makeMatcher(query.text, query.regex);
  return { items: items.filter((item) => accept(item) && (!pattern || pattern.test(item.text))), error };
}

/** Match the search text against any of the comment's searchable fields. */
export function matchesText(pattern, ...fields) {
  return !pattern || fields.some((field) => pattern.test(String(field || '')));
}

export function includesText(value, search, needle = search) {
  return !needle || String(value || '').toLowerCase().includes(String(needle).trim().toLowerCase());
}

export function filterComments(comments, query = {}) {
  // The search box looks at both the comment body and the author name, so a
  // nickname finds its comments too. Each field is matched on its own, which
  // keeps anchored patterns such as `^jo$` meaningful.
  const { pattern, error } = makeMatcher(query.text, query.regex);
  // Normalize the author filter once, not once per comment.
  const author = query.author ? String(query.author).trim().toLowerCase() : '';
  const items = comments.filter((item) =>
    (query.includeReplies !== false || !item.isReply)
    && matchesText(pattern, item.text, item.author)
    && includesText(item.author, query.author, author)
    && (!query.minLikes || item.likeCount >= query.minLikes)
    && (!query.hasGif || item.hasGif)
    && (!query.hasLink || item.hasLink)
    && (!query.hasReply || item.replyCount > 0));
  return { items, error };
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
