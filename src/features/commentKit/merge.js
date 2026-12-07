// Pure merge helpers shared by the API and native comment sources: one
// ordered, deduplicated list, a reply index, and an incremental native
// extraction cache. No DOM, no network.

import { indexReplies } from './results.js';

/**
 * Merge incoming records into the existing list, keeping first-seen order and
 * the existing object for an id that is already present. `order` is reassigned
 * by position; records whose order is already right are kept by reference.
 */
export function mergeComments(previous, incoming, { includeReplies = true } = {}) {
  const comments = [];
  const seen = new Set();
  for (const item of previous || []) {
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    comments.push(item);
  }
  let added = 0;
  for (const item of incoming || []) {
    if (!item) continue;
    if (!includeReplies && item.isReply) continue;
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    comments.push(item);
    added += 1;
  }
  return {
    comments: orderComments(comments),
    repliesByParent: threadsOnly(comments),
    added,
  };
}

/**
 * Index replies by parent, but only under parents present in the list: a reply
 * whose top-level parent has not arrived yet belongs to no thread until it
 * does, rather than waiting under an id nothing renders.
 */
function threadsOnly(comments) {
  const ids = new Set(comments.map((comment) => comment.id));
  const threads = indexReplies(comments);
  for (const parentId of threads.keys()) {
    if (!ids.has(parentId)) threads.delete(parentId);
  }
  return threads;
}

/** Assign `order` by position, copying only the records whose order changed. */
export function orderComments(comments) {
  return comments.map((comment, order) => (
    comment.order === order ? comment : { ...comment, order }
  ));
}

/**
 * Incrementally rebuild the native `Map<id, { record, node }>`: a thread whose
 * node is unchanged keeps its entry by reference; a new or replaced node is
 * extracted once; entries whose node is no longer rendered are dropped.
 */
export function mergeThreads(previous, threads, extract) {
  const byNode = new Map();
  for (const entry of previous.values()) byNode.set(entry.node, entry);
  const merged = new Map();
  for (const thread of threads) {
    const entry = byNode.get(thread) || extract(thread);
    if (!entry) continue;
    merged.set(entry.record.id, entry);
  }
  return merged;
}
