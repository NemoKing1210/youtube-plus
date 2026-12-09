/**
 * Whether a toolbar is still mounted beside its target. Both channels
 * toolbars insert before the same section list; checking the parent instead of
 * `nextSibling` keeps one from evicting the other on every scan.
 */

export function sameMount(toolbar, target) {
  if (!toolbar?.isConnected || !target?.parentElement
    || toolbar.parentElement !== target.parentElement) return false;
  if (typeof toolbar.compareDocumentPosition === 'function') {
    // DOCUMENT_POSITION_FOLLOWING: the target comes after the toolbar.
    return Boolean(toolbar.compareDocumentPosition(target) & 4);
  }
  return true;
}
