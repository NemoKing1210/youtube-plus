import {
  LEVELS, clear as clearLog, getConfig, getEntries, getStartedAt, subscribe,
} from '../../core/logger.js';
import { setPath } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { copyText } from '../../utils/clipboard.js';
import { el } from '../../utils/dom.js';
import { downloadText } from '../../utils/download.js';
import { createButton, createNumber, createSelect, createSwitch } from '../settings/controls.js';
import { createSection } from '../settings/renderer.js';
import { getContext } from './context.js';
import { LEVEL_LABELS } from './fields.js';
import { fileName, reportJson, reportText } from './format.js';
import {
  areaList, capEntries, filterEntries, formatTime, isViewVisible, summarize,
} from './view.js';

const ROW_CAP = 300;

function buildHero() {
  const hero = el('section', 'yp-logs__hero');
  const mark = el('span', 'yp-logs__mark');
  mark.append(iconNode('transcript', 26));
  const intro = el('div', 'yp-logs__intro');
  intro.append(
    el('h4', 'yp-logs__hero-title', t('logging.hero.title')),
    el('p', 'yp-logs__hero-hint', t('logging.hero.hint')),
  );
  hero.append(mark, intro);

  const stats = el('div', 'yp-logs__stats');
  const nodes = {};
  for (const [kind, key] of [
    ['total', 'logging.count'],
    ['error', 'logging.errors'],
    ['warn', 'logging.warnings'],
  ]) {
    nodes[kind] = el('div', `yp-logs__stat yp-logs__stat--${kind}`);
    stats.append(nodes[kind]);
  }
  hero.append(stats);

  const values = new Map();
  const rows = el('div', 'yp-logs__context');
  for (const key of [
    'logging.context.version',
    'logging.context.url',
    'logging.context.locale',
    'logging.context.manager',
    'logging.context.started',
  ]) {
    const row = el('div', 'yp-logs__context-row');
    const value = el('span', 'yp-logs__context-value');
    values.set(key, value);
    row.append(el('span', 'yp-logs__context-key', t(key)), value);
    rows.append(row);
  }
  hero.append(rows);

  /** Refresh the live fields; the session start time is fixed. */
  function updateContext() {
    const context = getContext();
    values.get('logging.context.version').textContent = String(context.version ?? '');
    values.get('logging.context.url').textContent = String(context.url ?? '');
    values.get('logging.context.locale').textContent = String(context.locale ?? '');
    values.get('logging.context.manager').textContent = String(context.manager ?? '');
    values.get('logging.context.started').textContent = formatTime(getStartedAt());
  }

  updateContext();

  return {
    hero,
    update(summary) {
      updateContext();
      nodes.total.textContent = t('logging.count', { count: summary.total });
      nodes.error.textContent = t('logging.errors', { count: summary.error });
      nodes.warn.textContent = t('logging.warnings', { count: summary.warn });
    },
  };
}

function buildEntryBody(entry) {
  const box = el('div', 'yp-logs__details');
  box.append(el('span', 'yp-logs__block-label', t('logging.entry.details')));
  const pre = el('pre', 'yp-logs__pre');
  try {
    pre.textContent = JSON.stringify({ message: entry.message, details: entry.details }, null, 2);
  } catch {
    pre.textContent = entry.message;
  }
  box.append(pre);
  if (entry.stack) {
    box.append(el('span', 'yp-logs__block-label', t('logging.entry.stack')));
    const stack = el('pre', 'yp-logs__pre yp-logs__pre--stack');
    stack.textContent = entry.stack;
    box.append(stack);
  }
  return box;
}

function buildRow(entry) {
  const row = el('details', 'yp-logs__entry');
  row.setAttribute('data-yp-level', entry.level);
  row.setAttribute('data-yp-id', String(entry.id));

  const summary = el('summary', 'yp-logs__row');
  summary.append(
    el('span', 'yp-logs__time', formatTime(entry.time)),
    el('span', `yp-logs__level yp-logs__level--${entry.level}`, entry.level.toUpperCase()),
    el('span', 'yp-logs__area', entry.area),
  );
  if (entry.code) summary.append(el('span', 'yp-logs__code', entry.code));
  summary.append(el('span', 'yp-logs__message', entry.message));
  if (entry.repeats > 1) summary.append(el('span', 'yp-logs__repeats', `×${entry.repeats}`));
  row.append(summary);

  let built = false;
  row.addEventListener('toggle', () => {
    if (!row.open || built) return;
    built = true;
    row.append(buildEntryBody(entry));
  });
  return row;
}

export const loggingTab = {
  id: 'logging',
  titleKey: 'logging.title',
  icon: 'transcript',
  prebuild: false,
  render(ctx) {
    const section = ctx.draft[ctx.featureId] || (ctx.draft[ctx.featureId] = {});
    const root = el('div', 'yp-tab yp-logs-tab');
    const hero = buildHero();
    root.append(hero.hero);

    /* Capture ------------------------------------------------------- */
    const capture = createSection(t('logging.section.capture'));
    capture.append(el('p', 'yp-card__desc', t('logging.section.captureDesc')));

    const level = createSelect({
      label: t('logging.level'),
      hint: t('logging.levelHint'),
      options: LEVELS.map((value) => ({ value, label: t(LEVEL_LABELS[value]) })),
      value: section.level,
      onChange: (value) => {
        setPath(section, 'level', value);
        refreshOffState();
        renderAll();
        ctx.onChange?.();
      },
    });
    // `fake-dom`, and some real DOM paths, do not derive a select's value from
    // its selected option.
    level.control.value = section.level;

    const consoleSwitch = createSwitch({
      label: t('logging.console'),
      hint: t('logging.consoleHint'),
      checked: section.console,
      onChange: (value) => {
        setPath(section, 'console', value);
        ctx.onChange?.();
      },
    });

    const limit = createNumber({
      label: t('logging.limit'),
      hint: t('logging.limitHint'),
      value: section.limit,
      min: 100,
      max: 5000,
      step: 100,
      onChange: (value) => {
        setPath(section, 'limit', value);
        ctx.onChange?.();
      },
    });

    capture.append(level.row, consoleSwitch.row, limit.row);
    root.append(capture);

    /* Log card ------------------------------------------------------ */
    const log = createSection(t('logging.section.log'));
    log.append(el('p', 'yp-card__desc', t('logging.section.logDesc')));

    const levels = new Set(LEVELS.filter((value) => value !== 'off'));
    const chips = new Map();
    let areaFilter = '';
    let query = '';

    const toolbar = el('div', 'yp-logs__toolbar');
    const chipRow = el('div', 'yp-logs__chips');
    const allChip = el('button', 'yp-logs__chip yp-logs__chip--all', t('logging.filter.all'));
    allChip.type = 'button';
    allChip.addEventListener('click', () => {
      for (const value of levels.keys()) levels.delete(value);
      for (const value of LEVELS) if (value !== 'off') levels.add(value);
      renderAll();
    });
    chipRow.append(allChip);
    for (const value of LEVELS) {
      if (value === 'off') continue;
      const chip = el('button', 'yp-logs__chip');
      chip.type = 'button';
      chip.setAttribute('data-yp-level', value);
      chip.addEventListener('click', () => {
        if (levels.has(value)) levels.delete(value);
        else levels.add(value);
        renderAll();
      });
      chips.set(value, chip);
      chipRow.append(chip);
    }

    const areaSelect = el('select', 'yp-logs__area-select');
    areaSelect.setAttribute('aria-label', t('logging.filter.allAreas'));
    areaSelect.addEventListener('change', () => {
      areaFilter = areaSelect.value;
      renderAll();
    });

    const search = el('input', 'yp-logs__search-input');
    search.type = 'search';
    search.autocomplete = 'off';
    search.spellcheck = false;
    search.placeholder = t('logging.filter.search');
    search.setAttribute('aria-label', t('logging.filter.search'));
    search.addEventListener('input', () => {
      query = search.value;
      renderAll();
    });

    const follow = el('button', 'yp-logs__follow');
    follow.type = 'button';
    const newChip = el('button', 'yp-logs__new', t('logging.filter.follow'));
    newChip.type = 'button';
    newChip.hidden = true;

    toolbar.append(chipRow, areaSelect, search, follow, newChip);
    log.append(toolbar);

    const showing = el('p', 'yp-logs__showing');
    const scroll = el('div', 'yp-logs__scroll');
    const list = el('div', 'yp-logs__list');
    scroll.append(list);

    const empty = el('div', 'yp-logs__empty');
    const emptyTitle = el('p', 'yp-logs__empty-title');
    const emptyHint = el('p', 'yp-logs__empty-hint');
    empty.append(emptyTitle, emptyHint);

    log.append(showing, scroll, empty);
    root.append(log);

    /* Off state and privacy ----------------------------------------- */
    const off = el('div', 'yp-logs__off');
    off.append(
      el('strong', 'yp-logs__off-title', t('logging.empty.offTitle')),
      el('p', 'yp-logs__off-hint', t('logging.empty.offHint')),
    );
    root.append(off);
    root.append(el('p', 'yp-logs__privacy', t('logging.privacy')));

    /* Footer actions ------------------------------------------------ */
    const actions = el('div', 'yp-logs__actions');
    const anchor = el('a');
    anchor.hidden = true;
    anchor.setAttribute('aria-hidden', 'true');

    const meta = () => ({ context: getContext(), config: getConfig() });
    const filteredEntries = () =>
      filterEntries(getEntries(), { levels, area: areaFilter, query });
    const toast = (key, type) => {
      // The toast module reaches `core/settings` and therefore `$`; importing
      // it lazily keeps this tab module importable before the GM loader runs.
      void import('../../ui/toast.js')
        .then(({ showToast }) => showToast(t(key), { type }))
        .catch(() => {});
    };

    const copyButton = createButton({
      label: t('logging.copy'),
      variant: 'primary',
      onClick: async () => {
        const ok = await copyText(reportText(filteredEntries(), meta()));
        toast(ok ? 'logging.copied' : 'logging.copyFailed', ok ? 'success' : 'error');
      },
    });
    copyButton.setAttribute('data-yp-action', 'copy');

    const copyAllButton = createButton({
      label: t('logging.copyAll'),
      variant: 'tonal',
      onClick: async () => {
        const ok = await copyText(reportText(getEntries(), meta()));
        toast(ok ? 'logging.copied' : 'logging.copyFailed', ok ? 'success' : 'error');
      },
    });
    copyAllButton.setAttribute('data-yp-action', 'copyAll');

    const downloadButton = createButton({
      label: t('logging.download'),
      variant: 'ghost',
      onClick: () => {
        try {
          downloadText(anchor, fileName('txt'), reportText(getEntries(), meta()), 'text/plain');
        } catch {
          /* a failed download never breaks the page */
        }
      },
    });
    downloadButton.setAttribute('data-yp-action', 'download');

    const downloadJsonButton = createButton({
      label: t('logging.downloadJson'),
      variant: 'ghost',
      onClick: () => {
        try {
          downloadText(anchor, fileName('json'), reportJson(getEntries(), meta()), 'application/json');
        } catch {
          /* a failed download never breaks the page */
        }
      },
    });
    downloadJsonButton.setAttribute('data-yp-action', 'downloadJson');

    const clearButton = createButton({
      label: t('logging.clear'),
      variant: 'ghost',
      onClick: () => {
        clearLog();
        renderAll();
        toast('logging.cleared', 'success');
      },
    });
    clearButton.classList.add('yp-btn-ui--danger');
    clearButton.setAttribute('data-yp-action', 'clear');

    actions.append(
      anchor, copyButton, copyAllButton, downloadButton, downloadJsonButton, clearButton,
    );
    root.append(actions);

    /* Behaviour ----------------------------------------------------- */
    let following = true;
    let pausedCount = 0;
    let dirty = false;

    function refreshOffState() {
      off.hidden = section.level !== 'off';
    }

    function syncFollow() {
      follow.textContent = t(following ? 'logging.filter.pause' : 'logging.filter.follow');
      follow.setAttribute('aria-pressed', following ? 'true' : 'false');
    }

    function syncAreas(all) {
      const areas = areaList(all);
      if (areaFilter && !areas.includes(areaFilter)) areaFilter = '';
      for (const child of [...areaSelect.children]) child.remove();
      const allOption = el('option');
      allOption.value = '';
      allOption.textContent = t('logging.filter.allAreas');
      areaSelect.append(allOption);
      for (const area of areas) {
        const option = el('option');
        option.value = area;
        option.textContent = area;
        areaSelect.append(option);
      }
      areaSelect.value = areaFilter;
    }

    function updateChips(summary) {
      for (const [value, chip] of chips) {
        chip.textContent = `${t(LEVEL_LABELS[value])} ${summary[value] ?? 0}`;
        chip.classList.toggle('is-off', !levels.has(value));
        chip.setAttribute('aria-pressed', levels.has(value) ? 'true' : 'false');
      }
      const every = [...chips.keys()].every((value) => levels.has(value));
      allChip.classList.toggle('is-active', every);
    }

    function refreshEmpty(filtered, all) {
      if (filtered.length) {
        empty.hidden = true;
        return;
      }
      empty.hidden = false;
      if (section.level === 'off') {
        emptyTitle.textContent = t('logging.empty.offTitle');
        emptyHint.textContent = t('logging.empty.offHint');
      } else if (all.length) {
        emptyTitle.textContent = t('logging.empty.filtered');
        emptyHint.textContent = '';
      } else {
        emptyTitle.textContent = t('logging.empty.title');
        emptyHint.textContent = t('logging.empty.hint');
      }
    }

    function renderRows(rows) {
      for (const child of [...list.children]) child.remove();
      for (const entry of rows) list.append(buildRow(entry));
    }

    function renderAll() {
      const all = getEntries();
      const summary = summarize(all);
      hero.update(summary);
      updateChips(summary);
      syncAreas(all);

      const filtered = filterEntries(all, { levels, area: areaFilter, query });
      const { rows } = capEntries(filtered, ROW_CAP);
      renderRows(rows);

      showing.hidden = filtered.length === 0;
      showing.textContent = filtered.length
        ? t('logging.showing', { shown: rows.length, total: filtered.length })
        : '';
      refreshEmpty(filtered, all);

      const hasAny = all.length > 0;
      copyButton.disabled = filtered.length === 0;
      copyAllButton.disabled = !hasAny;
      downloadButton.disabled = !hasAny;
      downloadJsonButton.disabled = !hasAny;
      clearButton.disabled = !hasAny;
      if (following && Number.isFinite(scroll.scrollHeight)) {
        scroll.scrollTop = scroll.scrollHeight;
      }
    }

    follow.addEventListener('click', () => {
      following = !following;
      if (following) {
        pausedCount = 0;
        newChip.hidden = true;
        renderAll();
      }
      syncFollow();
    });
    newChip.addEventListener('click', () => {
      following = true;
      pausedCount = 0;
      newChip.hidden = true;
      syncFollow();
      renderAll();
    });
    scroll.addEventListener('scroll', () => {
      if (!Number.isFinite(scroll.scrollHeight)) return;
      following = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight <= 24;
      if (following) {
        pausedCount = 0;
        newChip.hidden = true;
      }
      syncFollow();
    });

    syncFollow();
    refreshOffState();
    renderAll();

    const unsubscribe = subscribe(() => {
      if (!isViewVisible(root)) {
        dirty = true;
        return;
      }
      if (!following) {
        pausedCount += 1;
        newChip.textContent = t('logging.filter.newEntries', { count: pausedCount });
        newChip.hidden = false;
        return;
      }
      renderAll();
    });

    return {
      root,
      onShow() {
        if (!dirty) return;
        dirty = false;
        renderAll();
      },
      dispose() {
        unsubscribe();
      },
    };
  },
};
