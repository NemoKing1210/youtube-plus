import { emit } from '../../core/bus.js';
import { MAX_WATCHED, watchedStore } from '../../core/watched.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { el } from '../../utils/dom.js';
import { formatBytes } from '../../utils/format.js';
import { confirmDialog } from '../settings/confirm.js';
import { createButton, createButtonRow } from '../settings/controls.js';
import { CACHE_HOURS_MAX, clearCache, getCacheUsageStats } from '../translate/cache.js';

/**
 * The Cache tab: everything YouTube Plus keeps on this device, in one place.
 *
 * The feature owns no settings. Each control binds to the feature that does
 * (`featureId`), so the translation TTL and the watched-history switch edit
 * the `translate` and `cards` sections and are saved by the normal panel flow.
 * Both entities share one meter, with a colour and a legend row each, and can
 * be cleared together or separately.
 */

const ENTITIES = [
  { id: 'translate', nameKey: 'cache.translations' },
  { id: 'watched', nameKey: 'cache.watched' },
];

/**
 * The meter model: one row per stored entity plus the total entry count.
 * Translation bytes come from the cache's own usage stats; watched entries
 * are a plain count against `MAX_WATCHED`. A disabled translation cache fills
 * nothing even if old entries are still stored, because they are inert.
 */
export function cacheEntities(draft = {}) {
  const stats = getCacheUsageStats(draft.translate?.cacheHours);
  const watched = watchedStore.size();
  const translations = {
    id: 'translate',
    nameKey: 'cache.translations',
    pct: stats.enabled ? stats.pct : 0,
    count: stats.entryCount,
    value: stats.enabled
      ? t('translate.cacheUsage', {
        used: formatBytes(stats.usedBytes),
        limit: formatBytes(stats.limitBytes),
        count: stats.entryCount,
      })
      : t('translate.cacheOff'),
  };
  const history = {
    id: 'watched',
    nameKey: 'cache.watched',
    pct: Math.min(100, (watched / MAX_WATCHED) * 100),
    count: watched,
    value: t('cache.watchedUsage', { count: watched, max: MAX_WATCHED }),
  };
  return {
    entities: [translations, history],
    total: translations.count + watched,
  };
}

async function confirmClear({ title, message, label }) {
  return confirmDialog({ title, message, confirmLabel: label, danger: true });
}

/** Both entities at once. */
async function clearEverything(ctx) {
  const label = t('cache.clearAll');
  const ok = await confirmClear({ title: label, message: t('cache.clearAllConfirm'), label });
  if (!ok) return;
  clearCache();
  watchedStore.clear();
  emit('watched:changed');
  showToast(t('cache.clearAllDone'), { type: 'success' });
  ctx.refresh();
}

/** The shared meter: one coloured lane per entity, legend below. */
function cacheOverview(ctx) {
  const box = el('div', 'yp-cache');
  const bar = el('div', 'yp-cache__bar');
  bar.setAttribute('aria-hidden', 'true');
  const legend = el('ul', 'yp-cache__legend');
  const fills = new Map();
  const values = new Map();

  for (const { id, nameKey } of ENTITIES) {
    const lane = el('div', 'yp-cache__lane');
    lane.dataset.entity = id;
    const fill = el('span', 'yp-cache__fill');
    lane.append(fill);
    bar.append(lane);
    fills.set(id, fill);

    const item = el('li', 'yp-cache__item');
    item.dataset.entity = id;
    const value = el('span', 'yp-cache__value');
    item.append(el('span', 'yp-cache__dot'), el('span', 'yp-cache__name', t(nameKey)), value);
    legend.append(item);
    values.set(id, value);
  }

  const clearAll = createButton({
    label: t('cache.clearAll'),
    variant: 'danger',
    onClick: () => clearEverything(ctx),
  });
  box.append(bar, legend, createButtonRow(clearAll));

  function paint() {
    const state = cacheEntities(ctx.draft);
    for (const entity of state.entities) {
      fills.get(entity.id).style.inlineSize = `${entity.pct.toFixed(1)}%`;
      values.get(entity.id).textContent = entity.value;
    }
    clearAll.disabled = state.total === 0;
  }

  ctx.watchDraft(paint);
  return box;
}

/** Clear the translation cache alone. */
function translateActions(ctx) {
  const clear = createButton({
    label: t('translate.cacheClear'),
    variant: 'danger',
    onClick: async () => {
      const ok = await confirmClear({
        title: t('translate.cacheClear'),
        message: t('translate.cacheClearConfirm'),
        label: t('translate.cacheClear'),
      });
      if (!ok) return;
      clearCache();
      showToast(t('cache.clearTranslationsDone'), { type: 'success' });
      ctx.refresh();
    },
  });

  ctx.watchDraft((draft) => {
    clear.disabled = getCacheUsageStats(draft.translate?.cacheHours).entryCount === 0;
  });
  return createButtonRow(clear);
}

/** Clear the watched-videos history alone. */
function watchedActions(ctx) {
  const clear = createButton({
    label: t('cards.watched.clear'),
    variant: 'danger',
    onClick: async () => {
      const ok = await confirmClear({
        title: t('cards.watched.clear'),
        message: t('cache.clearWatchedConfirm'),
        label: t('cards.watched.clear'),
      });
      if (!ok) return;
      watchedStore.clear();
      emit('watched:changed');
      showToast(t('cards.watched.cleared'), { type: 'success' });
      ctx.refresh();
    },
  });

  ctx.watchDraft(() => {
    clear.disabled = watchedStore.size() === 0;
  });
  return createButtonRow(clear);
}

export function cacheTab() {
  return {
    id: 'cache',
    titleKey: 'cache.title',
    icon: 'clock',
    sections: [
      {
        titleKey: 'cache.overview',
        descKey: 'cache.overviewDesc',
        open: true,
        collapsible: true,
        controls: [{ type: 'custom', render: (ctx) => cacheOverview(ctx) }],
      },
      {
        titleKey: 'cache.translations',
        descKey: 'translate.cacheDesc',
        collapsible: true,
        controls: [
          {
            type: 'number',
            featureId: 'translate',
            path: 'cacheHours',
            labelKey: 'translate.cacheHours',
            hintKey: 'translate.cacheHoursHint',
            min: 0,
            max: CACHE_HOURS_MAX,
          },
          { type: 'custom', render: (ctx) => translateActions(ctx) },
        ],
      },
      {
        titleKey: 'cache.watched',
        descKey: 'cache.watchedDesc',
        collapsible: true,
        controls: [
          {
            type: 'switch',
            featureId: 'cards',
            path: 'trackWatched',
            labelKey: 'cards.watched.track',
            hintKey: 'cards.watched.trackHint',
          },
          { type: 'custom', render: (ctx) => watchedActions(ctx) },
        ],
      },
    ],
  };
}
