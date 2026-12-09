import { channelIdFromHref, handleFromHref } from '../channels/collect.js';

/**
 * Channel identity of a rendered card. The id comes from a `/channel/UC…`
 * link; the handle from `/@name`. A card that links only to a handle is stored
 * and matched by that handle, and a card with neither falls back to its name.
 */

const NAME_MAX = 100;

export function channelIdentity(input) {
  const { href, name = '', id = '' } = input ?? {};
  const channelId = String(id ?? '').trim() || channelIdFromHref(href);
  const handle = handleFromHref(href);
  const label = String(name ?? '').replace(/\s+/gu, ' ').trim().slice(0, NAME_MAX);
  if (!channelId && !handle && !label) return null;
  return { id: channelId, handle, name: label };
}

const LINK_SELECTOR = 'a#avatar-link, ytd-channel-name a, #channel-name a, a.yt-core-attributed-string__link';
const NAME_SELECTOR = 'ytd-channel-name #text, ytd-channel-name, #channel-name #text';

/** The channel a video card belongs to, or null when the card has none. */
export function readCardChannel(card) {
  const link = card?.querySelector?.(LINK_SELECTOR);
  const href = link?.getAttribute?.('href') ?? '';
  const name = card?.querySelector?.(NAME_SELECTOR)?.textContent ?? link?.textContent ?? '';
  return channelIdentity({ href, name });
}

/** Every distinct channel on the rendered cards, in page order. */
export function collectCardChannels(root = document) {
  const cards = root?.querySelectorAll?.('ytd-rich-item-renderer, ytd-video-renderer') ?? [];
  const seen = new Set();
  const out = [];
  for (const card of cards) {
    const channel = readCardChannel(card);
    if (!channel) continue;
    const key = `${channel.id}|${channel.handle.toLowerCase()}|${channel.name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(channel);
  }
  return out;
}
