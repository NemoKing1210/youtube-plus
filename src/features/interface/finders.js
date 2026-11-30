import { CARD_ROOTS } from '../cards/selectors.js';
import { isMostRelevantTitle } from './titles.js';

/**
 * Finders for targets that cannot be expressed as a CSS selector. They only
 * report matches; the engine marks them with `data-yp-hide` and hides them.
 */

// The card stylesheet's own root list, so a new card markup is covered here
// the moment the stylesheet learns it.
const ITEM_SELECTOR = CARD_ROOTS.join(', ');
const RESUME_SELECTOR =
  'ytd-thumbnail-overlay-resume-playback-renderer, yt-thumbnail-overlay-progress-bar-view-model';

/**
 * YouTube keeps the previous page's elements in `#page-manager` and hides them.
 * A finder that marks them keeps whole hidden pages alive in the scan pass and
 * can report duplicate matches, so hidden subtrees are skipped.
 */
function hidden(node) {
  return Boolean(node?.closest?.('[hidden]'));
}

/**
 * Videos YouTube remembers a playback position for show a resume overlay on
 * their thumbnail. The opt-in local history adds `data-yp-watched` to finished
 * videos, which YouTube does not mark at all, so both count as watched.
 *
 * @param {ParentNode} root
 * @returns {Element[]}
 */
export function findWatched(root) {
  return [...root.querySelectorAll(ITEM_SELECTOR)].filter(
    (item) =>
      !hidden(item) &&
      (item.hasAttribute?.('data-yp-watched') === true || item.querySelector(RESUME_SELECTOR)),
  );
}

const SHELF_TITLE_SELECTOR =
  '#rich-shelf-header #title, #title-container > #title, .rich-shelf-header #title, #title';

/**
 * The localized "Most relevant" shelf has no stable selector, so match its
 * title text and mark the enclosing section. Several shelves can share one
 * section, so sections are deduplicated in document order.
 *
 * @param {ParentNode} root
 * @returns {Element[]}
 */
export function findMostRelevant(root) {
  const sections = [...root.querySelectorAll('ytd-rich-shelf-renderer')]
    .filter((shelf) => !hidden(shelf) && isMostRelevantTitle(
      shelf.querySelector(SHELF_TITLE_SELECTOR)?.textContent,
    ))
    .map((shelf) => shelf.closest('ytd-rich-section-renderer') || shelf);
  return [...new Set(sections)];
}
