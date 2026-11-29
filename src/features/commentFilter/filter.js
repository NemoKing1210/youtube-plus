import { createDetector, normalizeAuthor } from './detector.js';

/**
 * Module-level configured facade. Everything here is pure and Node-safe; the
 * only write path (`allowAuthor`) lives in `allow.js`.
 */

let config = null;
let action = 'hide';
let revision = 0;
let detector = null;

/** Install a new configuration (a settings apply or a live preview). */
export function configureFilter(cfg) {
  if (JSON.stringify(cfg) === JSON.stringify(config)) return;
  config = JSON.parse(JSON.stringify(cfg));
  detector = createDetector(config);
  action = config.action;
  revision += 1;
}

export function getFilterConfig() {
  return config;
}

export function getFilterAction() {
  return action;
}

export function getFilterRevision() {
  return revision;
}

export function isFilterActive(surface) {
  return config?.enabled === true && config[surface] === true;
}

const emptyResult = () => ({
  ready: true, score: 0, filtered: false, exempt: '', percent: 0, matches: [],
});

function classifyOn(surface, item) {
  if (!isFilterActive(surface)) return emptyResult();
  return detector.classify({
    author: item?.author,
    text: item?.text,
    privileged: item?.privileged,
  });
}

/** Classification for the Comment Kit panel surface. */
export function classifyComment(item) {
  return classifyOn('panel', item);
}

/** Classification for YouTube's own comment items. */
export function classifyNativeComment(item) {
  return classifyOn('native', item);
}

/** Evaluate arbitrary input against a draft config (the settings test box). */
export function previewClassification(cfg, comment, options) {
  const preview = createDetector(cfg);
  return { result: preview.classify(comment, options), customErrors: preview.customErrors };
}

export function filterMode(item, { action = getFilterAction(), showFiltered = false, result } = {}) {
  if (!(result ?? classifyComment(item)).filtered) return 'normal';
  if (action === 'blur') return 'blur';
  if (action === 'mark') return 'mark';
  return showFiltered ? 'mark' : 'hidden';
}

export function nativeMode(result, action) {
  return result?.filtered ? action : 'normal';
}

/**
 * Classify each item once and key the result by id. A panel render asks about
 * the same comments several times (the list, the filtered count, the empty
 * state); passing the map through keeps that at one classification per item
 * even when the detector memo is cold.
 *
 * @param {Array<{id: string}>} items
 * @returns {Map<string, object>}
 */
export function classificationFor(items) {
  const results = new Map();
  if (!isFilterActive('panel')) return results;
  for (const item of items) {
    if (item && !results.has(item.id)) results.set(item.id, classifyComment(item));
  }
  return results;
}

/** Items a panel list should render, dropping replies of hidden parents. */
export function visibleComments(items, { showFiltered = false, results } = {}) {
  if (!isFilterActive('panel')) return items;
  const hidden = new Set();
  for (const item of items) {
    const result = results?.get(item?.id);
    if (filterMode(item, { showFiltered, result }) === 'hidden') hidden.add(item.id);
  }
  return items.filter((item) => (
    !hidden.has(item.id) && !(item.parentId && hidden.has(item.parentId))
  ));
}

/** How many items the current action filters (every filtered item, replies included). */
export function filteredCount(items, { results } = {}) {
  if (!isFilterActive('panel')) return 0;
  let count = 0;
  for (const item of items) {
    if (filterMode(item, { result: results?.get(item?.id) }) !== 'normal') count += 1;
  }
  return count;
}

/** Append `name` to the allowlist unless its normalized form is already there. */
export function withAllowedAuthor(list, name) {
  const authors = Array.isArray(list) ? list : [];
  const display = String(name ?? '').trim().replace(/^@/u, '');
  const normalized = normalizeAuthor(display).normalized;
  if (!normalized) return [...authors];
  if (authors.some((entry) => normalizeAuthor(entry).normalized === normalized)) return [...authors];
  return [...authors, display];
}
