/**
 * Channel activity from the public RSS feed.
 *
 * The channels page does not expose a last-upload date, so "stale" is always a
 * statement about the feed: active, stale (at or over the threshold), or
 * unknown when there is no id, the fetch failed, or the feed is empty. Unknown
 * is never presented as stale.
 */

export const STALE_DAYS = Object.freeze({ min: 30, max: 730, default: 180 });
export const STATUS_VALUES = ['active', 'stale', 'unknown'];
export const STATUS_FILTERS = ['all', 'stale', 'active'];
export const STATUS_ATTR = 'data-yp-channel-status';
export const STATUS_STYLE_ID = 'yp-channels-status-style';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The activity pass runs only when the feature and the opt-in are both on. */
export function statusEnabled(cfg) {
  return cfg?.enabled === true && cfg?.showStatus === true;
}

/** A feed pass never starts while another one or an unsubscribe owns the page. */
export function canRunStatusCheck({
  running = false,
  unsubscribing = false,
  active = false,
  onPage = false,
} = {}) {
  return !running && !unsubscribing && active === true && onPage === true;
}

/** The newest `published` timestamp in a list of feed entries, or 0. */
export function latestPublished(videos) {
  let latest = 0;
  for (const video of Array.isArray(videos) ? videos : []) {
    const at = Date.parse(video?.published ?? '');
    if (Number.isFinite(at) && at > latest) latest = at;
  }
  return latest;
}

/**
 * @param {{published?: number|string, now?: number, staleDays?: number,
 *   hasId?: boolean, failed?: boolean}} input
 * @returns {'active'|'stale'|'unknown'}
 */
export function classifyActivity({
  published,
  now = Date.now(),
  staleDays = STALE_DAYS.default,
  hasId = true,
  failed = false,
} = {}) {
  if (!hasId || failed) return 'unknown';
  const at = typeof published === 'number' ? published : Date.parse(String(published ?? ''));
  if (!Number.isFinite(at) || at <= 0) return 'unknown';
  const days = Math.max(30, Math.min(Number(staleDays) || STALE_DAYS.default, STALE_DAYS.max));
  return now - at >= days * DAY_MS ? 'stale' : 'active';
}

/** `all` keeps unknown visible; the other filters only match their own status. */
export function matchesStatusFilter(status, filter) {
  if (filter === 'stale') return status === 'stale';
  if (filter === 'active') return status === 'active';
  return true;
}

/** Hide every card whose status does not match the selected filter. */
export function buildStatusCss(filter) {
  if (filter !== 'stale' && filter !== 'active') return '';
  const keep = filter === 'stale' ? 'stale' : 'active';
  const values = ['active', 'stale', 'unknown'].filter((value) => value !== keep);
  return values.map((value) => `[${STATUS_ATTR}="${value}"]{display:none!important}`).join('\n');
}

/** The stale cards that carry a resolved id; unknown and active never act. */
export function staleTargets(entries) {
  return (Array.isArray(entries) ? entries : []).filter((entry) =>
    entry?.status === 'stale' && Boolean(entry?.id));
}
