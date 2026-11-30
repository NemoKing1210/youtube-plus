/** Replace `{name}` tokens with values from `vars`. */
export function fmt(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(vars, name) ? String(vars[name]) : match,
  );
}

const CLOCK_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/u;

/**
 * `HH:MM` (a `H:MM` hour is accepted) → minutes since midnight, or `null`.
 * Used by the time field and the night schedule, so both read a clock the
 * same way.
 * @param {unknown} value
 * @returns {number|null}
 */
export function parseClock(value) {
  const match = CLOCK_RE.exec(String(value ?? '').trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Minutes since midnight → zero-padded `HH:MM`. */
export function formatClock(minutes) {
  const value = ((Math.round(Number(minutes)) % 1440) + 1440) % 1440;
  const pad = (part) => String(part).padStart(2, '0');
  return `${pad(Math.floor(value / 60))}:${pad(value % 60)}`;
}

/** Canonical `HH:MM`, or `fallback` when the value is not a clock. */
export function normalizeClock(value, fallback = '00:00') {
  const minutes = parseClock(value);
  return minutes == null ? fallback : formatClock(minutes);
}

/** A byte count as `B` / `KB` / `MB`, for storage meters and cache labels. */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
