import { SEL } from '../../core/constants.js';
import { feedSurfaceFor } from './sort.js';
import { classifyCard } from './classify.js';

/**
 * Feed filters.
 *
 * A card is marked with its kind, bucket and range state; one generated sheet
 * hides or dims the marked values. Nothing is removed from the DOM, so
 * YouTube's own continuation, watched styles and Shorts rules keep working.
 */

export const FEED_FILTER_STYLE_ID = 'yp-feed-filter-style';
export const KIND_ATTR = 'data-yp-feed-kind';
export const BUCKET_ATTR = 'data-yp-feed-bucket';
export const RANGE_ATTR = 'data-yp-feed-range';

/** Search results are filtered too; the sort toolbar stays feed-only. */
export function filterSurfaceFor(pathname) {
  const path = String(pathname || '').replace(/\/+$/u, '');
  if (path === '/results') return 'search';
  return feedSurfaceFor(pathname);
}

export function rangeActive(cfg) {
  return (cfg?.minSeconds ?? 0) > 0 || (cfg?.maxSeconds ?? 0) > 0;
}

export function filterActive(cfg) {
  if (cfg?.enabled !== true) return false;
  return (
    cfg.hideShorts === true ||
    (Array.isArray(cfg.filterBuckets) && cfg.filterBuckets.length > 0) ||
    cfg.filterLive === true ||
    cfg.filterUpcoming === true ||
    rangeActive(cfg)
  );
}

/** Whether this classification is hidden/dimmed by the current filters. */
export function matchesFilter(classification, cfg) {
  if (!filterActive(cfg)) return false;
  const { kind, seconds, bucket } = classification;
  if (cfg.filterLive === true && kind === 'live') return true;
  if (cfg.filterUpcoming === true && (kind === 'upcoming' || kind === 'premiere')) return true;
  if (cfg.hideShorts === true && kind === 'shorts') return true;
  if (bucket !== 'unknown' && (cfg.filterBuckets || []).includes(bucket)) return true;
  if (seconds != null && rangeActive(cfg)) {
    if (cfg.minSeconds > 0 && seconds < cfg.minSeconds) return true;
    if (cfg.maxSeconds > 0 && seconds > cfg.maxSeconds) return true;
  }
  return false;
}

/** The attributes a card carries, or null when filters are off. */
export function cardState(classification, cfg) {
  if (!filterActive(cfg)) return null;
  const { kind, seconds, bucket } = classification;
  const range = rangeActive(cfg) && seconds != null
    ? (cfg.minSeconds > 0 && seconds < cfg.minSeconds) ||
      (cfg.maxSeconds > 0 && seconds > cfg.maxSeconds)
      ? 'out'
      : 'in'
    : null;
  return { kind, bucket, range };
}

export function buildFilterCss(cfg) {
  if (!filterActive(cfg)) return '';
  const selectors = [];
  if (cfg.hideShorts === true) selectors.push(`[${KIND_ATTR}="shorts"]`);
  if (cfg.filterLive === true) selectors.push(`[${KIND_ATTR}="live"]`);
  if (cfg.filterUpcoming === true) {
    selectors.push(`[${KIND_ATTR}="upcoming"]`, `[${KIND_ATTR}="premiere"]`);
  }
  for (const bucket of cfg.filterBuckets || []) selectors.push(`[${BUCKET_ATTR}="${bucket}"]`);
  if (rangeActive(cfg)) selectors.push(`[${RANGE_ATTR}="out"]`);
  if (!selectors.length) return '';
  const declaration = cfg.filterAction === 'dim'
    ? 'opacity:.35!important;filter:grayscale(.7)!important'
    : 'display:none!important';
  return `${selectors.join(',')}{${declaration}}`;
}

function setAttr(node, name, value) {
  if (node.getAttribute?.(name) === value) return false;
  node.setAttribute?.(name, value);
  return true;
}

function removeAttr(node, name) {
  if (!node.hasAttribute?.(name)) return false;
  node.removeAttribute?.(name);
  return true;
}

/** Remove every filter mark below `root`; returns how many attributes went. */
export function clearFilterAttributes(root = document) {
  let removed = 0;
  for (const node of root.querySelectorAll?.(`[${KIND_ATTR}], [${BUCKET_ATTR}], [${RANGE_ATTR}]`) || []) {
    if (removeAttr(node, KIND_ATTR)) removed += 1;
    if (removeAttr(node, BUCKET_ATTR)) removed += 1;
    if (removeAttr(node, RANGE_ATTR)) removed += 1;
  }
  return removed;
}

/**
 * Reconcile the marks below `root` with the current filters. Ads are never
 * marked; a card that no longer matches loses its stale attributes.
 */
export function syncCardAttributes(root, cfg) {
  if (!filterActive(cfg)) {
    return { changed: clearFilterAttributes(root) > 0, matched: 0 };
  }
  let changed = false;
  let matched = 0;
  for (const card of root.querySelectorAll?.(SEL.feedCard) || []) {
    if (card.matches?.(SEL.feedAd)) continue;
    const classification = classifyCard(card);
    const state = cardState(classification, cfg);
    if (!state) continue;
    if (matchesFilter(classification, cfg)) matched += 1;
    changed = setAttr(card, KIND_ATTR, state.kind) || changed;
    changed = setAttr(card, BUCKET_ATTR, state.bucket) || changed;
    if (state.range) changed = setAttr(card, RANGE_ATTR, state.range) || changed;
    else changed = removeAttr(card, RANGE_ATTR) || changed;
  }
  return { changed, matched };
}
