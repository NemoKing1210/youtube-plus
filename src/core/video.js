/**
 * Video id extraction from a link.
 *
 * Shared by the cards watched mark and the playlist tools, so both agree on
 * what counts as the same video. Returns `null` for anything that is not a
 * YouTube video link.
 */

/**
 * The video id a card link points at, or null for anything else.
 * @param {unknown} href
 * @returns {string|null}
 */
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
