/**
 * Everything that affects a comment row's markup, captured once when the row
 * is built and compared field by field before a later render. Kept free of DOM
 * imports so it can be unit-tested in Node.
 */

export function snapshotRowInputs(item, data, query, thread) {
  return {
    item,
    queryText: query?.text ?? '',
    queryRegex: query?.regex === true,
    commentNode: data.commentNodes.get(item.id) ?? null,
    replies: data.repliesByParent.get(item.id) ?? null,
    watch: Boolean(data.watch),
    duration: data.duration,
    includeReplies: Boolean(data.settings.includeReplies),
    open: Boolean(thread?.open),
    failed: Boolean(thread?.failed),
    loading: Boolean(thread?.loader),
  };
}

/**
 * Allocation-free staleness check: reads the current values and compares them
 * with the snapshot taken when the node was created.
 */
export function rowInputsMatch(snapshot, item, data, query, thread) {
  return snapshot.item === item
    && snapshot.queryText === (query?.text ?? '')
    && snapshot.queryRegex === (query?.regex === true)
    && snapshot.commentNode === (data.commentNodes.get(item.id) ?? null)
    && snapshot.replies === (data.repliesByParent.get(item.id) ?? null)
    && snapshot.watch === Boolean(data.watch)
    && snapshot.duration === data.duration
    && snapshot.includeReplies === Boolean(data.settings.includeReplies)
    && snapshot.open === Boolean(thread?.open)
    && snapshot.failed === Boolean(thread?.failed)
    && snapshot.loading === Boolean(thread?.loader);
}
