import { Codes, logError } from '../../core/debug.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { el } from '../../utils/dom.js';
import { confirmDialog } from '../settings/confirm.js';
import { queueRow, removeRow } from './native-remove.js';
import { runRemovals } from './remove-watched.js';
import {
  clearSelection,
  invertSelection,
  itemKey,
  keysOf,
  rangeSelection,
  selectionTotals,
  toggleSelection,
} from './selection.js';
import { formatDuration } from './summary.js';

/**
 * Multi-select on a playlist page and the watch-page queue.
 *
 * Checkboxes and one bar are the only additions; YouTube's own rows and menus
 * stay where they are. Every action is a sequence of native menu clicks, one
 * row at a time, with a confirmation for removal and a stop on navigation,
 * a settings change or the first hard failure.
 */

const BOX_CLASS = 'yp-playlist-select';
const BAR_CLASS = 'yp-playlist-selection';
const BAR_LABEL = 'yp-playlist-selection__totals';
const ACTIVE_ATTR = 'data-yp-selected';

let selected = new Set();
let anchor = null;
let bar = null;
let token = 0;
let latest = null;

export function multiSelectActive(cfg) {
  return cfg?.enabled === true && cfg?.multiSelect === true;
}

let keyBound = false;

/** Escape clears the selection once, for the lifetime of the page. */
export function initMultiSelect() {
  if (keyBound) return;
  keyBound = true;
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || selected.size === 0) return;
    if (!multiSelectActive(latest?.cfg)) return;
    selected = clearSelection();
    anchor = null;
    syncBoxes();
    paintBar();
  });
}

export function selectedKeys() {
  return new Set(selected);
}

export function resetMultiSelect() {
  token += 1;
  selected = clearSelection();
  anchor = null;
  latest = null;
  bar?.remove();
  bar = null;
  for (const label of document.querySelectorAll(`.${BOX_CLASS}`)) label.remove();
  for (const node of document.querySelectorAll(`[${ACTIVE_ATTR}]`)) node.removeAttribute(ACTIVE_ATTR);
}

function durationText(seconds) {
  return formatDuration(seconds, {
    hours: t('playlists.summary.hours'),
    minutes: t('playlists.summary.minutes'),
    lessThanMinute: t('playlists.summary.lessThanMinute'),
  });
}

function paintBar() {
  if (!bar || !latest) return;
  const totals = selectionTotals(latest.items, selected);
  bar.hidden = totals.count === 0;
  latest.nodes.forEach((node, index) => {
    const key = itemKey(latest.items[index], index);
    node.toggleAttribute?.(ACTIVE_ATTR, selected.has(key));
  });
  const label = bar.querySelector(`.${BAR_LABEL}`);
  if (!label) return;
  const count = t('playlists.multi.selected', { count: totals.count });
  label.textContent = totals.count && totals.known && totals.seconds > 0
    ? `${count} · ${durationText(totals.seconds)}`
    : count;
}

function applyBoxes() {
  if (!latest) return;
  latest.nodes.forEach((node, index) => {
    const item = latest.items[index];
    const key = itemKey(item, index);
    let label = node.querySelector?.(`.${BOX_CLASS}`);
    if (!label) {
      label = el('label', BOX_CLASS);
      const input = el('input', `${BOX_CLASS}__box`);
      input.type = 'checkbox';
      label.append(input);
      label.addEventListener('click', (event) => event.stopPropagation());
      input.addEventListener('click', (event) => {
        event.stopPropagation();
        const shift = event.shiftKey === true;
        selected = shift && anchor
          ? rangeSelection(selected, latest?.items ?? [], anchor, key)
          : toggleSelection(selected, key);
        anchor = key;
        syncBoxes();
        paintBar();
      });
      node.insertBefore?.(label, node.firstChild ?? null);
    }
    const input = label.querySelector('input');
    if (input) {
      input.checked = selected.has(key);
      input.setAttribute('aria-label', t('playlists.multi.select', { title: item?.title || '' }));
    }
    label.dataset.key = key;
  });
}

function syncBoxes() {
  if (!latest) return;
  latest.nodes.forEach((node, index) => {
    const input = node.querySelector?.(`.${BOX_CLASS} input`);
    if (input) input.checked = selected.has(itemKey(latest.items[index], index));
  });
}

function ensureBar(host) {
  if (bar?.isConnected && bar.parentElement === host) return bar;
  bar?.remove();
  bar = el('div', BAR_CLASS);
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', t('playlists.multi.title'));
  bar.hidden = true;

  const label = el('span', BAR_LABEL);
  label.setAttribute('aria-live', 'polite');

  const clear = el('button', 'yp-playlist-selection__button', t('playlists.multi.clear'));
  clear.type = 'button';
  clear.addEventListener('click', () => {
    selected = clearSelection();
    anchor = null;
    syncBoxes();
    paintBar();
  });

  const invert = el('button', 'yp-playlist-selection__button', t('playlists.multi.invert'));
  invert.type = 'button';
  invert.addEventListener('click', () => {
    selected = invertSelection(selected, latest?.items ?? []);
    anchor = null;
    syncBoxes();
    paintBar();
  });

  const remove = el('button', 'yp-playlist-selection__button', t('playlists.multi.remove'));
  remove.type = 'button';
  remove.addEventListener('click', () => { void runAction('remove'); });

  const queue = el('button', 'yp-playlist-selection__button', t('playlists.multi.queue'));
  queue.type = 'button';
  queue.addEventListener('click', () => { void runAction('queue'); });

  bar.append(label, clear, invert, remove, queue);
  const toolbar = host.querySelector('.yp-playlist-filter');
  if (toolbar) toolbar.after(bar);
  else host.insertBefore(bar, host.firstChild);
  return bar;
}

function targetsForAction() {
  if (!latest) return [];
  return latest.nodes
    .map((node, index) => ({
      node,
      key: itemKey(latest.items[index], index),
    }))
    .filter((entry) => selected.has(entry.key));
}

async function runAction(kind) {
  const entries = targetsForAction();
  if (!entries.length || !latest) return;
  const runToken = ++token;
  const cfgAtStart = latest.cfg;
  const total = entries.length;

  if (kind === 'remove') {
    const ok = await confirmDialog({
      title: t('playlists.remove.title'),
      message: t('playlists.remove.message', { count: total }),
      confirmLabel: t('playlists.remove.confirm', { count: total }),
      danger: true,
    });
    if (!ok || runToken !== token) return;
  }

  const result = await runRemovals(entries, {
    confirm: () => true,
    removeOne: (entry) => (kind === 'remove' ? removeRow(entry.node) : queueRow(entry.node)).catch((error) => {
      logError(
        kind === 'remove' ? Codes.PLAYLIST_REMOVE : Codes.PLAYLIST_QUEUE,
        `playlist ${kind} failed`,
        { error },
      );
      throw error;
    }),
    isCancelled: () => runToken !== token || !multiSelectActive(cfgAtStart),
    delayMs: 250,
  });

  if (runToken !== token) return;
  selected = clearSelection();
  anchor = null;
  if (!bar || !latest) return;
  paintBar();

  if (kind === 'remove') {
    if (result.removed === 0) showToast(t('playlists.remove.failed'), { type: 'error' });
    else if (result.stopped) {
      showToast(t('playlists.remove.partial', { removed: result.removed, total }), { type: 'warning' });
    } else showToast(t('playlists.remove.done', { count: result.removed }), { type: 'success' });
  } else if (result.removed === 0) {
    showToast(t('playlists.multi.queueFailed'), { type: 'error' });
  } else if (result.stopped) {
    showToast(t('playlists.multi.queuedPartial', { queued: result.removed, total }), { type: 'warning' });
  } else {
    showToast(t('playlists.multi.queued', { count: result.removed }), { type: 'success' });
  }
  latest.refresh?.();
}

/**
 * Reconcile the checkboxes and the bar with the current rows. Called from the
 * engine pass; switching the feature off resets everything.
 */
export function syncMultiSelect({ host, nodes, items, cfg, refresh } = {}) {
  if (!multiSelectActive(cfg) || !host || !Array.isArray(nodes) || !Array.isArray(items)) {
    resetMultiSelect();
    return;
  }
  const keys = new Set(keysOf(items));
  selected = new Set([...selected].filter((key) => keys.has(key)));
  if (anchor && !keys.has(anchor)) anchor = null;
  latest = { host, nodes, items, cfg, refresh };
  applyBoxes();
  ensureBar(host);
  paintBar();
}
