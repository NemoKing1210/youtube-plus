import { SEL } from '../../core/constants.js';
import { Codes, logError } from '../../core/debug.js';
import { getFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { debounce, el } from '../../utils/dom.js';
import { ensureStyle } from '../../utils/style.js';
import {
  GROUP_STYLE_ID,
  buildGroupCss,
  clearGroupMarks,
  groupFilterActive,
  syncGroupMarks,
} from './filter.js';
import { groupItems } from './groups.js';
import { readCardChannel } from './identity.js';
import { clearGroupButtons, syncGroupButtons } from './card-groups.js';

/**
 * Subscription-group filtering.
 *
 * A compact selector above the subscriptions grid chooses one group; matching
 * cards are marked `data-yp-group="in"` and the rest `"out"`, and one generated
 * sheet hides the marked-out cards. Nothing is removed, so YouTube's
 * continuation and its own order keep working. The selection depends on the
 * groups that exist; deleting the selected group returns to **All**.
 */

const PATH = '/feed/subscriptions';
const TOOLBAR_CLASS = 'yp-group-filter';
const EMPTY_CLASS = 'yp-group-empty';
const ALL = 'all';

let cfg = null;
const state = { activeId: ALL, toolbar: null, refs: null, signature: '' };

const itemsOf = () => groupItems(cfg?.groups);

function activeGroup() {
  return itemsOf().find((group) => group.id === state.activeId) ?? null;
}

function resolveGrid() {
  const scope = document.querySelector(SEL.pageManager) || document;
  const grids = [...scope.querySelectorAll(`${SEL.feedRichGrid}, ${SEL.feedSectionList}`)];
  for (const grid of grids) {
    const contents = grid.querySelector(`:scope > ${SEL.feedContents}`);
    if (contents?.firstElementChild) return { container: contents, grid };
  }
  return null;
}

function dropToolbar() {
  state.toolbar?.remove();
  state.toolbar = null;
  state.refs = null;
  state.signature = '';
}

function buildToolbar() {
  const root = el('div', TOOLBAR_CLASS);
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', t('organize.filterLabel'));

  const select = el('select', 'yp-group-filter__select');
  select.setAttribute('aria-label', t('organize.filterLabel'));
  select.addEventListener('change', () => {
    state.activeId = select.value;
    runNow();
  });

  const count = el('span', 'yp-group-filter__count');
  count.setAttribute('aria-live', 'polite');
  root.append(select, count);
  return { root, select, count };
}

function syncOptions(refs) {
  const items = itemsOf();
  const signature = items.map((group) => `${group.id}:${group.name}`).join('|');
  if (signature !== state.signature) {
    state.signature = signature;
    refs.select.replaceChildren();
    const all = el('option', '', t('organize.all'));
    all.value = ALL;
    refs.select.append(all);
    for (const group of items) {
      const option = el('option', '', group.name);
      option.value = group.id;
      refs.select.append(option);
    }
  }
  refs.select.value = state.activeId;
}

function ensureToolbar(grid, container) {
  if (state.toolbar?.isConnected && state.toolbar.parentElement === grid) {
    return state.refs;
  }
  dropToolbar();
  const refs = buildToolbar();
  grid.insertBefore(refs.root, container);
  state.toolbar = refs.root;
  state.refs = refs;
  return refs;
}

function paintEmpty(active, visible) {
  const existing = document.querySelector(`.${EMPTY_CLASS}`);
  if (!active || visible > 0) {
    existing?.remove();
    return;
  }
  const node = existing || el('div', EMPTY_CLASS, t('organize.empty'));
  node.setAttribute('role', 'status');
  node.textContent = t('organize.empty');
  state.toolbar?.after(node);
}

function renderSheet(active) {
  const existing = document.getElementById(GROUP_STYLE_ID);
  if (!active) {
    existing?.remove();
    return;
  }
  const node = existing || ensureStyle(GROUP_STYLE_ID);
  const css = buildGroupCss();
  if (node.textContent !== css) node.textContent = css;
}

function teardown() {
  dropToolbar();
  document.querySelector(`.${EMPTY_CLASS}`)?.remove();
  document.getElementById(GROUP_STYLE_ID)?.remove();
  clearGroupMarks(document);
  clearGroupButtons(document);
}

function runNow() {
  if (!cfg) return;
  if (location.pathname !== PATH) {
    teardown();
    return;
  }

  const items = itemsOf();
  if (!items.length) {
    teardown();
    return;
  }

  try {
    const found = resolveGrid();
    if (!found) {
      teardown();
      return;
    }
    const refs = ensureToolbar(found.grid, found.container);
    syncOptions(refs);

    // The selected group may have been deleted or renamed away.
    if (state.activeId !== ALL && !activeGroup()) state.activeId = ALL;
    refs.select.value = state.activeId;

    const active = activeGroup();
    syncGroupButtons(document, cfg);
    if (!active) {
      refs.count.textContent = '';
      clearGroupMarks(document);
      renderSheet(false);
      paintEmpty(null, 0);
      return;
    }
    const { total, visible } = syncGroupMarks(document, active, readCardChannel);
    refs.count.textContent = groupFilterActive(active)
      ? t('organize.count', { visible, total })
      : '';
    renderSheet(groupFilterActive(active));
    paintEmpty(groupFilterActive(active), visible);
  } catch (error) {
    logError(Codes.ORGANIZE_FILTER, 'group filtering failed', { error });
  }
}

const schedule = debounce(runNow, 150);

export function applyOrganizeSettings(next) {
  cfg = next;
  if (state.activeId !== ALL && !itemsOf().some((group) => group.id === state.activeId)) {
    state.activeId = ALL;
  }
  runNow();
}

export function organizeScan(root) {
  if (!cfg) cfg = getFeatureSettings('organize');
  if (!root?.querySelector?.(SEL.feedCard) && !state.toolbar) return;
  schedule();
}

export function organizeNavigate() {
  if (location.pathname !== PATH) state.activeId = ALL;
  teardown();
  runNow();
}

/** Test hook: reset the selection and the mounted UI. */
export function resetOrganizeEngine() {
  state.activeId = ALL;
  teardown();
}
