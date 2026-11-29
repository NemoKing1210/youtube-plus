import { OWN_SELECTOR } from '../../core/constants.js';

/**
 * Whether a MutationObserver batch contains a change the comment list must
 * react to.
 *
 * Only structural changes matter. While YouTube streams comments in it also
 * rewrites lazy avatar `src`, relative timestamps and like counters on every
 * card; watching attributes and character data turned each of those into a
 * full re-extraction of the whole section (measured: 3–8 per batch). Kept free
 * of DOM imports so it can be unit-tested in Node.
 */

const isOwn = (node) => {
  const element = node?.nodeType === 1 ? node : node?.parentElement;
  return Boolean(element?.closest?.(OWN_SELECTOR));
};

export function nativeRelevantChanges(records) {
  for (const { target, type, addedNodes, removedNodes } of records) {
    if (isOwn(target)) continue;
    if (type !== 'childList') continue;
    for (let i = 0; i < addedNodes.length; i += 1) if (!isOwn(addedNodes[i])) return true;
    for (let i = 0; i < removedNodes.length; i += 1) if (!isOwn(removedNodes[i])) return true;
  }
  return false;
}
