import { parseClock } from '../../utils/format.js';

/**
 * Night mode: dimming and a warm blue-light filter, optionally on a schedule.
 *
 * Everything here is pure so the schedule and the overlay values can be tested
 * with a fake clock. Sunset/sunrise is deliberately not offered: it needs
 * geolocation, which is a permission and a privacy cost for a cosmetic
 * feature.
 */

/** `off` applies the layers whenever they are set, `system` follows dark mode. */
export const NIGHT_SCHEDULES = ['off', 'system', 'fixed'];

/** The schema's upper bound; the UI shows it as 100 % but caps at this. */
export const NIGHT_MAX = 80;

/** `HH:MM` → minutes since midnight, or `null` when it is not a clock. */
export const parseTime = parseClock;

/**
 * Whether night mode should be on right now.
 *
 * `off` is handled by the caller (the layers then apply unconditionally);
 * `system` follows the page's dark mode, and `fixed` uses a window that may
 * wrap around midnight. End is exclusive, equal bounds are an empty window,
 * and an invalid time keeps the feature off instead of throwing.
 *
 * @param {{
 *   schedule?: string,
 *   from?: string,
 *   to?: string,
 *   now?: Date,
 *   systemDark?: boolean,
 * }} [options]
 * @returns {boolean}
 */
export function nightActive({ schedule = 'off', from = '', to = '', now = new Date(), systemDark = false } = {}) {
  if (schedule === 'system') return systemDark === true;
  if (schedule !== 'fixed') return false;

  const start = parseTime(from);
  const end = parseTime(to);
  if (start == null || end == null || start === end) return false;

  const date = now instanceof Date ? now : new Date(now);
  const time = date.getTime();
  if (!Number.isFinite(time)) return false;
  const minutes = date.getHours() * 60 + date.getMinutes();
  return start < end
    ? minutes >= start && minutes < end
    : minutes >= start || minutes < end;
}

function clampStrength(value) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number) || number <= 0) return 0;
  return Math.min(NIGHT_MAX, number);
}

/**
 * The overlay layers for the current strengths. A strength of 0 means the
 * layer is off; the dim layer is plain black, and the blue-light layer is a
 * warm amber that `mix-blend-mode: multiply` turns into a colour cast. The
 * filter is capped at half the strength of the dim so 80 % stays usable.
 *
 * @param {{ dim?: number, blueLight?: number }} [section]
 * @returns {{ dim: {color: string, opacity: number}|null, blueLight: {color: string, opacity: number}|null }}
 */
export function nightLayers({ dim = 0, blueLight = 0 } = {}) {
  const dimValue = clampStrength(dim);
  const blueValue = clampStrength(blueLight);
  return {
    dim: dimValue ? { color: '#000000', opacity: dimValue / 100 } : null,
    blueLight: blueValue ? { color: '#ff9d3d', opacity: blueValue / 200 } : null,
  };
}
