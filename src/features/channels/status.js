import { Codes, logError } from '../../core/debug.js';
import { getFeatureSettings, updateFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { debounce, el } from '../../utils/dom.js';
import { ensureStyle } from '../../utils/style.js';
import { runRemovals } from '../playlists/remove-watched.js';
import { loadChannelFeeds } from '../organize/feed-service.js';
import { confirmDialog } from '../settings/confirm.js';
import {
  STALE_DAYS,
  STATUS_ATTR,
  STATUS_FILTERS,
  STATUS_STYLE_ID,
  buildStatusCss,
  canRunStatusCheck,
  classifyActivity,
  latestPublished,
  statusEnabled,
} from './activity.js';
import { CHANNEL_CARD, readChannelCard } from './collect.js';
import { sameMount } from './mount.js';
import { unsubscribeCard } from './native-unsubscribe.js';
import { activePageRoot } from './scope.js';

/**
 * Channel activity on /feed/channels: mark each card active, stale or unknown
 * from its public RSS feed, let the user filter the list, and offer a guarded
 * bulk unsubscribe for stale channels only.
 *
 * The pass is opt-in (`showStatus`), starts only on the channels page, and
 * reuses the RSS cache from the group feed. Unknown is never treated as stale
 * and never unsubscribed; failures stay unknown and are retried on the next
 * visit, not in a loop.
 */

const PATH = '/feed/channels';
const TOOLBAR_CLASS = 'yp-channels-status';
const BADGE_CLASS = 'yp-channel-status';
const MAX_CHANNELS = 100;
const RECORD_TTL_MS = 30 * 60 * 1000;
const DAY_NAMES = Object.freeze({ all: 'channels.status.filter.all', stale: 'channels.status.filter.stale', active: 'channels.status.filter.active' });
const STATUS_NAMES = Object.freeze({ active: 'channels.status.active', stale: 'channels.status.stale', unknown: 'channels.status.unknown' });

let cfg = null;
let toolbar = null;
let refs = null;
let latestCards = [];
let running = false;
let unsubscribing = false;
let token = 0;

/** Activity records keyed by channel id and/or handle; survive navigation. */
const records = new Map();
/** Keys already asked about on this page, so failures never loop. */
const attempted = new Set();

function statusActive(value) {
  return statusEnabled(value);
}

function onChannelsPage() {
  return location.pathname === PATH;
}

function keyOf(channel) {
  if (channel?.id) return `id:${channel.id}`;
  if (channel?.handle) return `h:${channel.handle.toLowerCase()}`;
  return '';
}

function isAttempted(channel) {
  return attempted.has(keyOf(channel))
    || Boolean(channel?.handle && attempted.has(`h:${channel.handle.toLowerCase()}`))
    || Boolean(channel?.id && attempted.has(`id:${channel.id}`));
}

function markAttempted(channel) {
  const key = keyOf(channel);
  if (key) attempted.add(key);
  if (channel?.handle) attempted.add(`h:${channel.handle.toLowerCase()}`);
  if (channel?.id) attempted.add(`id:${channel.id}`);
}

function fresh(record) {
  return Boolean(record) && Date.now() - Number(record.at) < RECORD_TTL_MS;
}

function recordFor(channel) {
  if (!channel) return null;
  if (channel.id) {
    const byId = records.get(`id:${channel.id}`);
    if (fresh(byId)) return byId;
  }
  if (channel.handle) {
    const byHandle = records.get(`h:${channel.handle.toLowerCase()}`);
    if (fresh(byHandle)) return byHandle;
  }
  return null;
}

function remember(channel, record) {
  const id = String(record?.id || channel?.id || '');
  const entry = { ...record, id, at: Date.now() };
  if (id) records.set(`id:${id}`, entry);
  if (channel?.handle) records.set(`h:${channel.handle.toLowerCase()}`, entry);
  if (channel?.id && channel.id !== id) records.set(`id:${channel.id}`, entry);
}

function forget(channel) {
  if (channel?.id) records.delete(`id:${channel.id}`);
  if (channel?.handle) records.delete(`h:${channel.handle.toLowerCase()}`);
}

function statusOf(channel) {
  const record = recordFor(channel);
  if (!record) return 'unknown';
  return classifyActivity({
    published: record.published,
    staleDays: cfg?.staleDays,
    hasId: Boolean(record.id || channel?.id),
    failed: false,
  });
}

function filterValue() {
  const value = cfg?.statusFilter;
  return STATUS_FILTERS.includes(value) ? value : 'all';
}

function formatDate(at) {
  if (!Number.isFinite(at) || at <= 0) return '';
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(at));
  } catch {
    return new Date(at).toISOString().slice(0, 10);
  }
}

function badgeTitle(status, channel) {
  const record = recordFor(channel);
  if (status === 'unknown') {
    return record && record.id && !record.published
      ? t('channels.status.noUploads')
      : t('channels.status.unknownHint');
  }
  const date = formatDate(Number(record?.published) || 0);
  return date
    ? t('channels.status.lastUpload', { date })
    : t('channels.status.unknownHint');
}

function collectCards(root = activePageRoot()) {
  const seen = new Set();
  const cards = [];
  for (const card of root?.querySelectorAll?.(CHANNEL_CARD) || []) {
    const channel = readChannelCard(card);
    const key = keyOf(channel);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    cards.push({ card, channel, key, status: 'unknown' });
  }
  return cards;
}

function ensureBadge(card) {
  const existing = card.querySelector?.(`.${BADGE_CLASS}`);
  if (existing) return existing;
  const badge = el('span', BADGE_CLASS);
  const title = card.querySelector?.('#channel-title');
  if (title?.parentElement) title.after(badge);
  else (card.querySelector?.('#info') || card.querySelector?.('#main-link') || card).append(badge);
  return badge;
}

function wrapperOf(card) {
  return card.closest?.('ytd-rich-item-renderer') || card;
}

function paintCard(entry) {
  const status = statusOf(entry.channel);
  entry.status = status;
  entry.card.setAttribute?.(STATUS_ATTR, status);
  const wrapper = wrapperOf(entry.card);
  if (wrapper && wrapper !== entry.card) wrapper.setAttribute?.(STATUS_ATTR, status);
  const badge = ensureBadge(entry.card);
  badge.textContent = t(STATUS_NAMES[status]);
  badge.dataset.status = status;
  badge.title = badgeTitle(status, entry.channel);
  badge.setAttribute?.('aria-label', badge.title);
}

function counts() {
  const totals = { active: 0, stale: 0, unknown: 0 };
  for (const entry of latestCards) totals[statusOf(entry.channel)] += 1;
  return totals;
}

function staleEntries() {
  return latestCards
    .map((entry) => ({ ...entry, id: recordFor(entry.channel)?.id || entry.channel.id || '' }))
    .filter((entry) => statusOf(entry.channel) === 'stale' && entry.id);
}

function applyFilter() {
  ensureStyle(STATUS_STYLE_ID).textContent = buildStatusCss(filterValue());
}

function paintToolbar() {
  if (!refs) return;
  const totals = counts();
  refs.summary.textContent = running && totals.unknown > 0
    ? t('channels.status.checking', { count: latestCards.length })
    : t('channels.status.summary', totals);
  refs.summary.dataset.state = totals.stale > 0 ? 'stale' : 'ready';
  for (const [value, button] of Object.entries(refs.filters)) {
    button.setAttribute('aria-pressed', value === filterValue() ? 'true' : 'false');
    button.classList.toggle('is-active', value === filterValue());
  }
  refs.unsubscribe.disabled = unsubscribing || running || staleEntries().length === 0;
}

function dropToolbar() {
  toolbar?.remove();
  toolbar = null;
  refs = null;
}

function buildToolbar() {
  const root = el('div', TOOLBAR_CLASS);
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', t('channels.status.title'));

  const filters = el('div', 'yp-channels-status__filters');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', t('channels.status.filter'));
  const buttons = {};
  for (const value of STATUS_FILTERS) {
    const button = el('button', 'yp-channels-status__filter', t(DAY_NAMES[value]));
    button.type = 'button';
    button.dataset.value = value;
    button.setAttribute('aria-pressed', value === filterValue() ? 'true' : 'false');
    button.addEventListener('click', () => {
      if (filterValue() === value) return;
      void updateFeatureSettings('channels', { statusFilter: value });
    });
    filters.append(button);
    buttons[value] = button;
  }

  const summary = el('span', 'yp-channels-status__summary');
  summary.setAttribute('role', 'status');
  summary.setAttribute('aria-live', 'polite');

  const unsubscribe = el('button', 'yp-channels-status__unsubscribe', t('channels.status.unsubscribe'));
  unsubscribe.type = 'button';
  unsubscribe.addEventListener('click', () => { void unsubscribeStale(); });

  root.append(filters, summary, unsubscribe);
  return { root, summary, unsubscribe, filters: buttons };
}

function findAnchor() {
  const scope = activePageRoot();
  const list = scope?.querySelector?.('ytd-browse[page-subtype="channels"] ytd-section-list-renderer')
    || scope?.querySelector?.('ytd-section-list-renderer');
  if (list) return list;
  const card = scope?.querySelector?.(CHANNEL_CARD);
  return card?.closest?.('ytd-rich-item-renderer') || card || null;
}

function ensureToolbar() {
  const target = findAnchor();
  if (!target?.parentElement) return null;
  if (sameMount(toolbar, target)) return refs;
  dropToolbar();
  const built = buildToolbar();
  target.parentElement.insertBefore(built.root, target);
  toolbar = built.root;
  refs = built;
  paintToolbar();
  return refs;
}

function paintAll() {
  latestCards = collectCards();
  for (const entry of latestCards) paintCard(entry);
  applyFilter();
  paintToolbar();
}

function clearMarks() {
  for (const node of document.querySelectorAll?.(`[${STATUS_ATTR}]`) || []) {
    node.removeAttribute?.(STATUS_ATTR);
  }
  for (const badge of document.querySelectorAll?.(`.${BADGE_CLASS}`) || []) badge.remove();
  const sheet = document.getElementById?.(STATUS_STYLE_ID);
  if (sheet) sheet.textContent = '';
}

function teardown() {
  token += 1;
  running = false;
  unsubscribing = false;
  latestCards = [];
  attempted.clear();
  dropToolbar();
  clearMarks();
}

/** Ask the feed service about cards that have no record and were not tried. */
async function check() {
  if (!canRunStatusCheck({
    running,
    unsubscribing,
    active: statusActive(cfg),
    onPage: onChannelsPage(),
  })) return;
  const pending = [];
  const seen = new Set();
  for (const entry of latestCards) {
    const { channel } = entry;
    const key = keyOf(channel);
    if (!key || seen.has(key)) continue;
    if (recordFor(channel) || isAttempted(channel)) continue;
    seen.add(key);
    pending.push(channel);
    if (pending.length >= MAX_CHANNELS) break;
  }
  if (!pending.length) return;

  running = true;
  const runToken = ++token;
  paintToolbar();
  try {
    const result = await loadChannelFeeds(pending, {
      settings: { ...cfg, groupFeed: true },
      max: pending.length,
    });
    if (runToken !== token || !statusActive(cfg)) return;
    result.perChannel.forEach((entry, index) => {
      const channel = pending[index];
      markAttempted(channel);
      if (!entry || entry.failed) return;
      remember(channel, { id: entry.id, published: latestPublished(entry.videos) });
    });
    if (result.failed) {
      logError(Codes.CHANNELS_STATUS, `${result.failed} channel feed(s) failed`, {
        failed: result.failed,
        channels: result.channels,
      });
    }
  } catch (error) {
    logError(Codes.CHANNELS_STATUS, 'checking channel activity failed', { error });
  } finally {
    if (runToken === token) {
      running = false;
      paintAll();
      ensureToolbar();
      paintToolbar();
    }
  }
}

function runNow() {
  if (!statusActive(cfg) || !onChannelsPage()) {
    teardown();
    return;
  }
  if (!activePageRoot()?.querySelector?.(CHANNEL_CARD)) {
    dropToolbar();
    latestCards = [];
    return;
  }
  paintAll();
  ensureToolbar();
  paintToolbar();
  void check();
}

const schedule = debounce(runNow, 180);

/** The setting's days, clamped the way the schema clamps it. */
function staleDays() {
  return Math.max(
    STALE_DAYS.min,
    Math.min(Number(cfg?.staleDays) || STALE_DAYS.default, STALE_DAYS.max),
  );
}

async function unsubscribeStale() {
  if (unsubscribing) return;
  const targets = staleEntries();
  if (!targets.length) return;
  const days = staleDays();
  const ok = await confirmDialog({
    title: t('channels.status.unsubscribeTitle'),
    message: t('channels.status.unsubscribeMessage', { count: targets.length, days }),
    confirmLabel: t('channels.status.unsubscribeConfirm', { count: targets.length }),
    danger: true,
  });
  if (!ok) return;

  unsubscribing = true;
  const runToken = ++token;
  paintToolbar();
  let result;
  try {
    result = await runRemovals(targets, {
      confirm: () => true,
      removeOne: (target) => unsubscribeCard(target.card).catch((error) => {
        logError(Codes.CHANNELS_UNSUBSCRIBE, 'unsubscribe failed', { error });
        throw error;
      }),
      isCancelled: () => runToken !== token || !statusActive(cfg) || !onChannelsPage(),
      delayMs: 350,
    });
  } finally {
    unsubscribing = false;
  }
  if (runToken !== token) return;

  for (const target of targets.slice(0, result.removed)) {
    forget(target.channel);
    markAttempted(target.channel);
  }
  paintAll();
  ensureToolbar();
  paintToolbar();

  if (result.removed === 0) showToast(t('channels.status.failed'), { type: 'error' });
  else if (result.stopped) {
    showToast(t('channels.status.partial', { done: result.removed, total: result.total }), { type: 'warning' });
  } else showToast(t('channels.status.done', { count: result.removed }), { type: 'success' });
}

export function applyChannelStatusSettings(next) {
  cfg = next ?? getFeatureSettings('channels');
  runNow();
}

export function channelStatusScan(root) {
  if (!cfg) cfg = getFeatureSettings('channels');
  if (!statusActive(cfg)) {
    if (toolbar || document.querySelector?.(`[${STATUS_ATTR}]`)) teardown();
    return;
  }
  if (!onChannelsPage()) return;
  if (!root?.querySelector?.(CHANNEL_CARD) && !toolbar) return;
  schedule();
}

export function channelStatusNavigate() {
  token += 1;
  running = false;
  unsubscribing = false;
  attempted.clear();
  latestCards = [];
  dropToolbar();
  runNow();
}

/** Test hook and full reset: forget cached activity and restore the page. */
export function resetChannelStatus() {
  teardown();
  records.clear();
  cfg = null;
}
