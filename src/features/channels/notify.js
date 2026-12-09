import { Codes, logError } from '../../core/debug.js';
import { getFeatureSettings } from '../../core/settings.js';
import { getValue, setValue } from '../../core/storage.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { groupItems } from '../organize/groups.js';
import { loadChannelFeeds } from '../organize/feed-service.js';
import { collectChannels } from './collect.js';
import { activePageRoot } from './scope.js';
import {
  NOTIFY_CHANNEL_LIMIT,
  clearPending,
  inQuietHours,
  normalizeNotifySettings,
  normalizeState,
  planCheck,
  selectChannels,
  shouldPoll,
} from './notify-core.js';

/**
 * New-upload notifications while a YouTube tab is open.
 *
 * A userscript has no background process, so this runs on an interval and only
 * while the page is visible. Checks use the same public RSS client, anonymous
 * requests and caches as the group feed, with two requests in flight. The
 * first sighting of a channel is seeded silently; the state is stored so a
 * reload never repeats a notification. Quiet hours suppress the notification
 * but still record the state, and disabling clears the timer and the queue.
 */

const STATE_KEY = 'yp_notify_state_v1';
const CHANNELS_KEY = 'yp_notify_channels_v1';
const CHANNEL_CACHE_MAX = 1000;
const CHANNELS_PATH = '/feed/channels';
const FIRST_RUN_MS = 12000;

let cfg = null;
let state = null;
let timer = 0;
let firstRun = 0;
let running = false;
let lastPoll = 0;
let visibilityBound = false;

function clockMinutes(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes();
}

function loadState() {
  return normalizeState(getValue(STATE_KEY, null));
}

function saveState(next) {
  state = next;
  setValue(STATE_KEY, next);
}

function readCachedChannels() {
  const value = getValue(CHANNELS_KEY, null);
  return Array.isArray(value) ? value : [];
}

/** Remember the subscription cards seen on the channels page for scope `all`. */
export function rememberSubscriptionChannels(root = document) {
  if (location.pathname !== CHANNELS_PATH) return;
  const scope = root === document ? activePageRoot(root) : root;
  const found = collectChannels(scope);
  if (!found.length) return;
  const merged = selectChannels({
    scope: 'all',
    all: [...readCachedChannels(), ...found],
    limit: CHANNEL_CACHE_MAX,
  });
  setValue(CHANNELS_KEY, merged);
}

function notificationChannels() {
  const { scope } = normalizeNotifySettings(cfg);
  if (scope === 'all') {
    const current = location.pathname === CHANNELS_PATH
      ? collectChannels(activePageRoot())
      : [];
    return selectChannels({
      scope: 'all',
      all: [...readCachedChannels(), ...current],
      limit: NOTIFY_CHANNEL_LIMIT,
    });
  }
  const groups = groupItems(getFeatureSettings('organize')?.groups);
  return selectChannels({ scope: 'groups', groups, limit: NOTIFY_CHANNEL_LIMIT });
}

function openVideo(url) {
  try {
    window.open(url, '_blank', 'noopener');
  } catch {
    /* a manager without window.open cannot follow the click */
  }
}

function announce(upload) {
  const title = t('channels.notify.notificationTitle', {
    channel: upload.channel || t('channels.notify.channel'),
  });
  const text = t('channels.notify.notificationText', { title: upload.title || upload.id });
  try {
    if (typeof GM_notification === 'function') {
      GM_notification({
        title,
        text,
        timeout: 10000,
        onclick: () => openVideo(`https://www.youtube.com/watch?v=${encodeURIComponent(upload.id)}`),
      });
      return;
    }
  } catch (error) {
    logError(Codes.CHANNELS_NOTIFY, 'GM_notification failed', { error });
  }
  showToast(`${title} — ${text}`, { type: 'info', duration: 10000 });
}

function stopTimers() {
  if (timer) clearInterval(timer);
  if (firstRun) clearTimeout(firstRun);
  timer = 0;
  firstRun = 0;
}

async function tick() {
  if (running || cfg?.notify !== true) return;
  const now = Date.now();
  if (!shouldPoll({
    settings: cfg,
    now,
    lastPoll,
    visible: document.visibilityState !== 'hidden',
    busy: false,
  })) return;

  running = true;
  lastPoll = now;
  try {
    const channels = notificationChannels();
    if (!channels.length) return;
    const result = await loadChannelFeeds(channels, {
      settings: { ...cfg, groupFeed: true },
      max: channels.length,
      concurrency: 2,
    });
    if (cfg?.notify !== true) return;

    const feeds = result.perChannel.map((entry) => ({
      channel: entry.channel,
      id: entry.id,
      videos: entry.videos,
      failed: entry.failed,
    }));
    const quiet = inQuietHours(clockMinutes(), cfg.notifyQuietFrom, cfg.notifyQuietTo);
    const plan = planCheck({ state: state ?? loadState(), feeds, settings: cfg, now, quiet });
    saveState(plan.state);
    for (const upload of plan.notifications) announce(upload);
    if (result.failed) {
      logError(Codes.CHANNELS_NOTIFY, `${result.failed} channel feed(s) failed`, {
        failed: result.failed,
        channels: result.channels,
      });
    }
  } catch (error) {
    logError(Codes.CHANNELS_NOTIFY, 'notification check failed', { error });
  } finally {
    running = false;
  }
}

function start() {
  const { interval } = normalizeNotifySettings(cfg);
  stopTimers();
  timer = setInterval(() => { void tick(); }, interval * 60 * 1000);
  firstRun = setTimeout(() => { void tick(); }, FIRST_RUN_MS);
}

export function initChannelNotify() {
  if (visibilityBound) return;
  visibilityBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') void tick();
  });
}

/** Apply the saved settings; disabling stops the timer and drops the queue. */
export function applyChannelNotifySettings(next) {
  cfg = next ?? getFeatureSettings('channels');
  if (cfg?.notify !== true) {
    stopTimers();
    running = false;
    lastPoll = 0;
    if (state?.pending?.length) saveState(clearPending(state));
    return;
  }
  state = state ?? loadState();
  start();
}

/** The channels page is the only place the full subscription cache grows. */
export function channelNotifyScan(root) {
  rememberSubscriptionChannels(root);
}

export function channelNotifyNavigate() {
  rememberSubscriptionChannels(document);
}

/** Test hook: forget the timer and the in-memory state. */
export function resetChannelNotify() {
  stopTimers();
  cfg = null;
  state = null;
  running = false;
  lastPoll = 0;
}
