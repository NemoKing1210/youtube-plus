import { SCRIPT_VERSION } from '../../core/constants.js';
import { redactUrl } from '../../core/logger.js';
import { getLocale } from '../../i18n/index.js';

/** The kind of YouTube page a URL belongs to. */
export function pageType(href) {
  let path = String(href ?? '');
  try {
    path = new URL(path).pathname;
  } catch {
    path = path.split(/[?#]/u)[0];
  }
  if (path === '/watch') return 'watch';
  if (path.startsWith('/shorts/')) return 'shorts';
  if (path === '/results') return 'search';
  if (path.startsWith('/feed/subscriptions')) return 'subscriptions';
  if (path.startsWith('/playlist')) return 'playlist';
  if (
    path.startsWith('/channel/')
    || path.startsWith('/c/')
    || path.startsWith('/user/')
    || path.startsWith('/@')
  ) {
    return 'channel';
  }
  if (path === '/' || path === '') return 'home';
  return 'other';
}

function currentHref() {
  try {
    return typeof location !== 'undefined' && location?.href ? String(location.href) : '';
  } catch {
    return '';
  }
}

/** The manager name and version from `GM_info`, or `unknown`. */
function managerName() {
  try {
    const info = globalThis.GM_info;
    if (!info) return 'unknown';
    const handler = typeof info.scriptHandler === 'string' ? info.scriptHandler.trim() : '';
    const version = typeof info.version === 'string' ? info.version.trim() : '';
    return [handler, version].filter(Boolean).join(' ') || 'unknown';
  } catch {
    return 'unknown';
  }
}

/** A privacy-safe environment snapshot for the boot breadcrumb and reports. */
export function getContext() {
  const href = currentHref();
  return {
    version: SCRIPT_VERSION,
    locale: getLocale(),
    url: redactUrl(href),
    page: pageType(href),
    manager: managerName(),
  };
}
