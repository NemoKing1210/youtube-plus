/** Pure helpers for the Logs tab: counters, clock format and visibility. */

/** Counts derived from the buffer, so Clear and the cap change them. */
export function summarize(entries = []) {
  const counts = { total: entries.length, error: 0, warn: 0, info: 0, debug: 0 };
  for (const entry of entries) {
    if (entry?.level in counts) counts[entry.level] += 1;
  }
  return counts;
}

const pad = (value, width = 2) => String(value).padStart(width, '0');

/** Local `HH:MM:SS.mmm`. */
export function formatTime(ms) {
  const date = new Date(Number(ms) || 0);
  return [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join(':') + `.${pad(date.getMilliseconds(), 3)}`;
}

/**
 * True when no ancestor is hidden. Panes stay connected after a tab switch,
 * so a logger notification must check visibility, not mere attachment. A
 * detached subtree counts as visible (it has just been rendered).
 */
export function isViewVisible(root) {
  for (let node = root; node; node = node.parentElement) {
    if (node.hidden) return false;
  }
  return true;
}

/** Entries that pass the level set, the area and the text query. */
export function filterEntries(entries, { levels, area = '', query = '' } = {}) {
  const term = String(query ?? '').trim().toLowerCase();
  return entries.filter((entry) => {
    if (levels && !levels.has(entry.level)) return false;
    if (area && entry.area !== area) return false;
    if (term) {
      const haystack = `${entry.message} ${entry.area} ${entry.code ?? ''}`.toLowerCase();
      if (!haystack.includes(term)) return false;
    }
    return true;
  });
}

/** The newest `cap` rows, plus how many older matches were left out. */
export function capEntries(entries, cap = 300) {
  if (entries.length <= cap) return { rows: entries, hidden: 0 };
  return { rows: entries.slice(-cap), hidden: entries.length - cap };
}

/** Unique areas in the buffer, sorted for a stable select. */
export function areaList(entries) {
  return [...new Set(entries.map((entry) => entry.area).filter(Boolean))].sort();
}
