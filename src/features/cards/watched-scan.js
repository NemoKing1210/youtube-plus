import { getFeatureSettings } from '../../core/settings.js';
import { formatWatchedDate, watchedStore } from '../../core/watched.js';
import { getLocale } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { CARD_ROOTS, THUMB_SELECTOR } from './css.js';

/**
 * Mark video cards from the local watched history.
 *
 * CSS alone cannot know which videos are finished — that lives in storage — so
 * this is the one deliberate scan pass in the cards feature. It runs only while
 * the option is on, visits at most `MAX_CARDS` cards per pass, and only touches
 * cards whose mark actually changes.
 */

export const WATCHED_ATTR = 'data-yp-watched';
export const WATCHED_AT_ATTR = 'data-yp-watched-at';
export const DATE_CLASS = 'yp-watched-date';

const CARD_SELECTOR = CARD_ROOTS.join(', ');
const CARD_LINK = 'a[href*="/watch"], a[href*="/shorts/"], a[href*="youtu.be/"]';
const MAX_CARDS = 240;

/** The video id a card link points at, or null for anything else. */
export function videoIdFromHref(href) {
  if (typeof href !== 'string' || !href) return null;
  let url;
  try {
    url = new URL(href, 'https://www.youtube.com');
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./u, '');
  if (host === 'youtu.be') {
    const id = url.pathname.match(/^\/([A-Za-z0-9_-]{5,20})\/?$/u);
    return id ? id[1] : null;
  }
  if (!['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) return null;
  if (url.pathname === '/watch') return url.searchParams.get('v') || null;
  const shorts = url.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{5,20})\/?$/u);
  return shorts ? shorts[1] : null;
}

/** Whether this cards config wants a scan and a mark at all. */
export function shouldScanWatched(cfg) {
  return cfg?.enabled === true && cfg.trackWatched === true;
}

function removeChip(card) {
  const chip = card.querySelector(`.${DATE_CLASS}`);
  if (!chip) return false;
  chip.remove();
  return true;
}

function syncChip(card, entry, cfg) {
  if (cfg.lastWatched !== true) return removeChip(card);
  const thumb = card.querySelector(THUMB_SELECTOR);
  if (!thumb) return false;
  const label = formatWatchedDate(entry.at, getLocale());
  let chip = thumb.querySelector(`.${DATE_CLASS}`);
  if (!label) return removeChip(card);
  if (!chip) {
    chip = el('span', DATE_CLASS);
    chip.setAttribute('aria-hidden', 'true');
    // The thumbnail is the click target; the chip must never eat the click.
    thumb.append(chip);
  }
  if (chip.textContent === label) return false;
  chip.textContent = label;
  return true;
}

/** Remove every mark and date chip below `root`. */
export function clearWatchedMarks(root = document) {
  let cleared = 0;
  for (const card of root.querySelectorAll(`[${WATCHED_ATTR}]`)) {
    card.removeAttribute(WATCHED_ATTR);
    card.removeAttribute(WATCHED_AT_ATTR);
    removeChip(card);
    cleared += 1;
  }
  return cleared;
}

/**
 * Reconcile the marks below `root` with the store. Returns the number of
 * marked cards on screen and whether anything changed.
 */
export function scanWatched(root = document) {
  const cfg = getFeatureSettings('cards');
  const on = shouldScanWatched(cfg);
  // With tracking off and nothing marked there is nothing to reconcile; this
  // keeps the scan pass free on the common configuration.
  if (!on && !root.querySelector(`[${WATCHED_ATTR}]`)) {
    return { marked: 0, changed: false, on };
  }
  let marked = 0;
  let changed = false;

  const cards = [...root.querySelectorAll(CARD_SELECTOR)].slice(0, MAX_CARDS);
  for (const card of cards) {
    const link = card.querySelector(CARD_LINK);
    const id = videoIdFromHref(link?.getAttribute('href'));
    const entry = on && id ? watchedStore.get(id) : null;

    if (!entry) {
      if (card.hasAttribute(WATCHED_ATTR)) {
        card.removeAttribute(WATCHED_ATTR);
        card.removeAttribute(WATCHED_AT_ATTR);
        changed = true;
      }
      if (removeChip(card)) changed = true;
      continue;
    }

    marked += 1;
    if (!card.hasAttribute(WATCHED_ATTR)) {
      card.setAttribute(WATCHED_ATTR, '');
      changed = true;
    }
    const stamp = new Date(entry.at).toISOString();
    if (card.getAttribute(WATCHED_AT_ATTR) !== stamp) {
      card.setAttribute(WATCHED_AT_ATTR, stamp);
      changed = true;
    }
    if (syncChip(card, entry, cfg)) changed = true;
  }

  return { marked, changed, on };
}
