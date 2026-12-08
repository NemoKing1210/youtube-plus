// Pure helpers: protobuf continuation-token building and InnerTube page
// parsing. No DOM, no network — the source layer in innertube-source.js
// supplies the requests.
import { parseReplyCount } from '../../core/parse.js';
import { dedupeComments, normalizeComment } from './extract.js';

const varint = (n) => {
  const out = [];
  while (n >= 0x80) { out.push((n & 0x7f) | 0x80); n >>>= 7; }
  out.push(n);
  return out;
};
const lenField = (n, bytes) => [n << 3 | 2, ...varint(bytes.length), ...bytes];
const intField = (n, value) => [n << 3 | 0, ...varint(value)];
const bytesOf = (s) => [...new TextEncoder().encode(s)];

/**
 * The initial watch-comments continuation, built byte-for-byte like the
 * client's own tokens: base64 of
 * `{2: {2: videoId}, 3: 6, 6: {4: {4: videoId, 6: sort, 15: 2}, 8: 'comments-section'}}`.
 * `sort` is 0 for Top and 1 for Newest.
 */
export function continuationToken(videoId, sort = 0) {
  const inner = [...lenField(4, bytesOf(videoId)), ...intField(6, sort), ...intField(15, 2)];
  const outer = [...lenField(2, lenField(2, bytesOf(videoId))), ...intField(3, 6),
    ...lenField(6, [...lenField(4, inner), ...lenField(8, bytesOf('comments-section'))])];
  return btoa(String.fromCharCode(...outer));
}

const URL_PATTERN = /https?:\/\/|www\.|\byoutu\.be\//iu;

/** Native `hasLink` equivalent: the entity payload carries no commandRuns. */
export function looksLikeLink(text) {
  return typeof text === 'string' && URL_PATTERN.test(text);
}

/** `Parent.AbC` -> `Parent`; a top-level id has no parent. */
export function replyParentId(id) {
  return typeof id === 'string' && id.includes('.') ? id.split('.')[0] : '';
}

const unwrapModel = (value) => value?.commentViewModel || value || null;

function readPayloads(json) {
  const payloads = new Map();
  const mutations = json?.frameworkUpdates?.entityBatchUpdate?.mutations;
  if (!Array.isArray(mutations)) return payloads;
  for (const mutation of mutations) {
    if (!mutation?.entityKey || !mutation.payload) continue;
    payloads.set(mutation.entityKey, mutation.payload);
  }
  return payloads;
}

function continuationItems(json) {
  const items = [];
  for (const endpoint of json?.onResponseReceivedEndpoints || []) {
    const command = endpoint?.reloadContinuationItemsCommand || endpoint?.appendContinuationItemsAction;
    if (Array.isArray(command?.continuationItems)) items.push(...command.continuationItems);
  }
  return items;
}

function headerTotal(items) {
  for (const item of items) {
    const runs = item?.commentsHeaderRenderer?.countText?.runs;
    if (!Array.isArray(runs)) continue;
    const text = runs.map((run) => run?.text || '').join('');
    if (text.trim()) return parseReplyCount(text);
  }
  return 0;
}

function nextToken(items) {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const continuation = items[index]?.continuationItemRenderer;
    const token = continuation?.continuationEndpoint?.continuationCommand?.token;
    if (token) return token;
  }
  return '';
}

function replyToken(thread) {
  const replies = thread?.replies?.commentRepliesRenderer;
  return replies?.contents?.[0]?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token
    || replies?.subThreads?.[0]?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token
    || '';
}

function surfaceAvatar(surface) {
  return surface?.avatar?.avatarViewModel?.image?.sources?.[0]?.url || '';
}

function surfaceImage(surface) {
  return surface?.imageAttachmentViewModel?.commentImageAttachmentViewModel
    ?.image?.sources?.[0]?.url || '';
}

function surfacePermalink(surface) {
  return surface?.publishedTimeCommand?.innertubeCommand?.commandMetadata
    ?.webCommandMetadata?.url || '';
}

function authorUrl(entity) {
  return entity?.author?.channelCommand?.innertubeCommand?.commandMetadata
    ?.webCommandMetadata?.url || '';
}

/** Normalize one paired entity/surface into the shared record shape. */
function toRecord(entity, surface, { order, isReply, parentId = '' }) {
  const properties = entity?.properties || {};
  const author = entity?.author || {};
  const toolbar = entity?.toolbar || {};
  const text = properties?.content?.content || '';
  const commentId = properties?.commentId || '';
  const record = normalizeComment({
    id: commentId,
    author: author?.displayName,
    authorUrl: authorUrl(entity),
    avatarUrl: surfaceAvatar(surface) || author?.avatarThumbnailUrl,
    text,
    imageUrl: surfaceImage(surface),
    likeText: toolbar?.likeCountLiked || toolbar?.likeCountNotliked,
    publishedText: properties?.publishedTime,
    replyCount: parseReplyCount(toolbar?.replyCount),
    permalink: surfacePermalink(surface),
    privileged: author?.isCreator === true || author?.isVerified === true
      || Boolean(author?.innerBadgeA11y),
    hasLink: looksLikeLink(text),
    isReply,
    parentId: parentId || replyParentId(commentId),
    order,
  });
  // `normalizeComment` derives the id from the permalink when one exists; the
  // entity id is the authoritative one for token lookups.
  return record && commentId ? { ...record, id: commentId } : record;
}

/**
 * Parse a top-level comments page. A response with neither endpoints nor
 * entity payloads is malformed; a clean empty list is a valid zero-comment
 * page.
 */
export function parsePage(json) {
  if (!json || (!json.onResponseReceivedEndpoints && !json.frameworkUpdates)) {
    return { comments: [], next: '', replyTokens: new Map(), total: 0, malformed: true };
  }
  const payloads = readPayloads(json);
  const items = continuationItems(json);
  const comments = [];
  const replyTokens = new Map();
  let order = 0;
  for (const item of items) {
    const thread = item?.commentThreadRenderer;
    const model = unwrapModel(thread?.commentViewModel);
    if (!model?.commentKey) continue;
    const entity = payloads.get(model.commentKey)?.commentEntityPayload;
    const surface = payloads.get(model.commentSurfaceKey)?.commentSurfaceEntityPayload;
    const record = toRecord(entity, surface, { order, isReply: false });
    if (record) {
      comments.push(record);
      order += 1;
    }
    const token = replyToken(thread);
    if (token && record) replyTokens.set(record.id, token);
  }
  return {
    comments: dedupeComments(comments),
    next: nextToken(items),
    replyTokens,
    total: headerTotal(items),
    malformed: false,
  };
}

/**
 * Parse a reply page: comment view models, with the parent id supplied by the
 * caller when the fetched token belongs to it. The dotted id prefix is the
 * fallback; an id without a dot would otherwise lose its parent.
 */
export function parseReplies(json, parentId = '') {
  if (!json || (!json.onResponseReceivedEndpoints && !json.frameworkUpdates)) {
    return { comments: [], more: '', malformed: true };
  }
  const payloads = readPayloads(json);
  const items = continuationItems(json);
  const comments = [];
  let order = 0;
  for (const item of items) {
    const model = unwrapModel(item?.commentViewModel);
    if (!model?.commentKey) continue;
    const entity = payloads.get(model.commentKey)?.commentEntityPayload;
    const surface = payloads.get(model.commentSurfaceKey)?.commentSurfaceEntityPayload;
    const record = toRecord(entity, surface, { order, isReply: true, parentId });
    if (record) {
      comments.push(record);
      order += 1;
    }
  }
  let more = '';
  for (const item of items) {
    const token = item?.continuationItemRenderer?.button?.buttonRenderer
      ?.command?.continuationCommand?.token;
    if (token) more = token;
  }
  return { comments: dedupeComments(comments), more, malformed: false };
}
