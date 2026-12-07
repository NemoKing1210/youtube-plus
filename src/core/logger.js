/**
 * Session-only diagnostic store for YouTube Plus.
 *
 * One level gate, one circular buffer, one safe snapshot. Nothing here touches
 * the DOM, storage or the bus: the logger is import-safe at document-start and
 * in Node, so `debug.js` and every feature can record through it.
 */

export const LEVELS = Object.freeze(['off', 'error', 'warn', 'info', 'debug']);
export const DEFAULT_LIMIT = 1000;
export const MIN_LIMIT = 100;
export const MAX_LIMIT = 5000;

const RANK = Object.freeze({ off: 0, error: 1, warn: 2, info: 3, debug: 4 });
const DEDUPE_MS = 1000;
const MAX_MESSAGE = 2000;
const MAX_STACK = 8000;
const MAX_STRING = 4000;
const MAX_KEYS = 50;
const MAX_DEPTH = 4;
const MAX_JSON = 8000;
const REDACTED = '[redacted]';

const SENSITIVE_KEYS = new Set([
  'apikey', 'api_key', 'key', 'token', 'secret', 'password', 'credential',
  'authorization', 'cookie', 'body', 'responsetext', 'response', 'headers',
  'access_token', 'client_secret', 'x-api-key', 'auth_key', 'authkey',
  'tokens', 'cookies',
]);

const SENSITIVE_SUFFIXES = [
  'apikey', 'token', 'secret', 'password', 'credential', 'authorization',
  'cookie', 'key',
];

/** True for a key whose value must never reach the log. */
export function isSensitiveKey(key) {
  const name = String(key ?? '').toLowerCase();
  if (SENSITIVE_KEYS.has(name)) return true;
  return SENSITIVE_SUFFIXES.some((suffix) => name.endsWith(suffix));
}

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */

let config = { level: 'warn', console: true, limit: DEFAULT_LIMIT };

const clampLimit = (raw) => {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return config.limit;
  return Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, Math.round(raw)));
};

export function getConfig() {
  return { ...config };
}

export function getLevel() {
  return config.level;
}

/** True when an entry of `level` is captured at the current setting. */
export function isEnabled(level) {
  if (!LEVELS.includes(level) || level === 'off') return false;
  return RANK[level] <= RANK[config.level];
}

/* ------------------------------------------------------------------ */
/* Ring buffer                                                         */
/* ------------------------------------------------------------------ */

let buffer = new Array(DEFAULT_LIMIT);
let start = 0;
let count = 0;
let seq = 0;
const startedAt = Date.now();

function entriesInternal() {
  const out = [];
  const capacity = buffer.length;
  for (let i = 0; i < count; i += 1) out.push(buffer[(start + i) % capacity]);
  return out;
}

function push(entry) {
  const capacity = buffer.length;
  if (count < capacity) {
    buffer[(start + count) % capacity] = entry;
    count += 1;
    return;
  }
  buffer[start] = entry;
  start = (start + 1) % capacity;
}

function resize() {
  const kept = entriesInternal().slice(-config.limit);
  buffer = new Array(config.limit);
  start = 0;
  count = kept.length;
  for (let i = 0; i < kept.length; i += 1) buffer[i] = kept[i];
}

export function configure(patch = {}) {
  if (patch && LEVELS.includes(patch.level)) config.level = patch.level;
  if (patch && typeof patch.console === 'boolean') config.console = patch.console;
  if (patch && patch.limit !== undefined) {
    const next = clampLimit(patch.limit);
    if (next !== config.limit) {
      config.limit = next;
      resize();
      notify();
    }
  }
  return getConfig();
}

/** Chronological, frozen copies; the store's own array never leaves. */
export function getEntries() {
  return entriesInternal().map((entry) => Object.freeze({ ...entry }));
}

export function clear() {
  buffer = new Array(config.limit);
  start = 0;
  count = 0;
  notify();
}

export function getStartedAt() {
  return startedAt;
}

/* ------------------------------------------------------------------ */
/* Subscribers                                                         */
/* ------------------------------------------------------------------ */

const subscribers = new Set();
let flushScheduled = false;

export function subscribe(fn) {
  if (typeof fn !== 'function') return () => {};
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

function notify() {
  if (!subscribers.size || flushScheduled) return;
  flushScheduled = true;
  queueMicrotask(() => {
    flushScheduled = false;
    for (const fn of [...subscribers]) {
      try {
        fn();
      } catch {
        /* a broken subscriber never reaches the logger */
      }
    }
  });
}

/* ------------------------------------------------------------------ */
/* Safe snapshot                                                       */
/* ------------------------------------------------------------------ */

const truncate = (text, limit) =>
  text.length > limit ? `${text.slice(0, limit)}…` : text;

function domLabel(node) {
  const tag = String(node.nodeName || node.tagName || 'NODE').toUpperCase();
  const id = node.id ? `#${node.id}` : '';
  const className = typeof node.className === 'string' ? node.className : '';
  const classes = className.split(/\s+/).filter(Boolean).map((name) => `.${name}`).join('');
  return `[${tag}${id}${classes}]`;
}

function snapshotError(error, depth, seen) {
  const out = {
    name: truncate(String(error.name ?? 'Error'), MAX_STRING),
    message: truncate(String(error.message ?? ''), MAX_STRING),
  };
  if (typeof error.stack === 'string') out.stack = truncate(error.stack, MAX_STRING);
  let keys = [];
  try {
    keys = Object.keys(error);
  } catch {
    keys = [];
  }
  for (const key of keys.slice(0, MAX_KEYS)) {
    if (key === 'name' || key === 'message' || key === 'stack') continue;
    if (isSensitiveKey(key)) continue;
    try {
      out[key] = snapshot(error[key], depth + 1, seen);
    } catch {
      out[key] = '[Throws]';
    }
  }
  return out;
}

function snapshot(value, depth, seen) {
  if (value === null) return null;
  const type = typeof value;
  if (type === 'string') return truncate(value, MAX_STRING);
  if (type === 'number') return Number.isFinite(value) ? value : String(value);
  if (type === 'boolean') return value;
  if (type === 'undefined') return undefined;
  if (type === 'bigint') return `${value}n`;
  if (type === 'symbol') return String(value);
  if (type === 'function') return `[Function ${value.name || 'anonymous'}]`;
  if (value instanceof Promise) return '[Promise]';
  if (value instanceof Date) {
    try {
      return value.toISOString();
    } catch {
      return '[Date]';
    }
  }
  if (value instanceof Error) {
    if (seen.has(value)) return '[Circular]';
    seen.add(value);
    const out = snapshotError(value, depth, seen);
    seen.delete(value);
    return out;
  }
  if (typeof value === 'object' && value.nodeType === 1) return domLabel(value);
  if (depth >= MAX_DEPTH) return Array.isArray(value) ? `[Array ${value.length}]` : '[Object]';

  if (seen.has(value)) return '[Circular]';
  seen.add(value);
  let out;
  if (Array.isArray(value)) {
    out = value.slice(0, MAX_KEYS).map((item) => {
      try {
        return snapshot(item, depth + 1, seen);
      } catch {
        return '[Throws]';
      }
    });
    if (value.length > MAX_KEYS) out.push(`… ${value.length - MAX_KEYS} more`);
  } else if (value instanceof Map) {
    out = {};
    let index = 0;
    for (const [key, item] of value) {
      if (index >= MAX_KEYS) break;
      index += 1;
      const name = String(key);
      out[name] = isSensitiveKey(name)
        ? REDACTED
        : snapshot(item, depth + 1, seen);
    }
    if (value.size > MAX_KEYS) out['…'] = `${value.size - MAX_KEYS} more`;
  } else if (value instanceof Set) {
    out = [...value].slice(0, MAX_KEYS).map((item) => snapshot(item, depth + 1, seen));
    if (value.size > MAX_KEYS) out.push(`… ${value.size - MAX_KEYS} more`);
  } else {
    out = {};
    let keys = [];
    try {
      keys = Object.keys(value);
    } catch {
      keys = [];
    }
    for (const key of keys.slice(0, MAX_KEYS)) {
      if (isSensitiveKey(key)) {
        out[key] = REDACTED;
        continue;
      }
      try {
        out[key] = snapshot(value[key], depth + 1, seen);
      } catch {
        out[key] = '[Throws]';
      }
    }
    if (keys.length > MAX_KEYS) out['…'] = `${keys.length - MAX_KEYS} more`;
  }
  seen.delete(value);
  return out;
}

/**
 * A bounded, acyclic, redacted snapshot of any value. Never throws: the worst
 * case is `{ unserializable: true }`, which still records that something was
 * passed.
 */
export function safeSnapshot(value) {
  try {
    const result = snapshot(value, 0, new WeakSet());
    let json;
    try {
      json = JSON.stringify(result);
    } catch {
      return { unserializable: true };
    }
    if (typeof json === 'string' && json.length > MAX_JSON) {
      return { truncated: true, preview: json.slice(0, MAX_JSON) };
    }
    return result;
  } catch {
    return { unserializable: true };
  }
}

const STACK_NODES = 100;

/**
 * The first `.stack` in the original details, up to three levels down. The
 * walk shares the snapshot's key budget and adds a total-node cap, so a wide
 * or shared object cannot turn stack extraction into a page freeze.
 */
function stackFrom(value, depth = 0, seen = new WeakSet(), budget = { left: STACK_NODES }) {
  if (!value || typeof value !== 'object' || depth > 3 || budget.left <= 0) return null;
  if (seen.has(value)) return null;
  seen.add(value);
  budget.left -= 1;
  try {
    if (typeof value.stack === 'string' && value.stack) return truncate(value.stack, MAX_STACK);
  } catch {
    return null;
  }
  let keys = [];
  try {
    keys = Object.keys(value);
  } catch {
    return null;
  }
  for (const key of keys.slice(0, MAX_KEYS)) {
    if (isSensitiveKey(key)) continue;
    try {
      const found = stackFrom(value[key], depth + 1, seen, budget);
      if (found) return found;
    } catch {
      /* a throwing getter is not a stack */
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* URLs                                                                */
/* ------------------------------------------------------------------ */

const KEEP_PARAMS = new Set(['v', 't', 'list', 'index', 'lc', 'search_query']);

/** Strip the hash and every query parameter that does not identify content. */
export function redactUrl(url) {
  const text = String(url ?? '');
  try {
    const parsed = new URL(text);
    parsed.hash = '';
    for (const key of [...parsed.searchParams.keys()]) {
      if (!KEEP_PARAMS.has(key)) parsed.searchParams.delete(key);
    }
    return parsed.toString();
  } catch {
    return text.split('?')[0];
  }
}

/* ------------------------------------------------------------------ */
/* Recording                                                           */
/* ------------------------------------------------------------------ */

const signatureOf = (level, area, message, code, details) => {
  let serialized = '';
  try {
    serialized = JSON.stringify(details);
  } catch {
    serialized = '';
  }
  return `${level}|${area}|${message}|${code ?? ''}|${serialized}`;
};

/**
 * Capture one entry. Returns `null` when the level gate rejects it; otherwise
 * the frozen copy that was stored. Identical neighbours within one second
 * coalesce into `repeats` instead of filling the buffer.
 */
export function record({
  level, area = 'core', message = '', code = null, details,
} = {}) {
  if (!isEnabled(level)) return null;

  const now = Date.now();
  const text = truncate(String(message ?? ''), MAX_MESSAGE);
  const entryArea = String(area || 'core');
  const entryCode = code == null ? null : String(code);
  const snapshot = details === undefined ? null : safeSnapshot(details);
  const signature = signatureOf(level, entryArea, text, entryCode, snapshot);

  const previous = count ? buffer[(start + count - 1) % buffer.length] : null;
  if (
    previous
    && previous.signature === signature
    && now - previous.time <= DEDUPE_MS
  ) {
    previous.repeats += 1;
    previous.time = now;
    notify();
    return Object.freeze({ ...previous });
  }

  const entry = {
    id: ++seq,
    time: now,
    level,
    area: entryArea,
    message: text,
    code: entryCode,
    details: snapshot,
    stack: stackFrom(details),
    repeats: 1,
  };
  Object.defineProperty(entry, 'signature', { value: signature, enumerable: false });
  push(entry);
  notify();
  return Object.freeze({ ...entry });
}
