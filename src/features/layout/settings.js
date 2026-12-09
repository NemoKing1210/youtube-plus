import { field } from '../../core/schema.js';
import { t } from '../../i18n/index.js';

export const GRID_COLUMNS = ['auto', '1', '2', '3', '4', '5', '6', '7', '8'];

/** Target width bounds for the `auto` column count, in CSS pixels. */
export const TARGET_WIDTH = { min: 160, max: 640, step: 1 };

const PAGES = ['home', 'subscriptions', 'channel'];

/** True when at least one page lets the grid pick its own column count. */
function hasAutoPage(section) {
  return PAGES.some((page) => section.grid?.[page] === 'auto');
}

const columnOptions = () =>
  GRID_COLUMNS.map((value) => ({
    value,
    label: value === 'auto' ? t('layout.auto') : `${value}`,
  }));

export function layoutFields() {
  return {
    enabled: field.bool(true),
    grid: field.record({
      home: field.enum(GRID_COLUMNS, 'auto'),
      subscriptions: field.enum(GRID_COLUMNS, 'auto'),
      channel: field.enum(GRID_COLUMNS, 'auto'),
      targetWidth: field.int(320, { min: TARGET_WIDTH.min, max: TARGET_WIDTH.max }),
      gutter: field.int(16, { min: 0, max: 64 }),
      itemGap: field.int(8, { min: 0, max: 32 }),
    }),
  };
}

const showGrid = (section) => section.enabled === true;

export function layoutColumnsControl(page, labelKey) {
  return {
    type: 'select',
    featureId: 'layout',
    path: `grid.${page}`,
    labelKey,
    options: columnOptions,
    showIf: showGrid,
  };
}

export function layoutSection() {
  return {
    titleKey: 'layout.title',
    descKey: 'layout.section.gridDesc',
    collapsible: true,
    controls: [
      {
        type: 'switch',
        path: 'enabled',
        labelKey: 'layout.enabled',
        hintKey: 'layout.enabledHint',
      },
      {
        type: 'range',
        path: 'grid.targetWidth',
        labelKey: 'layout.targetWidth',
        hintKey: 'layout.targetWidthHint',
        min: TARGET_WIDTH.min,
        max: TARGET_WIDTH.max,
        step: TARGET_WIDTH.step,
        suffix: 'px',
        showIf: (section) => showGrid(section) && hasAutoPage(section),
      },
      {
        type: 'number',
        path: 'grid.gutter',
        labelKey: 'layout.gutter',
        hintKey: 'layout.gutterHint',
        min: 0,
        max: 64,
        showIf: showGrid,
      },
      {
        type: 'number',
        path: 'grid.itemGap',
        labelKey: 'layout.itemGap',
        hintKey: 'layout.itemGapHint',
        min: 0,
        max: 32,
        showIf: showGrid,
      },
    ].map((control) => ({ ...control, featureId: 'layout' })),
  };
}
