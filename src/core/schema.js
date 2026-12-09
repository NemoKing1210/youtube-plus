/**
 * Declarative settings schema.
 *
 * A feature describes its settings once with these field builders; the same
 * description yields the defaults and the normalizer applied on every load /
 * save / import. Unknown keys are dropped and invalid values fall back to the
 * default, so a stored or imported blob can never put the script into an
 * invalid state.
 */

import { normalizeHex } from '../utils/color.js';
import { normalizeClock } from '../utils/format.js';

export const field = {
  /** @param {boolean} [def] */
  bool: (def = false) => ({ type: 'bool', default: def }),

  /**
   * @param {readonly string[] | (() => readonly string[])} values
   * @param {string} def
   */
  enum: (values, def) => ({ type: 'enum', values, default: def }),

  /** @param {number} def @param {{min?: number, max?: number}} [range] */
  int: (def, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) => ({
    type: 'int',
    default: def,
    min,
    max,
  }),

  string: (def = '', { maxLength = 200 } = {}) => ({
    type: 'string',
    default: def,
    maxLength,
  }),

  /**
   * Opaque colour stored as `#rrggbb`. `#rgb`, bare hex and upper case are
   * accepted and normalized; alpha, `rgb()` and named colours fall back to
   * the default.
   * @param {string} [def]
   */
  color: (def = '#000000') => ({ type: 'color', default: normalizeHex(def, '#000000') }),

  /**
   * A 24-hour clock value stored as `HH:MM` (a `H:MM` hour is accepted and
   * canonicalized). Anything else falls back to the default.
   * @param {string} [def]
   */
  time: (def = '00:00') => ({ type: 'time', default: normalizeClock(def, '00:00') }),

  list: (item, { maxItems = 50 } = {}) => ({
    type: 'list',
    item,
    maxItems,
  }),

  /** Nested object with its own field map. */
  record: (fields) => ({ type: 'record', fields }),

  /**
   * A value with a non-declarative shape. `normalize(raw)` must return a fresh
   * object and is the only path a stored or imported value takes.
   */
  custom: (normalize, def) => ({ type: 'custom', normalize, default: def }),
};

function enumValues(spec) {
  return typeof spec.values === 'function' ? spec.values() : spec.values;
}

/** Default value of one field (deep-cloned). */
export function defaultOf(spec) {
  if (spec.type === 'record') return defaultsOf(spec.fields);
  if (spec.type === 'list') return [];
  if (spec.type === 'custom') return JSON.parse(JSON.stringify(spec.default));
  return Array.isArray(spec.default) ? [...spec.default] : spec.default;
}

/** Default values of a field map. */
export function defaultsOf(fields) {
  const out = {};
  for (const [key, spec] of Object.entries(fields)) out[key] = defaultOf(spec);
  return out;
}

/** Normalize one raw value against its field spec. */
export function normalizeField(spec, raw) {
  switch (spec.type) {
    case 'bool':
      return typeof raw === 'boolean' ? raw : spec.default;
    case 'enum':
      return enumValues(spec).includes(raw) ? raw : spec.default;
    case 'int': {
      // Only a real number is a number. Coercing first would turn `null`, `''`
      // and `[]` into 0 and clamp them to `min`.
      if (typeof raw !== 'number' || !Number.isFinite(raw)) return spec.default;
      const value = Math.round(raw);
      return Math.min(spec.max, Math.max(spec.min, value));
    }
    case 'string': {
      if (typeof raw !== 'string') return spec.default;
      return raw.trim().slice(0, spec.maxLength);
    }
    case 'color':
      return normalizeHex(raw, spec.default);
    case 'time':
      return typeof raw === 'string' ? normalizeClock(raw, spec.default) : spec.default;
    case 'list': {
      if (!Array.isArray(raw)) return [];
      const out = [];
      for (const value of raw) {
        if (out.length >= spec.maxItems) break;
        const item = normalizeField(spec.item, value);
        const empty = item === '' || item == null;
        if (empty || out.includes(item)) continue;
        out.push(item);
      }
      return out;
    }
    case 'record':
      return normalizeFields(spec.fields, raw);
    case 'custom':
      return spec.normalize(raw);
    default:
      return raw;
  }
}

/** Normalize a raw object against a field map (unknown keys are dropped). */
export function normalizeFields(fields, raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [key, spec] of Object.entries(fields)) {
    out[key] = normalizeField(spec, source[key]);
  }
  return out;
}

/** Read a dotted path (`someNested.value`) from an object. */
export function getPath(object, path) {
  let current = object;
  for (const part of String(path).split('.')) {
    if (current == null) return undefined;
    current = current[part];
  }
  return current;
}

/** Write a dotted path, creating intermediate objects when missing. */
export function setPath(object, path, value) {
  const parts = String(path).split('.');
  let current = object;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const part = parts[i];
    if (current[part] == null || typeof current[part] !== 'object') current[part] = {};
    current = current[part];
  }
  current[parts[parts.length - 1]] = value;
  return object;
}
