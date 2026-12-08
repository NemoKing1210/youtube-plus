import {
  commentAuthor,
  commentItems,
  commentText,
  findCommentSection,
  isPrivilegedComment,
} from '../../core/comment-dom.js';
import { SEL } from '../../core/constants.js';
import { parseCount, parseReplyCount } from '../../core/parse.js';

const THREAD = 'ytd-comment-thread-renderer, ytd-comment-thread-view-model';
const AVATAR = '#author-thumbnail img, #author-thumbnail-button img';
const VOTES = '#vote-count-middle, #vote-count-left';
const PUBLISHED = '#published-time-text';
// The view-model renderer is what YouTube builds now; the `ytd-` renderers
// stay for pages that still serve the older layout.
const REPLIES = '#replies, ytd-comment-replies-renderer, ytd-comment-replies-view-model, comment-replies-view-model';
const REPLY_COUNT = '#more-replies, #less-replies, #replies #button';
const REPLY_OPEN = '#collapsed-threads button, #collapsed-threads [role="button"], #more-replies button, #more-replies [role="button"]';
const IMAGE_ATTACHMENT = 'ytw-comment-image-attachment-view-model img, yt-gif-view-model img, '
  + 'img[src*=".gif"], img[src*="giphy"], img[src*="tenor"]';
const GIF = 'img[src*=".gif"], img[src*="giphy"], img[src*="tenor"], '
  + 'yt-gif-view-model, ytw-comment-image-attachment-view-model';
const TRANSLATE = '#translate-button';
const ACTION = 'button, [role="button"]';
const CONTINUATION = 'ytd-continuation-item-renderer';
const HEADER = 'ytd-comments-header-renderer, yt-comments-header-renderer, yt-comments-header-view-model';
const HEADER_COUNT = '#count, .count-text';

const ORIGIN = 'https://www.youtube.com';
const AVATAR_HOSTS = new Set(['yt3.ggpht.com', 'yt3.googleusercontent.com']);
// Comment attachments are served from i.ytimg.com (animated WebP GIFs);
// Google photo hosts are accepted for the older comment-image renderers.
const IMAGE_HOSTS = new Set(['i.ytimg.com', 'yt3.ggpht.com', 'yt3.googleusercontent.com', 'lh3.googleusercontent.com']);

export function youtubeUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const url = new URL(raw, ORIGIN);
    return url.protocol === 'https:' && ['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(url.hostname)
      && !url.username && !url.password && !url.port ? url.href : '';
  } catch {
    return '';
  }
}

function youtubeAvatarUrl(raw) {
  if (typeof raw !== 'string' || !raw) return '';
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && AVATAR_HOSTS.has(url.hostname)
      && !url.username && !url.password && !url.port ? url.href : '';
  } catch {
    return '';
  }
}

/** Images inside a comment attachment (GIF/animated WebP) or an empty string. */
export function youtubeCommentImageUrl(raw) {
  if (typeof raw !== 'string' || !raw) return '';
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && IMAGE_HOSTS.has(url.hostname)
      && !url.username && !url.password && !url.port ? url.href : '';
  } catch {
    return '';
  }
}

function nativeImage(node) {
  const images = typeof node?.querySelectorAll === 'function' ? node.querySelectorAll(IMAGE_ATTACHMENT) : [];
  for (const image of images) {
    // The attachment renders a lazy image: the real source may still be pending.
    const url = youtubeCommentImageUrl(image?.getAttribute('src'))
      || youtubeCommentImageUrl(image?.currentSrc);
    if (url) return url;
  }
  return '';
}

function nativeAvatar(node) {
  const image = node.querySelector(AVATAR);
  // The comment model can have the URL before YouTube mounts a lazy image source.
  return youtubeAvatarUrl(image?.getAttribute('src'))
    || youtubeAvatarUrl(image?.currentSrc)
    || youtubeAvatarUrl(node.commentEntity?.author?.avatarThumbnailUrl)
    || youtubeAvatarUrl(node.authorThumbnail?.thumbnails?.[0]?.url);
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function textOf(node, selector) {
  return cleanText(node.querySelector(selector)?.textContent);
}

function hrefOf(node) {
  return node?.getAttribute('href') || node?.querySelector('a[href]')?.getAttribute('href') || '';
}

function hash(value) {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return (result >>> 0).toString(36);
}

export function normalizeComment(raw) {
  const text = cleanText(raw?.text);
  const imageUrl = youtubeCommentImageUrl(raw?.imageUrl);
  // A comment can be a bare image or GIF with no text at all.
  if (!text && !imageUrl) return null;
  const author = cleanText(raw.author);
  const order = Number.isSafeInteger(raw.order) && raw.order >= 0 ? raw.order : 0;
  const permalink = youtubeUrl(raw.permalink);
  const nativeId = permalink && new URL(permalink).searchParams.get('lc');
  return {
    id: nativeId || cleanText(raw.id) || `local-${hash(`${author}\n${text || imageUrl}`)}-${order}`,
    author,
    authorUrl: youtubeUrl(raw.authorUrl),
    avatarUrl: youtubeAvatarUrl(raw.avatarUrl),
    text,
    imageUrl,
    likeCount: parseCount(raw.likeText),
    likeText: cleanText(raw.likeText),
    publishedText: cleanText(raw.publishedText),
    order,
    replyCount: Number.isSafeInteger(raw.replyCount) && raw.replyCount > 0 ? raw.replyCount : 0,
    hasGif: raw.hasGif === true || Boolean(imageUrl),
    hasLink: raw.hasLink === true,
    permalink,
    isReply: raw.isReply === true,
    parentId: raw.isReply === true ? cleanText(raw.parentId) : '',
    privileged: raw.privileged === true,
  };
}

export function dedupeComments(comments) {
  const ids = new Set();
  return comments.filter((comment) => {
    if (!comment || ids.has(comment.id)) return false;
    ids.add(comment.id);
    return true;
  });
}

export function commentSection(page) {
  return findCommentSection(page);
}

/** The total comment count YouTube shows above the list, or 0 when it is unknown. */
export function commentTotal(section) {
  const header = section?.querySelector?.(HEADER) || section;
  const node = header?.querySelector?.(HEADER_COUNT);
  return parseReplyCount(node?.textContent || '');
}

export function extractComments(section, videoId, includeReplies = true) {
  const comments = [];
  const nodes = new Map();
  const parents = new Map();
  if (!section) return { comments, nodes };

  for (const node of commentItems(section)) {
    const replyRoot = node.closest(REPLIES);
    const isReply = Boolean(replyRoot);
    if (isReply && !includeReplies) continue;
    const body = node.querySelector(SEL.commentText);
    const imageUrl = nativeImage(node);
    if (!body && !imageUrl) continue;
    const thread = (replyRoot || node).closest(THREAD);
    const published = node.querySelector(PUBLISHED);
    const permalink = hrefOf(published);
    const linkedVideo = youtubeUrl(permalink) && new URL(permalink, ORIGIN).searchParams.get('v');
    if (videoId && linkedVideo && linkedVideo !== videoId) continue;
    const replyLabel = !isReply && thread ? textOf(thread, REPLY_COUNT) : '';
    const loadedReplies = !isReply && thread ? thread.querySelectorAll(`#replies :is(${SEL.commentItem})`).length : 0;
    const item = normalizeComment({
      author: commentAuthor(node),
      authorUrl: hrefOf(node.querySelector(SEL.commentAuthor)),
      avatarUrl: nativeAvatar(node),
      text: commentText(node),
      imageUrl,
      likeText: textOf(node, VOTES),
      publishedText: published?.textContent,
      order: comments.length,
      replyCount: Math.max(loadedReplies, parseReplyCount(replyLabel)),
      hasGif: Boolean(node.querySelector(GIF)),
      hasLink: Boolean(body?.querySelector('a[href]')),
      permalink,
      isReply,
      parentId: isReply ? parents.get(thread) : '',
      privileged: isPrivilegedComment(node),
    });
    if (!item || nodes.has(item.id)) continue;
    if (!isReply && thread) parents.set(thread, item.id);
    nodes.set(item.id, node);
    comments.push(item);
  }
  return { comments, nodes };
}

export function nativeTranslate(node) {
  const renderer = node?.isConnected ? node.querySelector(TRANSLATE) : null;
  const action = renderer?.querySelector('button') || (renderer?.matches(ACTION) ? renderer : renderer?.querySelector(ACTION));
  return action && !action.closest('[hidden], [aria-disabled="true"]') && !action.disabled ? action : null;
}

export function nativeReplyTarget(node) {
  const thread = node?.isConnected && node.closest(THREAD);
  const root = thread && thread.querySelector(REPLIES);
  if (!root) return null;
  const usable = (item) => item.closest(THREAD) === thread && item.getClientRects().length && !item.disabled
    && !item.closest('[hidden], [aria-disabled="true"]');
  const open = [...root.querySelectorAll(REPLY_OPEN)].find(usable);
  if (open) return open;
  const continuation = [...root.querySelectorAll(CONTINUATION)].find(usable);
  return continuation && ([...continuation.querySelectorAll(ACTION)].find(usable) || continuation);
}

export function commentLoadNode(section, hasComments) {
  // The continuation renderer is the page's own "load more": prefer the last
  // one outside replies. A section that has not rendered its list yet is
  // itself the target, so the first batch scrolls it into view.
  const continuation = Array.from(section.querySelectorAll(CONTINUATION))
    .findLast((node) => !node.closest(REPLIES) && !node.closest('[hidden]'));
  return continuation || (hasComments ? null : section);
}
