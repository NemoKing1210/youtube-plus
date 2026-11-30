/**
 * Channel landing tab: open a channel on the tab the user chose instead of
 * YouTube's Home tab.
 *
 * Only a channel root (`/@handle`, `/channel/ID`, `/c/name`, `/user/name`),
 * with an optional trailing slash and the legacy `/featured` suffix, is a
 * candidate. Every tab path is excluded, which is also what makes a redirect
 * loop impossible: the target we build never matches the matcher again.
 * Query and hash are preserved by the caller through `channelRedirect`.
 */

/** The landing choices; `default` keeps YouTube's behavior. */
export const CHANNEL_TABS = [
  'default',
  'videos',
  'shorts',
  'playlists',
  'streams',
  'community',
  'about',
];

const ROOT = '(?:@[A-Za-z0-9._-]+|channel/[A-Za-z0-9_-]+|(?:c|user)/[^/%?#]+)';
const CHANNEL_ROOT = new RegExp(`^/${ROOT}/?$`, 'u');
const CHANNEL_FEATURED = new RegExp(`^/${ROOT}/featured/?$`, 'u');

/**
 * The path a channel root should open, or `null` when nothing should happen.
 *
 * @param {string} pathname  `location.pathname` (no query or hash)
 * @param {string} tab       one of `CHANNEL_TABS`
 * @returns {string|null}
 */
export function channelTabTarget(pathname, tab) {
  if (!CHANNEL_TABS.includes(tab) || tab === 'default') return null;
  const path = String(pathname ?? '');
  // Percent-encoding in a channel root is rare and rebuilding it is risky, so
  // leave such a URL exactly as YouTube produced it.
  if (!path || path.includes('%')) return null;
  if (CHANNEL_FEATURED.test(path)) {
    return `${path.replace(/\/featured\/?$/u, '')}/${tab}`;
  }
  if (!CHANNEL_ROOT.test(path)) return null;
  return `${path.replace(/\/+$/u, '')}/${tab}`;
}

/**
 * The full path (query and hash included) for a redirect, or `''`.
 * @param {{ pathname?: string, search?: string, hash?: string }} locationLike
 * @param {string} tab
 * @returns {string}
 */
export function channelRedirect({ pathname = '', search = '', hash = '' } = {}, tab) {
  const target = channelTabTarget(pathname, tab);
  if (!target) return '';
  return `${target}${search || ''}${hash || ''}`;
}
