import { SEL } from './constants.js';

/**
 * Shared readers for YouTube's comment DOM. They are deliberately tolerant of
 * missing nodes so both the Comment Kit extractor and the native filter can
 * use them against live, partially-rendered YouTube pages.
 */

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** The active comments section, if the page has one yet. */
export function findCommentSection(page) {
  return page?.querySelector?.(SEL.comments) || page?.querySelector?.('ytd-comments') || null;
}

/**
 * Top-level comment items under `root`, in document order. Nested items (a
 * reply renderer inside its parent thread) and hidden subtrees are skipped.
 */
export function commentItems(root) {
  if (!root?.querySelectorAll) return [];
  return [...root.querySelectorAll(SEL.commentItem)].filter((node) => (
    !node.closest?.('[hidden]') && !node.parentElement?.closest?.(SEL.commentItem)
  ));
}

/** The author name shown on a comment item, trimmed. */
export function commentAuthor(node) {
  return cleanText(node?.querySelector?.(SEL.commentAuthor)?.textContent);
}

/** The body text of a comment item, trimmed. */
export function commentText(node) {
  return cleanText(node?.querySelector?.(SEL.commentText)?.textContent);
}

/**
 * True only when YouTube itself marks the author as the channel owner or
 * verified. Conservative by design: an unknown flag reads as false.
 */
export function isPrivilegedComment(node) {
  if (!node || typeof node.querySelector !== 'function') return false;
  if (node.querySelector(SEL.commentAuthorBadge)) return true;
  return node.__data?.authorIsChannelOwner === true
    || node.data?.authorIsChannelOwner === true
    || node.__data?.author?.isCreator === true
    || node.data?.author?.isCreator === true;
}
