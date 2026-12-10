import { normalizeDigits, parseCount } from '../../core/parse.js';

/**
 * Card label parsers.
 *
 * YouTube localizes the duration badge and the view count, so both are read
 * from text with the shared Unicode-digit normalization. A label that cannot
 * be read is `null`, never a guessed number: sorting must not move an
 * unparsed card ahead of a parsed one.
 */

const DURATION_RE = /^\d+(?::[0-5]\d){1,2}$/u;
const LEADING_NUMBER_RE = /^(\d+(?:[.,٫٬'’\s]\d+)*)\s*([\p{L}]+)?/u;

const DURATION_SELECTOR = [
  'span.ytd-thumbnail-overlay-time-status-renderer',
  'yt-thumbnail-overlay-time-status-renderer',
  'ytd-thumbnail-overlay-time-status-renderer',
  // Current lockups: the badge is a `badge-shape` inside the thumbnail badge
  // wrapper. The duration regex rejects any other badge text, so the generic
  // `badge-shape` fallback is safe when YouTube renames the wrapper classes.
  'yt-thumbnail-badge-view-model badge-shape',
  'badge-shape.ytBadgeShapeThumbnailBadge',
  'badge-shape.ytBadgeShapeThumbnailDefault',
  'badge-shape.yt-badge-shape--thumbnail',
  'badge-shape',
].join(', ');

const VIEWS_SELECTOR = [
  '#metadata-line > span:first-child',
  '#metadata-line span',
  'yt-content-metadata-view-model span',
  '#metadata span',
].join(', ');

/** Words that mark a metadata line as a view count (never a date). */
const VIEW_WORD_RE =
  /(?:views?|просмотр|visualiz|visualiza|visualizaç|aufrufe|vues|回視聴|再生回数|次观看|观看|조회수)/iu;
const MULTIPLIER_RE = /(?:\d\s*[kmb]\b|тыс|млн|млрд|mil\b|mln|mio|万|亿|億|천|만)/iu;

/**
 * `H:MM:SS` / `M:SS` → seconds, or `null`.
 * @param {unknown} text
 * @returns {number|null}
 */
export function parseDurationText(text) {
  if (typeof text !== 'string') return null;
  const normalized = normalizeDigits(text).trim();
  if (!DURATION_RE.test(normalized)) return null;
  const seconds = normalized.split(':').reduce((total, part) => total * 60 + Number(part), 0);
  return Number.isSafeInteger(seconds) ? seconds : null;
}

/**
 * A localized view count (`1.2M views`, `1,2 млн`, `12 345`) → number, or
 * `null` when the label holds no number we can read. `0 views` is a real
 * zero; an unknown suffix on a non-zero number is not guessed.
 * @param {unknown} text
 * @returns {number|null}
 */
export function parseViewText(text) {
  if (typeof text !== 'string') return null;
  const normalized = normalizeDigits(text).trim();
  const match = LEADING_NUMBER_RE.exec(normalized);
  if (!match) return null;
  // The label may be `1.2M views`: the multiplier is the first word, and the
  // trailing localized word is not part of the number. Try the multiplier
  // first, then the number alone (`12 345 views`).
  const withSuffix = parseCount(`${match[1]}${match[2] ? ` ${match[2]}` : ''}`);
  const numberOnly = parseCount(match[1]);
  const count = withSuffix > 0 ? withSuffix : numberOnly;
  if (!Number.isSafeInteger(count) || count < 0) return null;
  return count;
}

/** The duration badge of a card, in seconds, or null. */
export function durationOf(card) {
  for (const node of card.querySelectorAll(DURATION_SELECTOR)) {
    const seconds = parseDurationText(node.textContent);
    if (seconds != null) return seconds;
  }
  return null;
}

/** The first metadata line that reads as a view count, or null. */
export function viewsOf(card) {
  for (const node of card.querySelectorAll(VIEWS_SELECTOR)) {
    const text = node.textContent || '';
    if (!VIEW_WORD_RE.test(text) && !MULTIPLIER_RE.test(text)) continue;
    const views = parseViewText(text);
    if (views != null) return views;
  }
  return null;
}

/** The first watch/Shorts link of a card, or ''. */
export function hrefOf(card) {
  const link = card.querySelector?.('a[href*="/watch"], a[href*="/shorts/"], a[href*="youtu.be/"]');
  return link?.getAttribute?.('href') || '';
}

/** Normalized badge tokens (`LIVE`, `UPCOMING`, `PREMIERE`) of a card. */
export function badgeTokens(card) {
  const tokens = new Set();
  for (const node of card.querySelectorAll?.('[overlay-style], ytd-badge-supported-renderer, badge-shape') || []) {
    const style = node.getAttribute?.('overlay-style');
    if (style) tokens.add(style.toUpperCase());
    const label = `${node.getAttribute?.('aria-label') || ''} ${node.textContent || ''}`;
    for (const token of ['LIVE', 'UPCOMING', 'PREMIERE']) {
      if (new RegExp(`\\b${token}\\b`, 'iu').test(label)) tokens.add(token);
    }
  }
  if (card.querySelector?.('#upcoming, [overlay-style="UPCOMING"]')) tokens.add('UPCOMING');
  return [...tokens];
}
