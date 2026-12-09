/**
 * Pure core of the new-upload notifications.
 *
 * A userscript has no background process: checks run only while a YouTube tab
 * is open and visible. This module decides when a check is due, which channels
 * it covers and which uploads deserve a notification, and it keeps the pending
 * queue that a per-check cap leaves for later. Storage, timers and
 * `GM_notification` live in `notify.js`.
 */

export const NOTIFY_INTERVAL = Object.freeze({ min: 15, max: 120, default: 30 });
export const NOTIFY_MAX = Object.freeze({ min: 1, max: 10, default: 5 });
export const NOTIFY_SCOPES = ['all', 'groups'];
export const NOTIFY_STATE_VERSION = 1;
export const NOTIFY_CHANNEL_LIMIT = 100;

const CLOCK_RE = /^(\d{1,2}):(\d{2})$/u;

/** `'HH:MM'` as minutes after midnight, or null when incomplete/invalid. */
export function parseClock(value) {
  const match = CLOCK_RE.exec(String(value ?? '').trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Whether `minutes` falls in [from, to), wrapping across midnight. */
export function inQuietHours(minutes, from, to) {
  const start = parseClock(from);
  const end = parseClock(to);
  if (start === null || end === null || start === end) return false;
  return start < end
    ? minutes >= start && minutes < end
    : minutes >= start || minutes < end;
}

export function normalizeNotifySettings(settings) {
  const interval = Math.max(
    NOTIFY_INTERVAL.min,
    Math.min(Number(settings?.notifyInterval) || NOTIFY_INTERVAL.default, NOTIFY_INTERVAL.max),
  );
  const max = Math.max(
    NOTIFY_MAX.min,
    Math.min(Number(settings?.notifyMax) || NOTIFY_MAX.default, NOTIFY_MAX.max),
  );
  const scope = NOTIFY_SCOPES.includes(settings?.notifyScope) ? settings.notifyScope : 'groups';
  const quietFrom = parseClock(settings?.notifyQuietFrom) === null ? '' : String(settings.notifyQuietFrom).trim();
  const quietTo = parseClock(settings?.notifyQuietTo) === null ? '' : String(settings.notifyQuietTo).trim();
  return { interval, max, scope, quietFrom, quietTo };
}

/** A check is due only with the switch on, the page visible and the interval spent. */
export function shouldPoll({
  settings,
  now,
  lastPoll = 0,
  visible = true,
  busy = false,
} = {}) {
  if (settings?.notify !== true || !visible || busy) return false;
  const interval = normalizeNotifySettings(settings).interval * 60 * 1000;
  return Number(now) - Number(lastPoll) >= interval;
}

function identityOf(channel) {
  if (!channel || typeof channel !== 'object') return '';
  const id = String(channel.id ?? '').trim();
  if (id) return `id:${id}`;
  const handle = String(channel.handle ?? '').trim().replace(/^@+/u, '').toLowerCase();
  if (handle) return `handle:${handle}`;
  const name = String(channel.name ?? '').trim().replace(/\s+/gu, ' ').toLowerCase();
  return name ? `name:${name}` : '';
}

/**
 * The channels a check covers. `groups` is the stored group list, `all` the
 * subscription channels cached from the Channels page. Unknown scopes cover
 * nothing, and the list is capped so one tick stays bounded.
 */
export function selectChannels({ scope, groups = [], all = [], limit = NOTIFY_CHANNEL_LIMIT } = {}) {
  let source = [];
  if (scope === 'all') source = Array.isArray(all) ? all : [];
  else if (scope === 'groups') {
    source = (Array.isArray(groups) ? groups : []).flatMap((group) =>
      Array.isArray(group?.channels) ? group.channels : []);
  }
  const seen = new Set();
  const channels = [];
  for (const channel of source) {
    const key = identityOf(channel);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    channels.push({
      id: String(channel.id ?? '').trim(),
      handle: String(channel.handle ?? '').trim(),
      name: String(channel.name ?? '').trim(),
    });
    if (channels.length >= Math.max(1, Number(limit) || NOTIFY_CHANNEL_LIMIT)) break;
  }
  return channels;
}

function emptyState() {
  return { version: NOTIFY_STATE_VERSION, channels: {}, pending: [] };
}

function normalizePending(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const id = String(entry.id ?? '').trim();
  if (!id) return null;
  const published = Number(entry.publishedAt) || Date.parse(entry.published ?? '') || 0;
  return {
    id,
    title: String(entry.title ?? '').trim(),
    channel: String(entry.channel ?? '').trim(),
    channelId: String(entry.channelId ?? '').trim(),
    published: published ? new Date(published).toISOString() : '',
    publishedAt: published,
  };
}

/** Repair a stored state; unknown shapes degrade to an empty state. */
export function normalizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyState();
  const channels = {};
  const source = raw.channels && typeof raw.channels === 'object' && !Array.isArray(raw.channels)
    ? raw.channels
    : {};
  for (const [id, entry] of Object.entries(source)) {
    const checkedAt = Number(entry?.checkedAt);
    if (!id || !Number.isFinite(checkedAt) || checkedAt <= 0) continue;
    channels[id] = {
      lastVideoId: String(entry?.lastVideoId ?? '').trim(),
      checkedAt,
      seen: Array.isArray(entry?.seen)
        ? entry.seen.map((value) => String(value ?? '').trim()).filter(Boolean).slice(0, 30)
        : [],
    };
  }
  const pending = [];
  const seen = new Set();
  for (const value of Array.isArray(raw.pending) ? raw.pending : []) {
    const entry = normalizePending(value);
    if (!entry || seen.has(entry.id)) continue;
    seen.add(entry.id);
    pending.push(entry);
  }
  return { version: NOTIFY_STATE_VERSION, channels, pending };
}

export function clearPending(state) {
  return { ...normalizeState(state), pending: [] };
}

function videosOf(entry) {
  return (Array.isArray(entry?.videos) ? entry.videos : [])
    .map((value) => {
      const id = String(value?.id ?? '').trim();
      const publishedAt = Date.parse(value?.published ?? '');
      return {
        id,
        title: String(value?.title ?? '').trim(),
        channel: String(value?.channel ?? '').trim(),
        publishedAt: Number.isFinite(publishedAt) ? publishedAt : 0,
      };
    })
    .filter((value) => value.id)
    .sort((a, b) => b.publishedAt - a.publishedAt);
}

/**
 * Fold one check's feeds into the stored state.
 *
 * A channel seen for the first time is seeded silently: its newest video and
 * the check time are stored, but nothing is announced. Afterwards only videos
 * published after the previous check are new; a feed failure leaves the
 * previous state alone. Quiet hours still record the state, and the per-check
 * cap leaves the rest in `pending` for the next run.
 */
export function planCheck({
  state,
  feeds = [],
  settings,
  now = Date.now(),
  quiet = false,
} = {}) {
  const base = normalizeState(state);
  const channels = { ...base.channels };
  const pending = base.pending.slice();
  const seenPending = new Set(pending.map((entry) => entry.id));
  const { max } = normalizeNotifySettings(settings);

  for (const entry of Array.isArray(feeds) ? feeds : []) {
    const id = String(entry?.id || entry?.channel?.id || '').trim();
    if (!id || entry?.failed) continue;
    const videos = videosOf(entry);
    if (!videos.length) continue;
    const previous = channels[id];
    if (!previous) {
      channels[id] = {
        lastVideoId: videos[0].id,
        checkedAt: Number(now) || Date.now(),
        seen: videos.map((video) => video.id).slice(0, 30),
      };
      continue;
    }
    const channelName = String(entry?.channel?.name || videos[0]?.channel || '').trim();
    const knownIds = new Set(previous.seen);
    const fallbackToTime = knownIds.size === 0;
    for (const video of videos) {
      if (video.id === previous.lastVideoId) continue;
      const isNew = fallbackToTime
        ? video.publishedAt > previous.checkedAt
        : !knownIds.has(video.id);
      if (!isNew) continue;
      if (seenPending.has(video.id)) continue;
      seenPending.add(video.id);
      pending.push({
        id: video.id,
        title: video.title,
        channel: channelName,
        channelId: id,
        published: new Date(video.publishedAt).toISOString(),
        publishedAt: video.publishedAt,
      });
    }
    // Keep the previous ids too, so a video that drops out of the 15-entry
    // feed and comes back is not announced a second time.
    const currentIds = new Set(videos.map((video) => video.id));
    channels[id] = {
      lastVideoId: videos[0].id,
      checkedAt: Number(now) || Date.now(),
      seen: [
        ...videos.map((video) => video.id),
        ...previous.seen.filter((videoId) => !currentIds.has(videoId)),
      ].slice(0, 30),
    };
  }

  pending.sort((a, b) => b.publishedAt - a.publishedAt || a.id.localeCompare(b.id));
  const notifications = quiet ? [] : pending.slice(0, max);
  const rest = quiet ? pending : pending.slice(max);
  return {
    state: { version: NOTIFY_STATE_VERSION, channels, pending: rest },
    notifications,
  };
}
