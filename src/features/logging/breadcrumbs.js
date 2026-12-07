/**
 * Breadcrumbs: the trail of events that leads to an error.
 *
 * Everything here comes from the existing bus, plus one delegated click
 * listener scoped to the settings rail. Values are summarized, never dumped:
 * credentials are redacted, list contents become a count, URLs lose their
 * tracking parameters.
 */

import { on } from '../../core/bus.js';
import { logDebug, logInfo } from '../../core/debug.js';
import { isSensitiveKey, redactUrl } from '../../core/logger.js';

const SETTINGS_FLUSH_MS = 400;
const SCAN_THROTTLE_MS = 5000;
const MAX_LABEL = 80;
const MAX_VALUE = 200;

const isPlainObject = (value) => {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const itemCount = (value) => {
  if (Array.isArray(value)) return value.length;
  if (value instanceof Map || value instanceof Set) return value.size;
  return 0;
};

const shorten = (text) =>
  text.length > MAX_VALUE ? `${text.slice(0, MAX_VALUE)}…` : text;

/** One leaf of a settings diff, with secrets and tracking params removed. */
function summarizeValue(path, value) {
  const key = String(path).split('.').pop() || '';
  if (isSensitiveKey(key)) return '[redacted]';
  if (key.toLowerCase().endsWith('url') && typeof value === 'string') return redactUrl(value);
  if (typeof value === 'string') return shorten(value);
  if (Array.isArray(value) || value instanceof Map || value instanceof Set) {
    return { items: itemCount(value) };
  }
  if (isPlainObject(value)) return { items: Object.keys(value).length };
  return value;
}

function sameValue(a, b) {
  if (a === b) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function diffValue(path, before, after, out) {
  if (isPlainObject(before) && isPlainObject(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const key of keys) {
      diffValue(path ? `${path}.${key}` : key, before[key], after[key], out);
    }
    return;
  }
  if (sameValue(before, after)) return;
  if (
    Array.isArray(before) || Array.isArray(after)
    || before instanceof Map || after instanceof Map
    || before instanceof Set || after instanceof Set
  ) {
    out[path] = { items: itemCount(after) || itemCount(before) };
    return;
  }
  out[path] = { from: summarizeValue(path, before), to: summarizeValue(path, after) };
}

/**
 * Changed settings as `[{ section, fields }]`; `fields` maps dotted paths to
 * `{ from, to }` or `{ items: n }`. Sections without a change are omitted.
 */
export function settingsChanges(prev, next) {
  const before = isPlainObject(prev) ? prev : {};
  const after = isPlainObject(next) ? next : {};
  const changes = [];
  const sections = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const section of sections) {
    const fields = {};
    diffValue('', before[section], after[section], fields);
    if (Object.keys(fields).length) changes.push({ section, fields });
  }
  return changes;
}

/** The accessible label and optional action of a button inside `root`. */
export function buttonBreadcrumb(target, root) {
  try {
    const button = target?.closest?.('button');
    if (!button || !root?.contains?.(button)) return null;
    const raw =
      button.getAttribute?.('aria-label')
      || button.getAttribute?.('title')
      || button.title
      || button.textContent
      || '';
    const label = String(raw).replace(/\s+/gu, ' ').trim().slice(0, MAX_LABEL);
    const action = button.dataset?.ypAction;
    return action ? { label, action } : { label };
  } catch {
    return null;
  }
}

function installClickBreadcrumbs() {
  try {
    document.addEventListener?.(
      'click',
      (event) => {
        try {
          const root = document.getElementById?.('yp-settings-root');
          const breadcrumb = buttonBreadcrumb(event.target, root);
          if (breadcrumb) logDebug('ui', 'button clicked', breadcrumb);
        } catch {
          /* a broken click breadcrumb never breaks the click */
        }
      },
      true,
    );
  } catch {
    /* document may not exist yet at document-start */
  }
}

let installed = false;

/** Subscribe the breadcrumb sources once; the feature lives for the page. */
export function installBreadcrumbs() {
  if (installed) return;
  installed = true;

  // Settings: merge changes per section and flush in one short batch.
  const pending = new Map();
  let flushTimer = 0;
  const flushSettings = () => {
    flushTimer = 0;
    for (const [section, fields] of pending) {
      logInfo('settings', 'settings changed', { section, fields });
    }
    pending.clear();
  };
  on('settings:changed', ({ prev, next } = {}) => {
    for (const { section, fields } of settingsChanges(prev, next)) {
      pending.set(section, { ...(pending.get(section) || {}), ...fields });
    }
    if (pending.size && !flushTimer) {
      flushTimer = setTimeout(flushSettings, SETTINGS_FLUSH_MS);
      flushTimer?.unref?.();
    }
  });

  let lastUrl = '';
  try {
    lastUrl = typeof location !== 'undefined' && location?.href ? String(location.href) : '';
  } catch {
    lastUrl = '';
  }
  on('navigate', (url) => {
    const nextUrl = String(url ?? '');
    if (!nextUrl || nextUrl === lastUrl) return;
    logInfo('navigation', 'navigated', { from: redactUrl(lastUrl), to: redactUrl(nextUrl) });
    lastUrl = nextUrl;
  });

  on('panel:state', (open) => logInfo('ui', open ? 'settings opened' : 'settings closed'));
  on('theme', (theme) => logInfo('theme', 'theme changed', { theme: String(theme ?? '') }));

  let lastScan = 0;
  let suppressed = 0;
  on('scan', () => {
    const now = Date.now();
    if (now - lastScan < SCAN_THROTTLE_MS) {
      suppressed += 1;
      return;
    }
    lastScan = now;
    const details = suppressed ? { suppressed } : undefined;
    suppressed = 0;
    logDebug('scan', 'dom changed', details);
  });

  installClickBreadcrumbs();
}
