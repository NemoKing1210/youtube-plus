export function paginate(items, pageSize, page = 0) {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const index = Math.min(Math.max(0, page), pages - 1);
  return { items: items.slice(index * pageSize, (index + 1) * pageSize), page: index, pages, total: items.length };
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

export function threadResults(items) {
  const parents = new Set(items.filter(({ isReply }) => !isReply).map(({ id }) => id));
  return items.filter((item) => !item.isReply || !parents.has(item.parentId));
}
