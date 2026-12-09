/**
 * Pure gating and selectors for the two "skip hidden loading" switches.
 *
 * The first suggestions page ships inside the watch document, so no CSS can
 * save it. What can be skipped is YouTube's continuation item: it is the node
 * whose visibility starts the next `/youtubei/v1/next` call. Hiding it (never
 * removing it) means a later trigger cannot request a page nobody can see.
 *
 * Neither switch ever touches the page world. The comment list is only
 * requested when its section becomes visible; hiding the section already stops
 * that in the measured flow, and `skipComments` additionally hides the
 * continuation item so a delayed trigger cannot request it.
 */

export const LOADING_KEYS = ['skipComments', 'skipRelatedPages'];

export const RELATED_CONTINUATION = [
  '#related ytd-continuation-item-renderer',
  '#related yt-continuation-item-renderer',
  'ytd-watch-next-secondary-results-renderer ytd-continuation-item-renderer',
  'ytd-watch-next-secondary-results-renderer yt-continuation-item-renderer',
];

export const COMMENT_CONTINUATION = [
  '#comments ytd-continuation-item-renderer',
  '#comments yt-continuation-item-renderer',
];

function on(cfg, key) {
  return cfg?.enabled === true && cfg?.loading?.[key] === true;
}

/** Only meaningful while the comments block is hidden: showing it must load. */
export function skipComments(cfg) {
  return on(cfg, 'skipComments') && cfg?.watch?.comments === true;
}

export function skipRelatedPages(cfg) {
  return on(cfg, 'skipRelatedPages');
}

/** Continuation selectors to hide, in the order the rules are declared. */
export function loadingSelectors(cfg) {
  const selectors = [];
  if (skipComments(cfg)) selectors.push(...COMMENT_CONTINUATION);
  if (skipRelatedPages(cfg)) selectors.push(...RELATED_CONTINUATION);
  return selectors;
}

/** The generated stylesheet chunk for the enabled switches. */
export function buildLoadingCss(cfg) {
  return loadingSelectors(cfg)
    .map((selector) => `${selector}{display:none!important}`)
    .join('\n');
}
