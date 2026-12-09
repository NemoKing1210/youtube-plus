/**
 * YouTube keeps old pages in the DOM, so a document-wide channel query can
 * collect cards from a stale page. Every finder uses the active page manager.
 */

export const PAGE_MANAGER = '#page-manager';

export function activePageRoot(doc = document) {
  return doc?.querySelector?.(PAGE_MANAGER) || doc || null;
}
