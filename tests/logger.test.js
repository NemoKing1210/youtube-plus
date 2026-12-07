import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LIMIT, LEVELS, clear, configure, getConfig, getEntries,
  isSensitiveKey, record, redactUrl, safeSnapshot, subscribe,
} from '../src/core/logger.js';

const reset = () => {
  clear();
  configure({ level: 'warn', console: true, limit: DEFAULT_LIMIT });
};
const tick = () => new Promise((resolve) => queueMicrotask(resolve));

test('defaults are warn, console on and a 1000-entry limit', () => {
  reset();
  assert.deepEqual(LEVELS, ['off', 'error', 'warn', 'info', 'debug']);
  assert.deepEqual(getConfig(), { level: 'warn', console: true, limit: 1000 });
});

test('the level gates new entries and off captures nothing', () => {
  reset();
  configure({ level: 'info' });
  for (const level of ['error', 'warn', 'info', 'debug']) {
    record({ level, area: 'core', message: level });
  }
  assert.deepEqual(getEntries().map((entry) => entry.level), ['error', 'warn', 'info']);
  clear();
  configure({ level: 'off' });
  record({ level: 'error', area: 'core', message: 'no' });
  assert.equal(getEntries().length, 0);
});

test('the ring buffer drops the oldest entry at the cap', () => {
  reset();
  configure({ limit: 100 });
  for (let i = 1; i <= 101; i += 1) {
    record({ level: 'warn', area: 'core', message: String(i) });
  }
  const entries = getEntries();
  assert.equal(entries.length, 100);
  assert.equal(entries[0].message, '2');
  assert.equal(entries[99].message, '101');
});

test('lowering the limit trims the oldest entries immediately', () => {
  reset();
  configure({ limit: 102 });
  for (let i = 1; i <= 102; i += 1) {
    record({ level: 'warn', area: 'core', message: String(i) });
  }
  configure({ limit: 100 });
  const entries = getEntries();
  assert.equal(entries.length, 100);
  assert.deepEqual(entries.map((entry) => entry.message).slice(0, 2), ['3', '4']);
  assert.equal(entries[99].message, '102');
});

test('entries are frozen and returned as a copy', () => {
  reset();
  record({ level: 'warn', area: 'core', message: 'x' });
  const first = getEntries();
  assert.equal(Object.isFrozen(first[0]), true);
  first.push('nope');
  assert.equal(getEntries().length, 1);
});

test('subscribers are notified once per microtask and isolated', async () => {
  reset();
  let calls = 0;
  let throwing = 0;
  const unsubscribe = subscribe(() => { calls += 1; });
  subscribe(() => { throwing += 1; throw new Error('subscriber'); });
  record({ level: 'warn', area: 'core', message: 'a' });
  record({ level: 'warn', area: 'core', message: 'b' });
  assert.equal(calls, 0);
  await tick();
  assert.equal(calls, 1);
  assert.equal(throwing, 1);
  unsubscribe();
});

test('identical entries within one second coalesce into repeats', () => {
  reset();
  configure({ level: 'debug' });
  record({ level: 'warn', area: 'core', message: 'same', details: { a: 1 } });
  record({ level: 'warn', area: 'core', message: 'same', details: { a: 1 } });
  record({ level: 'warn', area: 'core', message: 'other' });
  const entries = getEntries();
  assert.equal(entries.length, 2);
  assert.equal(entries[0].repeats, 2);
});

test('error details drop payload keys at every depth', () => {
  reset();
  const cause = new Error('inner');
  cause.headers = { cookie: 'secret' };
  const error = new Error('boom');
  error.code = 'X';
  error.body = 'secret body';
  error.cause = cause;
  record({ level: 'error', area: 'core', message: 'failed', details: { error } });
  const [entry] = getEntries();
  assert.match(entry.stack, /boom/);
  assert.equal(entry.details.error.body, undefined);
  assert.equal(entry.details.error.headers, undefined);
  assert.equal(entry.details.error.cause.headers, undefined);
});

test('sensitive keys are redacted, ordinary keys are not', () => {
  reset();
  record({
    level: 'warn',
    area: 'core',
    message: 'x',
    details: { apiKey: 's', nested: { token: 't' }, hotkeysEnabled: true },
  });
  const { details } = getEntries()[0];
  assert.equal(details.apiKey, '[redacted]');
  assert.equal(details.nested.token, '[redacted]');
  assert.equal(details.hotkeysEnabled, true);
});

test('isSensitiveKey names the redacted fields and leaves hotkeys alone', () => {
  for (const key of ['apiKey', 'api_key', 'key', 'deeplToken', 'secret', 'password',
    'authorization', 'cookie', 'body', 'responseText', 'headers']) {
    assert.equal(isSensitiveKey(key), true, key);
  }
  for (const key of ['deeplKey', 'openaiKey', 'deeplAPIKey', 'x-api-key', 'auth_key',
    'access_token', 'client_secret', 'tokens', 'cookies', 'refreshToken']) {
    assert.equal(isSensitiveKey(key), true, key);
  }
  for (const key of ['hotkeys', 'hotkeysEnabled', 'keyboard', 'apiUrl', 'message']) {
    assert.equal(isSensitiveKey(key), false, key);
  }
});

test('a provider key in details is redacted before it can be copied', () => {
  reset();
  record({
    level: 'warn',
    area: 'settings',
    message: 'settings changed',
    details: { providerConfig: { deepl: { deeplKey: 'sk-SECRET', apiKey: 'sk-2' } } },
  });
  const { details } = getEntries()[0];
  assert.equal(details.providerConfig.deepl.deeplKey, '[redacted]');
  assert.equal(details.providerConfig.deepl.apiKey, '[redacted]');
  assert.doesNotMatch(JSON.stringify(details), /sk-SECRET|sk-2/);
});

test('stack extraction stays bounded on wide hostile details', () => {
  reset();
  let reads = 0;
  const wide = {};
  for (let i = 0; i < 500; i += 1) {
    Object.defineProperty(wide, `k${i}`, {
      enumerable: true,
      get() {
        reads += 1;
        return { nested: { deeper: { leaf: i } } };
      },
    });
  }
  record({ level: 'error', area: 'core', message: 'wide', details: wide });
  assert.ok(reads <= 200, `stack extraction read ${reads} keys`);
});

test('hostile values never throw: cycles, DOM, long strings, throwing getters', () => {
  reset();
  const cycle = { name: 'loop' };
  cycle.self = cycle;
  const long = 'x'.repeat(5000);
  const hostile = {};
  Object.defineProperty(hostile, 'bad', { enumerable: true, get() { throw new Error('getter'); } });
  const dom = { nodeType: 1, nodeName: 'DIV', id: 'x', className: 'a b' };
  record({ level: 'warn', area: 'core', message: 'x', details: { cycle, long, hostile, dom } });
  const { details } = getEntries()[0];
  assert.equal(details.cycle.self, '[Circular]');
  assert.equal(details.long.length <= 4001, true);
  assert.match(details.dom, /DIV#x/);
  assert.equal(typeof details.hostile.bad, 'string');
});

test('redactUrl strips tracking parameters and the hash', () => {
  assert.equal(
    redactUrl('https://www.youtube.com/watch?v=abc&si=track&t=10#x'),
    'https://www.youtube.com/watch?v=abc&t=10',
  );
  assert.equal(redactUrl('not a url?si=1').includes('si=1'), false);
});

test('safeSnapshot handles primitives, arrays and maps', () => {
  assert.equal(safeSnapshot('x'), 'x');
  assert.deepEqual(safeSnapshot(new Map([['a', 1]])), { a: 1 });
  assert.equal(safeSnapshot([1, 2]).length, 2);
});
