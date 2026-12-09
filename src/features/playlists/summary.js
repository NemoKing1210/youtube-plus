/**
 * Playlist summary.
 *
 * The numbers describe the rows YouTube has already rendered; nothing is
 * fetched. Durations that could not be read are counted as items but not as
 * seconds, so the total never invents a length.
 */

/**
 * `1 h 24 min` from a number of seconds. `units` makes the words localizable;
 * the defaults are the compact English form.
 * @param {unknown} seconds
 * @param {{ hours?: string, minutes?: string, lessThanMinute?: string }} [units]
 * @returns {string}
 */
export function formatDuration(seconds, units = {}) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return '';
  const hours = units.hours ?? 'h';
  const minutes = units.minutes ?? 'min';
  const totalMinutes = Math.floor(seconds / 60);
  if (totalMinutes < 1) return units.lessThanMinute ?? `< 1 ${minutes}`;
  const wholeHours = Math.floor(totalMinutes / 60);
  const restMinutes = totalMinutes % 60;
  if (!wholeHours) return `${restMinutes} ${minutes}`;
  if (!restMinutes) return `${wholeHours} ${hours}`;
  return `${wholeHours} ${hours} ${restMinutes} ${minutes}`;
}

/** Total, count of items with a known duration, and their summed seconds. */
export function summarize(items) {
  const list = Array.isArray(items) ? items : [];
  let known = 0;
  let seconds = 0;
  for (const item of list) {
    if (typeof item?.seconds === 'number' && Number.isFinite(item.seconds) && item.seconds >= 0) {
      known += 1;
      seconds += item.seconds;
    }
  }
  return { total: list.length, known, seconds };
}
