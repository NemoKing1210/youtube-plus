/**
 * Reading the subscription list off YouTube's channels page.
 *
 * Everything here is pure: it takes hrefs and card text and returns the shape
 * the export writes. Duplicates are collapsed by channel id, then by
 * case-insensitive handle, so the same channel appearing in two rows or two
 * rendered pages is exported once.
 */

export const CHANNEL_CARD = 'ytd-channel-renderer';
export const MAX_CHANNELS = 5000;

const ORIGIN = 'https://www.youtube.com';
const CHANNEL_PATH = /^\/channel\/(UC[A-Za-z0-9_-]{10,})(?:\/|$)/u;
const HANDLE_PATH = /^\/@([A-Za-z0-9._-]{2,})(?:\/|$)/u;

function pathnameOf(href) {
  if (!href) return '';
  try {
    return new URL(href, ORIGIN).pathname;
  } catch {
    return '';
  }
}

export function channelIdFromHref(href) {
  return pathnameOf(href).match(CHANNEL_PATH)?.[1] ?? '';
}

export function handleFromHref(href) {
  const handle = pathnameOf(href).match(HANDLE_PATH)?.[1];
  return handle ? `@${handle}` : '';
}

/** The exported shape, or null when the href is not a channel link. */
export function normalizeChannel(input) {
  if (!input || typeof input !== 'object') return null;
  const href = input.href || input.url || '';
  const path = pathnameOf(href);
  const id = channelIdFromHref(href);
  const handle = handleFromHref(href);
  if (!id && !handle) return null;
  return {
    name: String(input.name ?? '').replace(/\s+/gu, ' ').trim(),
    handle,
    url: `${ORIGIN}${path}`,
    id,
    subscribers: String(input.subscribers ?? '').replace(/\s+/gu, ' ').trim(),
  };
}

export function channelFromHref(href, { name = '', subscribers = '' } = {}) {
  return normalizeChannel({ href, name, subscribers });
}

function dedupeKey(channel) {
  if (channel.id) return `id:${channel.id}`;
  return `handle:${channel.handle.toLowerCase()}`;
}

/** Drop nulls and repeats, keeping the first occurrence in page order. */
export function dedupeChannels(channels) {
  const seen = new Set();
  const out = [];
  for (const channel of channels) {
    if (!channel) continue;
    const key = dedupeKey(channel);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(channel);
  }
  return out;
}

function textOf(node) {
  return node?.textContent?.replace(/\s+/gu, ' ').trim() ?? '';
}

/** One `ytd-channel-renderer` card, or null when it is not a channel. */
export function readChannelCard(card) {
  const link = card?.querySelector?.('a#main-link, #main-link');
  const href = link?.getAttribute?.('href') ?? '';
  const name = textOf(card?.querySelector?.('#channel-title #text, #channel-title, #text')) || textOf(link);
  const subscribers = textOf(card?.querySelector?.('#subscribers, .yt-subscription-status'));
  return channelFromHref(href, { name, subscribers });
}

/** Every channel currently rendered, de-duplicated and in page order. */
export function collectChannels(root = document) {
  const cards = root?.querySelectorAll?.(CHANNEL_CARD) ?? [];
  return dedupeChannels(Array.from(cards, readChannelCard));
}
