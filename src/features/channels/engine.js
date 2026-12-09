import { Codes, logError } from '../../core/debug.js';
import { getFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { debounce, el } from '../../utils/dom.js';
import { downloadText } from '../../utils/download.js';
import { CHANNEL_CARD, collectChannels } from './collect.js';
import { serializeSubscriptions, subscriptionsFilename } from './export.js';
import { loadAllChannels } from './load-all.js';
import { sameMount } from './mount.js';
import {
  applyChannelNotifySettings,
  channelNotifyNavigate,
  channelNotifyScan,
  resetChannelNotify,
} from './notify.js';
import {
  applyChannelStatusSettings,
  channelStatusNavigate,
  channelStatusScan,
  resetChannelStatus,
} from './status.js';
import { activePageRoot } from './scope.js';

/**
 * Subscription export on the channels page.
 *
 * The toolbar sits above YouTube's list, never inside it. Pressing Export
 * clicks the page's own continuation until the list is complete (or the cap or
 * Stop is reached), then writes the collected channels to a local file. Nothing
 * is uploaded and no YouTube action is invoked.
 */

const PATH = '/feed/channels';
const TOOLBAR_CLASS = 'yp-channels-export';

let cfg = null;
const state = {
  toolbar: null,
  refs: null,
  loading: false,
  cancelled: false,
  loaded: 0,
  cap: 0,
};
let anchor = null;

function onChannelsPage() {
  return location.pathname === PATH;
}

/** The node the toolbar is inserted before: the list, else the first card. */
function findAnchor() {
  const scope = activePageRoot();
  const list = scope?.querySelector?.('ytd-browse[page-subtype="channels"] ytd-section-list-renderer')
    || scope?.querySelector?.('ytd-section-list-renderer');
  if (list) return list;
  const card = scope?.querySelector?.(CHANNEL_CARD);
  return card?.closest?.('ytd-rich-item-renderer') || card || null;
}

function dropToolbar() {
  state.toolbar?.remove();
  state.toolbar = null;
  state.refs = null;
}

function paintToolbar() {
  const refs = state.refs;
  if (!refs) return;
  refs.export.disabled = state.loading;
  refs.stop.hidden = !state.loading;
  refs.stop.disabled = false;
  refs.progress.hidden = !state.loading;
  if (state.loading) {
    refs.progress.textContent = t('channels.progress', {
      count: state.loaded,
      cap: state.cap,
    });
  }
}

function setProgress(count) {
  state.loaded = count;
  paintToolbar();
}

function buildToolbar() {
  const root = el('div', TOOLBAR_CLASS);
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', t('channels.exportTitle'));

  const exportButton = el('button', 'yp-channels-export__button');
  exportButton.type = 'button';
  exportButton.textContent = t('channels.export');
  exportButton.addEventListener('click', () => {
    void exportSubscriptions();
  });

  const progress = el('span', 'yp-channels-export__progress');
  progress.setAttribute('aria-live', 'polite');
  progress.hidden = true;

  const stop = el('button', 'yp-channels-export__stop');
  stop.type = 'button';
  stop.textContent = t('channels.stop');
  stop.hidden = true;
  stop.addEventListener('click', () => {
    state.cancelled = true;
    stop.disabled = true;
  });

  if (!anchor) {
    anchor = el('a');
    anchor.hidden = true;
    document.body.append(anchor);
  }
  root.append(exportButton, progress, stop);
  return { root, export: exportButton, progress, stop };
}

function ensureToolbar() {
  const target = findAnchor();
  if (!target?.parentElement) return null;
  if (sameMount(state.toolbar, target)) return state.refs;
  dropToolbar();
  const refs = buildToolbar();
  target.parentElement.insertBefore(refs.root, target);
  state.toolbar = refs.root;
  state.refs = refs;
  paintToolbar();
  return refs;
}

function runNow() {
  if (!onChannelsPage() || !activePageRoot()?.querySelector?.(CHANNEL_CARD)) {
    dropToolbar();
    return;
  }
  ensureToolbar();
}

/**
 * Export every loaded channel. Safe to call from the Backup tab: without the
 * channels page in front of the user it explains where the list lives instead
 * of pretending there is something to download.
 */
export async function exportSubscriptions() {
  if (state.loading) return;
  if (!onChannelsPage() || !activePageRoot()?.querySelector?.(CHANNEL_CARD)) {
    showToast(t('channels.openPage'), { type: 'warning' });
    return;
  }

  const settings = getFeatureSettings('channels') || {};
  const format = settings.exportFormat === 'json' ? 'json' : 'csv';
  const cap = settings.exportCap;
  ensureToolbar();
  state.loading = true;
  state.cancelled = false;
  state.cap = cap;
  setProgress(collectChannels(activePageRoot()).length);

  let result;
  try {
    result = await loadAllChannels({
      collect: () => collectChannels(activePageRoot()),
      findMore: () => findContinuation(),
      clickMore: (node) => {
        node.scrollIntoView?.({ block: 'center' });
        node.click?.();
      },
      cap,
      isCancelled: () => state.cancelled,
      onProgress: setProgress,
    });
  } catch (error) {
    logError(Codes.CHANNELS_EXPORT, 'loading the subscription list failed', { error });
    showToast(t('channels.failed'), { type: 'error', force: true });
    return;
  } finally {
    state.loading = false;
    state.cancelled = false;
    paintToolbar();
  }

  if (!result.channels.length) {
    showToast(t('channels.empty'), { type: 'warning' });
    return;
  }

  const text = serializeSubscriptions(result.channels, format);
  try {
    downloadText(
      anchor,
      subscriptionsFilename(format),
      text,
      format === 'json' ? 'application/json' : 'text/csv',
    );
  } catch (error) {
    logError(Codes.CHANNELS_EXPORT, 'starting the subscription download failed', { error });
    showToast(t('channels.downloadFailed'), { type: 'error', force: true });
    return;
  }

  if (result.stopped) {
    showToast(t('channels.cancelled', { count: result.channels.length }), { type: 'warning' });
  } else if (result.capped) {
    showToast(t('channels.capped', { count: result.channels.length }), { type: 'warning' });
  } else {
    showToast(t('channels.done', { count: result.channels.length }), { type: 'success' });
  }
}

/** YouTube's continuation on the channels page, or null when the list ended. */
export function findContinuation(root = document) {
  const scope = root === document ? activePageRoot(root) : root;
  const item = scope?.querySelector?.('ytd-continuation-item-renderer');
  if (!item) return null;
  return item.querySelector?.('button, tp-yt-paper-button, #button') || item;
}

export function applyChannelSettings(next) {
  cfg = next;
  applyChannelStatusSettings(next);
  applyChannelNotifySettings(next);
  runNow();
}

export function channelScan(root) {
  if (!cfg) cfg = getFeatureSettings('channels');
  channelNotifyScan(root);
  if (!root?.querySelector?.(CHANNEL_CARD) && !state.toolbar) {
    channelStatusScan(root);
    return;
  }
  schedule();
  channelStatusScan(root);
}

export function channelNavigate() {
  dropToolbar();
  channelStatusNavigate();
  channelNotifyNavigate();
  runNow();
}

const schedule = debounce(runNow, 150);

/** Test hook: forget the toolbar between cases. */
export function resetChannelEngine() {
  dropToolbar();
  state.loading = false;
  state.cancelled = false;
  state.loaded = 0;
  anchor = null;
  resetChannelStatus();
  resetChannelNotify();
}
