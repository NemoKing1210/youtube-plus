/**
 * Pure pieces of the group feed: YouTube's public channel RSS is the only
 * network source. Everything here is deterministic and testable; the panel
 * owns storage, requests and rendering.
 *
 * RSS returns the latest 15 uploads per channel and no view counts or
 * durations, which is enough for an on-demand "what's new" list.
 */

export const RSS_LIMIT = 15;
export const FEED_MAX = 500;
export const CACHE_MAX_CHANNELS = 200;
export const QUEUE_CONCURRENCY = 3;
export const CHANNEL_ID_RE = /^UC[A-Za-z0-9_-]{10,}$/u;
export const VIDEO_ID_RE = /^[A-Za-z0-9_-]{6,20}$/u;
const HANDLE_RE = /^[A-Za-z0-9._-]{1,60}$/u;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The public feed URL for a resolved channel id. */
export function feedUrl(channelId) {
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
}

export function isChannelId(value) {
  return typeof value === 'string' && CHANNEL_ID_RE.test(value);
}

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/giu, (match, name) => {
    const lower = name.toLowerCase();
    if (lower.startsWith('#x')) return String.fromCodePoint(Number.parseInt(lower.slice(2), 16) || 0);
    if (lower.startsWith('#')) return String.fromCodePoint(Number.parseInt(lower.slice(1), 10) || 0);
    return NAMED_ENTITIES[lower] ?? match;
  });
}

function clean(text) {
  if (typeof text !== 'string') return '';
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/u.exec(text);
  return decodeEntities((cdata ? cdata[1] : text).replace(/<[^>]*>/gu, '')).trim();
}

function tag(block, name) {
  const match = new RegExp(
    `<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`,
    'iu',
  ).exec(block);
  return match ? clean(match[1]) : '';
}

/**
 * Parse a channel feed. Malformed XML and odd entries degrade to fewer videos,
 * never to a throw: a feed is third-party input.
 *
 * @param {unknown} xml
 * @param {number} [limit]
 * @returns {{ title: string, videos: Array<{id:string,title:string,published:string,channel:string}> }}
 */
export function parseFeedXml(xml, limit = RSS_LIMIT) {
  if (typeof xml !== 'string' || !xml) return { title: '', videos: [] };
  const feedTitle = tag(xml, 'title');
  const author = tag(xml, 'name');
  const videos = [];
  for (const match of xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/giu)) {
    if (videos.length >= limit) break;
    const block = match[1];
    const id = tag(block, 'yt:videoId');
    if (!VIDEO_ID_RE.test(id)) continue;
    const published = tag(block, 'published');
    const channel = tag(block, 'name') || author;
    videos.push({
      id,
      title: tag(block, 'title'),
      published: Number.isFinite(Date.parse(published)) ? new Date(published).toISOString() : '',
      channel,
    });
  }
  return { title: feedTitle, videos };
}

/** The resolved channel id when we already have one, else an empty string. */
export function channelRssId(channel) {
  const id = String(channel?.id ?? '').trim();
  return isChannelId(id) ? id : '';
}

/** A channel page's canonical id, for the one-time handle resolution. */
export function channelIdFromPage(text) {
  if (typeof text !== 'string') return '';
  const patterns = [
    /"channelId":"(UC[A-Za-z0-9_-]{10,})"/u,
    /<meta\s+itemprop="identifier"\s+content="(UC[A-Za-z0-9_-]{10,})"/iu,
    /<link\s+rel="canonical"\s+href="[^"]*\/channel\/(UC[A-Za-z0-9_-]{10,})"/iu,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (match) return match[1];
  }
  return '';
}

/** Channels to ask for, capped before any request is made. */
export function selectGroupChannels(group, maxChannels) {
  const channels = Array.isArray(group?.channels) ? group.channels : [];
  const limit = Math.max(1, Math.min(Number(maxChannels) || 1, 100));
  return channels.slice(0, limit);
}

export function freshEntry(entry, now, minutes) {
  const at = Number(entry?.at);
  const ttl = Math.max(5, Math.min(Number(minutes) || 30, 240)) * 60 * 1000;
  return Number.isFinite(at) && now - at >= 0 && now - at < ttl;
}

/** Keep the newest entries per channel and a hard channel cap. */
export function pruneCache(cache, { now, minutes, max = CACHE_MAX_CHANNELS } = {}) {
  const entries = Object.entries(cache && typeof cache === 'object' ? cache : {})
    .filter(([id, entry]) => isChannelId(id) && freshEntry(entry, now, minutes))
    .sort((a, b) => Number(b[1]?.at ?? 0) - Number(a[1]?.at ?? 0))
    .slice(0, Math.max(1, max));
  return Object.fromEntries(entries);
}

/**
 * Merge per-channel results into one newest-first list, removing duplicates
 * and anything older than `maxAgeDays` (0 keeps every age).
 */
export function mergeVideos(groups, { now = Date.now(), maxAgeDays = 30, max = FEED_MAX } = {}) {
  const seen = new Set();
  const cutoff = Number(maxAgeDays) > 0 ? now - Number(maxAgeDays) * DAY_MS : 0;
  const merged = [];
  for (const videos of groups) {
    for (const video of Array.isArray(videos) ? videos : []) {
      const id = String(video?.id ?? '');
      if (!VIDEO_ID_RE.test(id) || seen.has(id)) continue;
      const at = Date.parse(video.published ?? '');
      if (cutoff && (!Number.isFinite(at) || at < cutoff)) continue;
      seen.add(id);
      merged.push({ ...video, at: Number.isFinite(at) ? at : 0 });
    }
  }
  merged.sort((a, b) => b.at - a.at || a.id.localeCompare(b.id));
  return merged.slice(0, Math.max(1, max));
}

/**
 * Run `worker` over items with at most `concurrency` in flight. Every item
 * resolves to `{ ok, value }` or `{ ok:false, error }`, so one failed channel
 * never hides the rest.
 */
export async function runQueue(items, worker, concurrency = QUEUE_CONCURRENCY) {
  const results = new Array(items.length);
  let next = 0;
  const width = Math.max(1, Math.min(Number(concurrency) || 1, items.length || 1));
  const runners = Array.from({ length: width }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      try {
        results[index] = { ok: true, value: await worker(items[index], index) };
      } catch (error) {
        results[index] = { ok: false, error };
      }
    }
  });
  await Promise.all(runners);
  return results;
}

function handleName(channel) {
  const raw = String(channel?.handle ?? '').trim().replace(/^@/u, '');
  return HANDLE_RE.test(raw) ? raw : '';
}

export function normalizeFeedSettings(settings) {
  return {
    cacheMinutes: Math.max(5, Math.min(Number(settings?.rssCacheMinutes) || 30, 240)),
    maxChannels: Math.max(1, Math.min(Number(settings?.rssMaxChannels) || 25, 100)),
    maxAgeDays: Math.max(0, Math.min(Number(settings?.rssMaxAgeDays) || 0, 365)),
  };
}

/** Resolve one channel to a feed id, using the handle cache before the page. */
export async function resolveChannelId(channel, { request, ids } = {}) {
  const known = channelRssId(channel);
  if (known) return known;
  const name = handleName(channel);
  if (!name || typeof request !== 'function') return '';
  const cached = String(ids?.[name] ?? '');
  if (channelRssId({ id: cached })) return cached;
  const html = await request(`https://www.youtube.com/@${encodeURIComponent(name)}`);
  const id = channelIdFromPage(html);
  if (id && ids) ids[name] = id;
  return id;
}

/**
 * The testable core of the feed: resolve ids, reuse fresh cache entries, fetch
 * the rest through `request`, and merge. Storage and GM requests stay in
 * `feed-service.js`.
 */
export async function collectGroupFeed(group, {
  settings,
  request,
  now = Date.now(),
  cache = {},
  ids = {},
  concurrency = QUEUE_CONCURRENCY,
} = {}) {
  if (settings?.groupFeed !== true) {
    return { videos: [], channels: 0, fetched: 0, cached: 0, failed: 0, disabled: true };
  }
  const { cacheMinutes, maxChannels, maxAgeDays } = normalizeFeedSettings(settings);
  const channels = selectGroupChannels(group, maxChannels);
  let fetched = 0;
  let cached = 0;
  let failed = 0;

  const results = await runQueue(channels, async (channel) => {
    let id = '';
    try {
      id = await resolveChannelId(channel, { request, ids });
    } catch {
      id = '';
    }
    if (!id) {
      failed += 1;
      return { id: '', videos: [], failed: true };
    }
    const entry = cache[id];
    if (freshEntry(entry, now, cacheMinutes) && Array.isArray(entry.videos)) {
      cached += 1;
      return { id, videos: entry.videos, failed: false };
    }
    try {
      const xml = await request(feedUrl(id));
      const { videos } = parseFeedXml(xml);
      cache[id] = { at: now, videos };
      fetched += 1;
      return { id, videos, failed: false };
    } catch {
      failed += 1;
      return { id, videos: [], failed: true };
    }
  }, Math.max(1, Math.min(Number(concurrency) || QUEUE_CONCURRENCY, 4)));

  const perChannel = results.map((result, index) => ({
    channel: channels[index],
    id: result.ok ? result.value.id : '',
    videos: result.ok ? result.value.videos : [],
    failed: result.ok ? result.value.failed : true,
  }));
  const videos = mergeVideos(perChannel.map((entry) => entry.videos), {
    now,
    maxAgeDays,
  });

  return { videos, perChannel, channels: channels.length, fetched, cached, failed };
}
