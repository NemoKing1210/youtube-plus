import test from 'node:test';
import assert from 'node:assert/strict';
import {
  columnsFor,
  resolveColumns,
  computeColumns,
  buildLayoutCss,
  contentMaxFor,
} from '../src/features/layout/grid.js';
import {
  GRID_COLUMNS,
  TARGET_WIDTH,
  layoutColumnsControl,
  layoutFields,
  layoutSection,
} from '../src/features/layout/settings.js';
import { normalizeFields } from '../src/core/schema.js';

test('columnsFor targets a thumbnail width and clamps', () => {
  assert.equal(columnsFor(1200, 320, 8), 3);
  assert.equal(columnsFor(1920, 320, 8), 5);
  assert.equal(columnsFor(300, 320, 8), 1);
  assert.equal(columnsFor(4000, TARGET_WIDTH.min, 8), 8);
  assert.equal(columnsFor(NaN, 320, 8), 1);
});

test('resolveColumns uses a fixed setting or auto', () => {
  assert.equal(resolveColumns('1', 1920, 320, 8), 1);
  assert.equal(resolveColumns('4', 1920, 320, 8), 4);
  assert.equal(resolveColumns('auto', 1920, 320, 8), 5);
});

test('the per-page column picker offers every count from 1 to 8', () => {
  const options = layoutColumnsControl('home', 'layout.home').options();
  assert.deepEqual(
    options.map(({ value }) => value),
    GRID_COLUMNS,
  );
  assert.equal(GRID_COLUMNS[0], 'auto');
  assert.deepEqual(GRID_COLUMNS.slice(1), ['1', '2', '3', '4', '5', '6', '7', '8']);
});

test('computeColumns resolves each page independently', () => {
  const cfg = { grid: { home: 'auto', subscriptions: '4', channel: 'auto', targetWidth: 320, itemGap: 8 } };
  assert.deepEqual(
    computeColumns(cfg, { home: 1920, subscriptions: 1200, channel: 900 }),
    { home: 5, subscriptions: 4, channel: 2 },
  );
});

test('computeColumns falls back to a single column on an unmeasured page', () => {
  const cfg = { grid: { home: 'auto', subscriptions: 'auto', channel: 'auto', targetWidth: 320, itemGap: 8 } };
  assert.deepEqual(computeColumns(cfg, { home: 0, subscriptions: 0, channel: 0 }), { home: 1, subscriptions: 1, channel: 1 });
});

test('contentMaxFor turns the target width into the grid cap', () => {
  assert.equal(contentMaxFor(5, 320, 8), 1632);
  assert.equal(contentMaxFor(1, 640, 8), 640);
  assert.equal(contentMaxFor(2, 320, 0), 640);
});

test('buildLayoutCss scopes columns to each page and pins auto widths', () => {
  const cfg = { grid: { home: 'auto', subscriptions: '4', channel: 'auto', targetWidth: 320, itemGap: 8, gutter: 16 }, compact: {} };
  const css = buildLayoutCss(cfg, { home: 5, subscriptions: 4, channel: 3 });
  const ruleFor = (page) => css.split('\n').find((line) => line.includes(`page-subtype="${page}"`));

  assert.match(ruleFor('home'), /--ytd-rich-grid-items-per-row: 5 !important/);
  assert.match(ruleFor('home'), /--ytd-rich-grid-content-max-width: 1632px !important/);
  assert.match(ruleFor('subscriptions'), /--ytd-rich-grid-items-per-row: 4 !important/);
  assert.doesNotMatch(ruleFor('subscriptions'), /content-max-width/);
  assert.match(ruleFor('channels'), /--ytd-rich-grid-items-per-row: 3 !important/);
  assert.match(ruleFor('channels'), /--ytd-rich-grid-content-max-width: 976px !important/);
  assert.match(css, /--ytd-rich-grid-item-margin: 8px !important/);
  assert.match(css, /--ytd-rich-grid-gutter-margin: 16px !important/);
});

test('buildLayoutCss sets a single-column auto grid to its exact width', () => {
  const cfg = { grid: { home: 'auto', subscriptions: 'auto', channel: 'auto', targetWidth: 640, itemGap: 8, gutter: 16 } };
  const css = buildLayoutCss(cfg, { home: 1, subscriptions: 1, channel: 1 });
  assert.match(css, /--ytd-rich-grid-items-per-row: 1 !important/);
  assert.match(css, /--ytd-rich-grid-content-max-width: 640px !important/);
});

test('layout defaults cover the grid only', () => {
  const next = normalizeFields(layoutFields(), {});
  assert.deepEqual(next, {
    enabled: true,
    grid: { home: 'auto', subscriptions: 'auto', channel: 'auto', targetWidth: 320, gutter: 16, itemGap: 8 },
  });
});

test('layout grid values are normalized and clamped', () => {
  const next = normalizeFields(layoutFields(), {
    grid: { home: '4', subscriptions: '99', channel: 'auto', targetWidth: 900, gutter: -5, itemGap: 999 },
  });
  assert.equal(next.grid.home, '4');
  assert.equal(next.grid.subscriptions, 'auto');
  assert.equal(next.grid.channel, 'auto');
  assert.equal(next.grid.targetWidth, TARGET_WIDTH.max);
  assert.equal(next.grid.gutter, 0);
  assert.equal(next.grid.itemGap, 32);
});

test('one and two column pages survive normalization; widths clamp low too', () => {
  const next = normalizeFields(layoutFields(), {
    grid: { home: '1', subscriptions: '2', channel: '3', targetWidth: 100 },
  });
  assert.equal(next.grid.home, '1');
  assert.equal(next.grid.subscriptions, '2');
  assert.equal(next.grid.channel, '3');
  assert.equal(next.grid.targetWidth, TARGET_WIDTH.min);
});

test('target card width is only available with layout enabled and an automatic grid', () => {
  const targetWidth = layoutSection().controls.find(({ path }) => path === 'grid.targetWidth');
  assert.equal(targetWidth.showIf({ enabled: true, grid: { channel: 'auto' } }), true);
  assert.equal(targetWidth.showIf({ enabled: true, grid: { home: '4', subscriptions: '5', channel: '6' } }), false);
  assert.equal(targetWidth.showIf({ enabled: false, grid: { channel: 'auto' } }), false);
});
