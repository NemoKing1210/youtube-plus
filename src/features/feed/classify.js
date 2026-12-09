import { badgeTokens, durationOf, hrefOf } from './parse.js';

/**
 * Feed classification.
 *
 * A card's kind and length bucket decide whether a filter matches it. The
 * decision is pure; the DOM readers live in `parse.js` so tests never need a
 * browser. `unknown` is a real answer: a card without a duration badge is
 * never treated as short, medium or long.
 */

export const BUCKETS = ['short', 'medium', 'long'];
/** Under a minute is short; 20 minutes and over is long. */
export const SHORT_MAX = 60;
export const MEDIUM_MAX = 20 * 60;

export function bucketFor(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return 'unknown';
  if (seconds < SHORT_MAX) return 'short';
  if (seconds <= MEDIUM_MAX) return 'medium';
  return 'long';
}

const KIND_TOKENS = ['LIVE', 'UPCOMING', 'PREMIERE'];

/**
 * Live, upcoming and premieres win over every other signal; a Shorts link wins
 * over a plain video. No duration badge never changes the kind.
 */
export function kindFor({ href = '', badges = [] } = {}) {
  const tokens = new Set((badges || []).map((token) => String(token).toUpperCase()));
  for (const token of KIND_TOKENS) if (tokens.has(token)) return token.toLowerCase();
  if (/\/shorts\//u.test(String(href))) return 'shorts';
  return 'video';
}

export function classify({ href = '', badges = [], seconds = null } = {}) {
  const value = typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
  return { kind: kindFor({ href, badges }), seconds: value, bucket: bucketFor(value) };
}

/** Read one card from the page and classify it. */
export function classifyCard(card) {
  return classify({
    href: hrefOf(card),
    badges: badgeTokens(card),
    seconds: durationOf(card),
  });
}
