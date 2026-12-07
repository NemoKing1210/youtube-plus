/**
 * HTTP breadcrumbs: method, host, path, status and duration only.
 *
 * The query string never reaches the log (it may carry ids, keys or tokens),
 * and so do headers and bodies. This module deliberately imports no GM global,
 * so the InnerTube `fetch` path can use it in the page sandbox.
 */

import { logDebug, logInfo } from './debug.js';

const FALLBACK_ORIGIN = 'https://www.youtube.com';

function target(url) {
  const text = String(url ?? '');
  try {
    const origin =
      typeof location !== 'undefined' && location?.origin ? location.origin : FALLBACK_ORIGIN;
    const parsed = new URL(text, origin);
    return { host: parsed.host, path: parsed.pathname };
  } catch {
    return { host: '', path: text.split('?')[0].slice(0, 200) };
  }
}

/**
 * Record one completed request. `outcome` is `ok | expected | http-error |
 * network | timeout | abort`; successful, expected and intentionally aborted
 * requests stay at debug.
 */
export function logHttp({ method = 'GET', url, status = 0, started, outcome = 'ok' } = {}) {
  try {
    const { host, path } = target(url);
    const details = {
      method,
      host,
      path,
      status,
      outcome,
      ms: Math.max(0, Date.now() - (started ?? Date.now())),
    };
    if (outcome === 'ok' || outcome === 'expected' || outcome === 'abort') {
      logDebug('http', 'request completed', details);
    } else {
      logInfo('http', 'request failed', details);
    }
  } catch {
    /* logging must never break the request it describes */
  }
}
