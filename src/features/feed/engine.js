import { SEL } from '../../core/constants.js';
import { Codes, logError } from '../../core/debug.js';
import { getFeatureSettings, updateFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { debounce, el } from '../../utils/dom.js';
import { ensureStyle } from '../../utils/style.js';
import { durationOf, viewsOf } from './parse.js';
import {
  FEED_FILTER_STYLE_ID,
  buildFilterCss,
  clearFilterAttributes,
  filterActive,
  filterSurfaceFor,
  syncCardAttributes,
} from './filter.js';
import {
  SORT_MODES,
  feedSurfaceFor,
  isSurfaceEnabled,
  mergeOriginalOrder,
  planOrder,
} from './sort.js';

/**
 * Feed sorting and filtering engine.
 *
 * YouTube renders a feed as a grid whose cards are recycled and appended in
 * batches. The engine records the order YouTube rendered once per container,
 * re-orders only the card nodes in the positions they already occupy (ads,
 * pinned rows and continuation items never move) and restores that order when
 * sorting is off or when the user navigates away. Filters never remove a card:
 * they mark it and one generated sheet hides or dims the marked cards, so
 * continuation and YouTube's own watched styles keep working.
 */

const TOOLBAR_CLASS = 'yp-feed-sort';
const TOOLBAR_SELECT_ID = 'yp-feed-sort';
const CARDS = SEL.feedCard;
const SKIP = [
  SEL.feedAd,
  SEL.feedContinuation,
  'ytd-rich-section-renderer',
  'ytd-rich-item-renderer[is-pinned]',
  '[data-yp-ui]',
].join(', ');

let cfg = null;
/** Containers this pass has seen; WeakMap alone cannot be iterated on disable. */
const containers = new Set();
const originals = new WeakMap();

function currentMode() {
  return cfg?.sortFeed ?? 'default';
}

function isCard(node) {
  return node.nodeType === 1 && node.matches?.(CARDS) && !node.matches?.(SKIP);
}

function cardsOf(container) {
  return [...container.children].filter(isCard);
}

/**
 * Put `ordered` cards into the positions occupied by cards right now. Non-card
 * children keep their place. Returns whether anything moved.
 */
function applyOrder(container, ordered) {
  const slots = cardsOf(container);
  if (!slots.length || slots.length !== ordered.length) return false;
  if (slots.every((slot, index) => slot === ordered[index])) return false;

  const markers = slots.map((slot) => {
    const marker = document.createComment('yp-feed');
    slot.replaceWith(marker);
    return marker;
  });
  for (let i = 0; i < ordered.length; i += 1) markers[i].replaceWith(ordered[i]);
  return true;
}

/** The order YouTube rendered, extended with newly appended cards. */
function savedOrder(container) {
  containers.add(container);
  const current = cardsOf(container);
  const saved = originals.get(container);
  if (!saved) {
    originals.set(container, current);
    return current;
  }
  const merged = mergeOriginalOrder(saved, current);
  originals.set(container, merged);
  return merged;
}

function restore(container) {
  const saved = originals.get(container);
  if (saved) applyOrder(container, saved.filter((node) => node.isConnected));
}

function restoreAll() {
  for (const container of containers) {
    if (container.isConnected) restore(container);
  }
}

function removeToolbars() {
  for (const node of document.querySelectorAll(`.${TOOLBAR_CLASS}`)) node.remove();
}

/** Create, update or remove the generated filter sheet. */
function renderFilterSheet(css) {
  const existing = document.getElementById(FEED_FILTER_STYLE_ID);
  if (!css) {
    existing?.remove();
    return;
  }
  const node = existing || ensureStyle(FEED_FILTER_STYLE_ID);
  if (node.textContent !== css) node.textContent = css;
}

function clearFilterUi() {
  renderFilterSheet('');
  clearFilterAttributes(document);
}

function buildToolbar() {
  const root = el('div', TOOLBAR_CLASS);
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', t('feed.sort.label'));

  const field = el('label', 'yp-feed-sort__field');
  field.append(el('span', 'yp-feed-sort__label', t('feed.sort.label')));

  const control = el('span', 'yp-feed-sort__control');
  const select = el('select', 'yp-feed-sort__select');
  select.id = TOOLBAR_SELECT_ID;
  for (const mode of SORT_MODES) {
    const option = el('option', '', t(`feed.sort.${mode}`));
    option.value = mode;
    option.selected = mode === currentMode();
    select.append(option);
  }
  select.addEventListener('change', () => {
    updateFeatureSettings('feed', { sortFeed: select.value });
  });

  const chevron = el('span', 'yp-feed-sort__chevron');
  chevron.setAttribute('aria-hidden', 'true');
  control.append(select, chevron);
  field.append(control);
  root.append(field);
  return root;
}

function ensureToolbar(grid, before) {
  let root = grid.querySelector(`:scope > .${TOOLBAR_CLASS}`);
  if (!root) {
    root = buildToolbar();
    grid.insertBefore(root, before || grid.firstChild);
  }
  const select = root.querySelector('select');
  if (select && select.value !== currentMode()) select.value = currentMode();
}

function resolveContainer() {
  const scope = document.querySelector(SEL.pageManager) || document;
  const grids = [...scope.querySelectorAll(`${SEL.feedRichGrid}, ${SEL.feedSectionList}`)];
  for (const grid of grids) {
    const contents = grid.querySelector(`:scope > ${SEL.feedContents}`);
    if (contents && isCard(contents.firstElementChild)) {
      return { container: contents, grid };
    }
  }
  return null;
}

function runNow() {
  if (!cfg) return;
  if (!cfg.enabled) {
    restoreAll();
    removeToolbars();
    clearFilterUi();
    return;
  }

  const pathname = location.pathname;
  const sortOn = isSurfaceEnabled(feedSurfaceFor(pathname), cfg.sortSurfaces);
  // Filters also run on search results; sorting stays feed-only.
  const filterOn = filterActive(cfg) && filterSurfaceFor(pathname) != null;
  if (!sortOn && !filterOn) {
    restoreAll();
    removeToolbars();
    clearFilterUi();
    return;
  }

  // Sort first, so the filter marks land on the cards where they finally sit.
  const found = sortOn ? resolveContainer() : null;
  if (found) {
    try {
      ensureToolbar(found.grid, found.container);
      const original = savedOrder(found.container);
      // Apply the target in one step. Restoring YouTube's order in between
      // would mutate the grid on every pass, and the scan that reacts to those
      // mutations would schedule the next pass, re-ordering the cards forever.
      // `planOrder` derives the target from the recorded order alone, so an
      // already-sorted grid is a no-op and the loop stops.
      applyOrder(
        found.container,
        planOrder(original, currentMode(), (node) => ({
          seconds: durationOf(node),
          views: viewsOf(node),
        })),
      );
    } catch (error) {
      logError(Codes.FEED_APPLY, 'feed sorting failed', { error });
    }
  } else {
    restoreAll();
    removeToolbars();
  }

  if (!filterOn) {
    clearFilterUi();
    return;
  }
  try {
    syncCardAttributes(document, cfg);
    renderFilterSheet(buildFilterCss(cfg));
  } catch (error) {
    logError(Codes.FEED_FILTER, 'feed filtering failed', { error });
  }
}

const schedule = debounce(runNow, 150);

export function applyFeedSettings(next) {
  cfg = next;
  runNow();
}

export function feedScan() {
  if (!cfg) cfg = getFeatureSettings('feed');
  if (cfg?.enabled) schedule();
}

export function feedNavigate() {
  restoreAll();
  removeToolbars();
  runNow();
}

/** Test hook: forget the recorded orders between cases. */
export function resetFeedEngine() {
  containers.clear();
}
