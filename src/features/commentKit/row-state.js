/**
 * Everything that affects a comment row's markup, captured once when the row
 * is built and compared field by field before a later render. Kept free of DOM
 * imports so it can be unit-tested in Node.
 */

/**
 * Give a freshly extracted comment the object identity of the previous record
 * when nothing about it changed. Row reconciliation compares items by
 * reference, so without this every scan would rebuild every visible row.
 */
export function reuseCommentRecords(previous, next) {
  const byId = new Map(previous.map((item) => [item.id, item]));
  return next.map((item) => {
    const old = byId.get(item.id);
    return old && sameRecord(old, item) ? old : item;
  });
}

function sameRecord(previous, next) {
  const keys = Object.keys(next);
  return keys.length === Object.keys(previous).length
    && keys.every((key) => previous[key] === next[key]);
}

/** Reply arrays are rebuilt on each scan; compare their elements, not the array. */
function sameReplies(previous, next) {
  if (previous === next) return true;
  return Boolean(previous && next)
    && previous.length === next.length
    && previous.every((item, index) => item === next[index]);
}

export function snapshotRowInputs(item, data, query, thread, mode = 'normal') {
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
    loading: Boolean(thread?.loader || thread?.pending),
    // Whether the open thread has a reply control to load from: on the API a
    // token can arrive (or be spent) without any record or node changing.
    replyAction: Boolean(replySourceFor(data, item)),
    filterRevision: data.filterRevision ?? 0,
    translateRevision: data.translateRevision ?? 0,
    showFiltered: Boolean(data.showFiltered),
    likeAccent: Boolean(data.settings.likeAccent),
    likeAccentMax: Number(data.likeAccentMax) || 0,
    mode,
  };
}

/**
 * The controls a row offers are part of its markup, so a change in reply
 * availability has to invalidate the snapshot. `replySource` is supplied by
 * the page (`context.replySource`), and the caller passes it in `data`.
 */
function replySourceFor(data, item) {
  return data.replySource?.(item) || null;
}

/**
 * Allocation-free staleness check: reads the current values and compares them
 * with the snapshot taken when the node was created.
 */
export function rowInputsMatch(snapshot, item, data, query, thread, mode = 'normal') {
  return snapshot.item === item
    && snapshot.queryText === (query?.text ?? '')
    && snapshot.queryRegex === (query?.regex === true)
    && snapshot.commentNode === (data.commentNodes.get(item.id) ?? null)
    && sameReplies(snapshot.replies, data.repliesByParent.get(item.id) ?? null)
    && snapshot.watch === Boolean(data.watch)
    && snapshot.duration === data.duration
    && snapshot.includeReplies === Boolean(data.settings.includeReplies)
    && snapshot.open === Boolean(thread?.open)
    && snapshot.failed === Boolean(thread?.failed)
    && snapshot.loading === Boolean(thread?.loader || thread?.pending)
    && snapshot.replyAction === Boolean(replySourceFor(data, item))
    && snapshot.filterRevision === (data.filterRevision ?? 0)
    && snapshot.translateRevision === (data.translateRevision ?? 0)
    // Reply rows are filtered inside their parent's branch, so a parent that is
    // itself unaffected still has to rebuild when "Show filtered" flips.
    && snapshot.showFiltered === Boolean(data.showFiltered)
    && snapshot.likeAccent === Boolean(data.settings.likeAccent)
    && snapshot.likeAccentMax === (Number(data.likeAccentMax) || 0)
    && snapshot.mode === mode;
}
