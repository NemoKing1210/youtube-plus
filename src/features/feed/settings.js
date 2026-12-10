import { field } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { createSwitch } from '../settings/controls.js';
import { BUCKETS } from './classify.js';
import { SORT_MODES } from './sort.js';

/**
 * Feed settings. The controls live in the Interface tab (the feed group),
 * because they act on the same cards as the hide rules; the feature still owns
 * its own settings section so normalization and backups stay independent.
 */

export const SORT_OPTIONS = SORT_MODES.map((mode) => ({
  value: mode,
  labelKey: `feed.sort.${mode}`,
}));

export const FILTER_ACTION_OPTIONS = [
  { value: 'hide', labelKey: 'feed.filter.action.hide' },
  { value: 'dim', labelKey: 'feed.filter.action.dim' },
];

export function feedFields() {
  return {
    // Opt-in: sorting and filters must not change the feed until asked for.
    enabled: field.bool(false),
    sortFeed: field.enum(SORT_MODES, 'default'),
    // A record, not a list: the schema has no list defaults, and this shape
    // gives "all three surfaces" by default while still allowing any subset.
    sortSurfaces: field.record({
      home: field.bool(true),
      subscriptions: field.bool(true),
      channel: field.bool(true),
    }),
    // Filters. `filterBuckets` is a list with an empty-string enum default so
    // the generic list normalizer drops unselected buckets.
    hideShorts: field.bool(false),
    filterBuckets: field.list(field.enum(BUCKETS, ''), { maxItems: BUCKETS.length }),
    filterLive: field.bool(false),
    filterUpcoming: field.bool(false),
    minSeconds: field.int(0, { min: 0, max: 86400 }),
    maxSeconds: field.int(0, { min: 0, max: 86400 }),
    filterAction: field.enum(['hide', 'dim'], 'hide'),
  };
}

const showFeed = (section) => section.enabled === true;
const control = (spec) => ({ ...spec, featureId: 'feed' });

/** Three switches bound to one list path (`filterBuckets`). */
function bucketFilter(ctx) {
  const group = el('div', 'yp-subgroup__items');
  for (const bucket of BUCKETS) {
    const { row, input } = createSwitch({
      label: t(`feed.filter.${bucket}`),
      checked: (ctx.draft.feed?.filterBuckets || []).includes(bucket),
      onChange: (on) => {
        const selected = new Set(ctx.draft.feed?.filterBuckets || []);
        if (on) selected.add(bucket);
        else selected.delete(bucket);
        ctx.setPath('filterBuckets', BUCKETS.filter((value) => selected.has(value)));
      },
    });
    // A Reset or an import replaces the draft without rebuilding this custom
    // control, so follow the draft like the declarative controls do.
    ctx.watchDraft((draft) => {
      input.checked = (draft.feed?.filterBuckets || []).includes(bucket);
    });
    group.append(row);
  }
  return group;
}

export function feedSection() {
  return {
    titleKey: 'feed.title',
    descKey: 'feed.sectionDesc',
    collapsible: true,
    showIf: null,
    controls: [
      control({
        type: 'switch',
        path: 'enabled',
        labelKey: 'feed.enabled',
        hintKey: 'feed.enabledHint',
      }),
      control({
        type: 'select',
        path: 'sortFeed',
        labelKey: 'feed.sort.label',
        hintKey: 'feed.sort.hint',
        options: () => SORT_OPTIONS,
        showIf: showFeed,
      }),
      control({
        type: 'group',
        titleKey: 'feed.surfaces.title',
        descKey: 'feed.surfaces.desc',
        showIf: showFeed,
        controls: [
          control({
            type: 'switch',
            path: 'sortSurfaces.home',
            labelKey: 'feed.surface.home',
            showIf: showFeed,
          }),
          control({
            type: 'switch',
            path: 'sortSurfaces.subscriptions',
            labelKey: 'feed.surface.subscriptions',
            showIf: showFeed,
          }),
          control({
            type: 'switch',
            path: 'sortSurfaces.channel',
            labelKey: 'feed.surface.channel',
            showIf: showFeed,
          }),
        ],
      }),
      control({
        type: 'group',
        titleKey: 'feed.filters.title',
        descKey: 'feed.filters.desc',
        showIf: showFeed,
        controls: [
          control({
            type: 'switch',
            path: 'hideShorts',
            labelKey: 'feed.filter.hideShorts',
            hintKey: 'feed.filter.hideShortsHint',
          }),
          control({
            type: 'switch',
            path: 'filterLive',
            labelKey: 'feed.filter.live',
            hintKey: 'feed.filter.liveHint',
          }),
          control({
            type: 'switch',
            path: 'filterUpcoming',
            labelKey: 'feed.filter.upcoming',
            hintKey: 'feed.filter.upcomingHint',
          }),
          control({
            type: 'group',
            titleKey: 'feed.filter.buckets',
            descKey: 'feed.filter.bucketsHint',
            controls: [control({ type: 'custom', render: bucketFilter })],
          }),
          control({
            type: 'number',
            path: 'minSeconds',
            labelKey: 'feed.filter.min',
            hintKey: 'feed.filter.minHint',
            min: 0,
            max: 86400,
            step: 1,
          }),
          control({
            type: 'number',
            path: 'maxSeconds',
            labelKey: 'feed.filter.max',
            hintKey: 'feed.filter.maxHint',
            min: 0,
            max: 86400,
            step: 1,
          }),
          control({
            type: 'select',
            path: 'filterAction',
            labelKey: 'feed.filter.action',
            hintKey: 'feed.filter.actionHint',
            options: () => FILTER_ACTION_OPTIONS,
          }),
        ],
      }),
    ],
  };
}
