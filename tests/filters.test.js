import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FILTER_PRESETS,
  FILTER_RANGES,
  filterCss,
  filterValues,
} from '../src/features/player/filters.js';
import { FILTER_STYLE_ID, filterRule } from '../src/features/player/filter-style.js';

const enabled = (extra) => ({ filtersEnabled: true, filterPreset: 'normal', ...extra });

test('a disabled or absent filter choice renders no CSS', () => {
  assert.equal(filterCss(null), '');
  assert.equal(filterCss({}), '');
  assert.equal(filterCss({ filtersEnabled: false, filterPreset: 'vivid' }), '');
  assert.equal(filterCss(enabled({ filterPreset: 'normal' })), '');
  assert.equal(filterCss(enabled({ filterPreset: 'nope' })), '');
});

test('every preset produces its documented filter', () => {
  assert.deepEqual(FILTER_PRESETS.normal, { brightness: 100, contrast: 100, saturation: 100, hue: 0 });
  assert.equal(
    filterCss(enabled({ filterPreset: 'vivid' })),
    'brightness(105%) contrast(112%) saturate(140%) hue-rotate(0deg)',
  );
  assert.equal(
    filterCss(enabled({ filterPreset: 'cinema' })),
    'brightness(96%) contrast(118%) saturate(92%) hue-rotate(-6deg)',
  );
  assert.equal(
    filterCss(enabled({ filterPreset: 'warm' })),
    'brightness(104%) contrast(102%) saturate(110%) hue-rotate(10deg)',
  );
  assert.equal(
    filterCss(enabled({ filterPreset: 'cool' })),
    'brightness(98%) contrast(106%) saturate(95%) hue-rotate(-12deg)',
  );
});

test('custom mode uses the sliders and clamps every value into its range', () => {
  const custom = (values) => filterCss(enabled({ filterPreset: 'custom', ...values }));
  assert.equal(
    custom({ brightness: 120, contrast: 130, saturation: 80, hue: 45 }),
    'brightness(120%) contrast(130%) saturate(80%) hue-rotate(45deg)',
  );
  assert.equal(
    custom({ brightness: 999, contrast: -20, saturation: 500, hue: -999 }),
    'brightness(150%) contrast(50%) saturate(200%) hue-rotate(-180deg)',
  );
  assert.equal(
    custom({ brightness: 120.6, contrast: 99.4, saturation: 5, hue: 21 }),
    'brightness(121%) contrast(99%) saturate(5%) hue-rotate(21deg)',
  );
  assert.equal(
    custom({ brightness: NaN, contrast: undefined, saturation: 'x', hue: null }),
    'brightness(100%) contrast(100%) saturate(100%) hue-rotate(0deg)',
  );
  assert.equal(
    custom({ brightness: '115', contrast: '90', saturation: '50', hue: '-30' }),
    'brightness(115%) contrast(90%) saturate(50%) hue-rotate(-30deg)',
  );
});

test('a preset ignores whatever the custom sliders hold', () => {
  const css = filterCss(enabled({
    filterPreset: 'warm',
    brightness: 50,
    contrast: 50,
    saturation: 0,
    hue: -180,
  }));
  assert.equal(css, 'brightness(104%) contrast(102%) saturate(110%) hue-rotate(10deg)');
});

test('filterValues exposes the resolved numbers for the miniature', () => {
  assert.deepEqual(filterValues(null), { brightness: 100, contrast: 100, saturation: 100, hue: 0 });
  assert.deepEqual(
    filterValues({ filterPreset: 'cinema' }),
    { brightness: 96, contrast: 118, saturation: 92, hue: -6 },
  );
  assert.deepEqual(
    filterValues({ filterPreset: 'custom', brightness: 70, contrast: 80, saturation: 90, hue: 10 }),
    { brightness: 70, contrast: 80, saturation: 90, hue: 10 },
  );
});

test('the ranges describe the sliders and their defaults', () => {
  assert.deepEqual(FILTER_RANGES.brightness, { min: 50, max: 150, default: 100 });
  assert.deepEqual(FILTER_RANGES.contrast, { min: 50, max: 150, default: 100 });
  assert.deepEqual(FILTER_RANGES.saturation, { min: 0, max: 200, default: 100 });
  assert.deepEqual(FILTER_RANGES.hue, { min: -180, max: 180, default: 0 });
});

test('the sheet rule touches the main player video and nothing else', () => {
  assert.equal(FILTER_STYLE_ID, 'yp-player-filter-style');
  assert.equal(
    filterRule(enabled({ filterPreset: 'vivid' })),
    '#movie_player:not(.ad-showing):not(.ad-interrupting) video.html5-main-video{filter:brightness(105%) contrast(112%) saturate(140%) hue-rotate(0deg);}',
  );
  assert.equal(filterRule(enabled({ filterPreset: 'normal' })), '');
  assert.equal(filterRule(null), '');
  // Thumbnails, hover previews and Shorts must never be tinted.
  const rule = filterRule(enabled({ filterPreset: 'cinema' }));
  assert.ok(!rule.includes('ytd-'));
  assert.ok(!rule.includes('shorts'));
  assert.ok(!rule.includes('thumbnail'));
});
