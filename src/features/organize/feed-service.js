import { Codes, logError } from '../../core/debug.js';
import { gmRequest } from '../../core/http.js';
import { getFeatureSettings } from '../../core/settings.js';
import { getValue, setValue } from '../../core/storage.js';
import {
  CACHE_MAX_CHANNELS,
  collectGroupFeed,
  pruneCache,
} from './group-feed.js';

/**
 * Runtime shell around `collectGroupFeed`: GM storage for the two caches and
 * the anonymous GM request. Only public channel ids and handles leave the tab;
 * requests carry no cookies, and every failure degrades to a count, never an
 * exception.
 *
 * The feed cache is not settings: it never enters the backup and can be
 * dropped at any time.
 */

const FEED_CACHE_KEY = 'yp_rss_cache_v1';
const ID_CACHE_KEY = 'yp_rss_ids_v1';
const ID_CACHE_MAX = 500;

export const DEFAULT_REQUEST = (url) =>
  gmRequest({ url, responseType: 'text', anonymous: true, allow404: true, timeout: 15000 });

function readObject(key) {
  const value = getValue(key, null);
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export function readFeedCache() {
  return readObject(FEED_CACHE_KEY);
}

export function readIdCache() {
  return readObject(ID_CACHE_KEY);
}

/**
 * Load (or reuse) a group's feed. `options` mirrors `collectGroupFeed`; the
 * caches default to GM storage and are written back when `persist` is not off.
 */
export async function loadGroupFeed(group, options = {}) {
  const settings = options.settings ?? getFeatureSettings('organize');
  const now = Number(options.now) || Date.now();
  const cache = options.cache ?? readFeedCache();
  const ids = options.ids ?? readIdCache();
  const result = await collectGroupFeed(group, {
    settings,
    request: options.request ?? DEFAULT_REQUEST,
    now,
    cache,
    ids,
  });
  if (options.persist !== false) {
    setValue(FEED_CACHE_KEY, pruneCache(cache, {
      now,
      minutes: settings?.rssCacheMinutes,
      max: CACHE_MAX_CHANNELS,
    }));
    setValue(ID_CACHE_KEY, Object.fromEntries(Object.entries(ids).slice(0, ID_CACHE_MAX)));
  }
  if (result.failed) {
    logError(Codes.ORGANIZE_RSS, `${result.failed} channel feed(s) failed`, {
      failed: result.failed,
      channels: result.channels,
    });
  }
  return result;
}

/**
 * The same feed service for an arbitrary channel list (the Channels page's
 * activity pass). The caller owns the opt-in; `groupFeed` is forced only to get
 * past the group-feed guard, and the age window is irrelevant here.
 */
export async function loadChannelFeeds(channels, options = {}) {
  const now = Number(options.now) || Date.now();
  const cache = options.cache ?? readFeedCache();
  const ids = options.ids ?? readIdCache();
  const base = options.settings ?? getFeatureSettings('channels') ?? {};
  const settings = {
    ...base,
    groupFeed: true,
    rssCacheMinutes: Number(base.rssCacheMinutes) || 30,
    rssMaxChannels: Math.max(1, Math.min(Number(options.max) || channels?.length || 1, 100)),
    rssMaxAgeDays: 0,
  };
  const result = await collectGroupFeed({ channels }, {
    settings,
    request: options.request ?? DEFAULT_REQUEST,
    now,
    cache,
    ids,
    concurrency: options.concurrency,
  });
  if (options.persist !== false) {
    setValue(FEED_CACHE_KEY, pruneCache(cache, {
      now,
      minutes: settings.rssCacheMinutes,
      max: CACHE_MAX_CHANNELS,
    }));
    setValue(ID_CACHE_KEY, Object.fromEntries(Object.entries(ids).slice(0, ID_CACHE_MAX)));
  }
  return result;
}
