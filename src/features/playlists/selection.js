/**
 * Multi-select state for playlist rows.
 *
 * A row key is its video id plus its page position, so the same video appearing
 * twice stays two selectable rows while a re-render that keeps the order keeps
 * the selection. Everything is pure: the engine owns the DOM and the native
 * clicks.
 */

export function itemKey(item, index = 0) {
  const id = String(item?.videoId ?? '').trim();
  return `${id || 'item'}-${Number(index) || 0}`;
}

export function keysOf(items) {
  return (Array.isArray(items) ? items : []).map((item, index) => itemKey(item, index));
}

export function toggleSelection(selection, key) {
  const next = new Set(selection instanceof Set ? selection : []);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

export function selectAll(items) {
  return new Set(keysOf(items));
}

export function clearSelection() {
  return new Set();
}

export function invertSelection(selection, items) {
  const current = selection instanceof Set ? selection : new Set();
  return new Set(keysOf(items).filter((key) => !current.has(key)));
}

/** Union of the current selection and the inclusive page-order range. */
export function rangeSelection(selection, items, anchorKey, targetKey) {
  const keys = keysOf(items);
  const from = keys.indexOf(anchorKey);
  const to = keys.indexOf(targetKey);
  const next = new Set(selection instanceof Set ? selection : []);
  if (from < 0 || to < 0) return next;
  const start = Math.min(from, to);
  const end = Math.max(from, to);
  for (let index = start; index <= end; index += 1) next.add(keys[index]);
  return next;
}

/**
 * Count and summed duration of the selected rows. `known` is false only when
 * no selected row has a parseable duration, so the bar can omit the total
 * instead of printing "0:00".
 */
export function selectionTotals(items, selection) {
  const current = selection instanceof Set ? selection : new Set();
  let count = 0;
  let seconds = 0;
  let known = false;
  (Array.isArray(items) ? items : []).forEach((item, index) => {
    if (!current.has(itemKey(item, index))) return;
    count += 1;
    if (typeof item?.seconds === 'number' && Number.isFinite(item.seconds)) {
      seconds += item.seconds;
      known = true;
    }
  });
  return { count, seconds, known: known || count === 0 };
}
