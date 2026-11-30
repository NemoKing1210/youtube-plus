/**
 * Picture filters.
 *
 * A preset maps to a CSS `filter` chain. `custom` reads the four slider values
 * and everything is clamped and rounded, so a hand-edited or imported settings
 * blob can never produce an invalid rule.
 */

export const FILTER_PRESETS = Object.freeze({
  normal: Object.freeze({ brightness: 100, contrast: 100, saturation: 100, hue: 0 }),
  vivid: Object.freeze({ brightness: 105, contrast: 112, saturation: 140, hue: 0 }),
  cinema: Object.freeze({ brightness: 96, contrast: 118, saturation: 92, hue: -6 }),
  warm: Object.freeze({ brightness: 104, contrast: 102, saturation: 110, hue: 10 }),
  cool: Object.freeze({ brightness: 98, contrast: 106, saturation: 95, hue: -12 }),
  custom: null,
});

export const FILTER_RANGES = Object.freeze({
  brightness: Object.freeze({ min: 50, max: 150, default: 100 }),
  contrast: Object.freeze({ min: 50, max: 150, default: 100 }),
  saturation: Object.freeze({ min: 0, max: 200, default: 100 }),
  hue: Object.freeze({ min: -180, max: 180, default: 0 }),
});

export const FILTER_KEYS = Object.freeze(Object.keys(FILTER_RANGES));

/** Preset ids in the order the settings list them. */
export const FILTER_PRESET_IDS = Object.freeze(Object.keys(FILTER_PRESETS));

/** The preset a config actually uses; anything unknown behaves like `normal`. */
export function resolvePreset(cfg) {
  const preset = cfg?.filterPreset;
  return typeof preset === 'string' && Object.hasOwn(FILTER_PRESETS, preset) ? preset : 'normal';
}

function clampValue(value, range) {
  const number = Number(value);
  if (!Number.isFinite(number)) return range.default;
  return Math.min(range.max, Math.max(range.min, Math.round(number)));
}

/**
 * The four numbers a preset or the sliders resolve to. Always complete, so the
 * settings miniature can apply them without knowing where they came from.
 */
export function filterValues(cfg) {
  const preset = resolvePreset(cfg);
  const source = preset === 'custom' ? cfg : FILTER_PRESETS[preset];
  const values = {};
  for (const key of FILTER_KEYS) values[key] = clampValue(source?.[key], FILTER_RANGES[key]);
  return values;
}

/**
 * The CSS `filter` value, or `''` when the option is off or the picture is
 * already normal (writing nothing is cheaper and leaves no trace).
 */
export function filterCss(cfg) {
  if (cfg?.filtersEnabled !== true) return '';
  if (resolvePreset(cfg) === 'normal') return '';
  const { brightness, contrast, saturation, hue } = filterValues(cfg);
  return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hue}deg)`;
}
