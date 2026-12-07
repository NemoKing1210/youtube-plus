import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, clear, getEntries } from '../src/core/logger.js';
import { Codes, logDebug, logError, logInfo, logWarn } from '../src/core/debug.js';

const reset = () => {
  clear();
  configure({ level: 'warn', console: true, limit: 1000 });
  delete globalThis.window;
};

function captureConsole() {
  const original = { error: console.error, warn: console.warn, info: console.info };
  const calls = [];
  console.error = (...args) => calls.push(['error', ...args]);
  console.warn = (...args) => calls.push(['warn', ...args]);
  console.info = (...args) => calls.push(['info', ...args]);
  return { calls, restore: () => Object.assign(console, original) };
}

test('logError records the code, stack and mapped area', () => {
  reset();
  logError(Codes.PLAYER_APPLY, 'failed', { error: new Error('boom') });
  const [entry] = getEntries();
  assert.equal(entry.level, 'error');
  assert.equal(entry.code, 'YP-1201');
  assert.equal(entry.area, 'player');
  assert.match(entry.stack, /boom/);
});

test('the level gates warnings, info and debug recording', () => {
  reset();
  configure({ level: 'error' });
  logWarn(Codes.PLAYER_APPLY, 'w');
  logInfo('player', 'i');
  logDebug('player', 'd');
  assert.equal(getEntries().length, 0);
  configure({ level: 'info' });
  logInfo('player', 'i');
  assert.equal(getEntries().length, 1);
  configure({ level: 'debug' });
  logDebug('player', 'd');
  assert.equal(getEntries().length, 2);
});

test('codes map to their feature area', () => {
  reset();
  logError(Codes.TRANSLATE_API, 'x');
  logError(Codes.CARDS_APPLY, 'x');
  assert.deepEqual(getEntries().map((entry) => entry.area), ['translate', 'cards']);
});

test('console output follows the level and the console switch', () => {
  reset();
  const spy = captureConsole();
  try {
    configure({ level: 'warn', console: true });
    logError(Codes.PLAYER_APPLY, 'e');
    logWarn(Codes.PLAYER_APPLY, 'w');
    logInfo('player', 'i');
    assert.deepEqual(spy.calls.map(([kind]) => kind), ['error', 'warn']);
    configure({ level: 'error' });
    logWarn(Codes.PLAYER_APPLY, 'w');
    assert.equal(spy.calls.length, 2);
    configure({ console: false });
    logError(Codes.PLAYER_APPLY, 'e');
    assert.equal(spy.calls.length, 2);
  } finally {
    spy.restore();
  }
});

test('the legacy verbose window flag prints info without capturing it', () => {
  reset();
  const spy = captureConsole();
  try {
    globalThis.window = { __YP_DEBUG__: true };
    configure({ level: 'warn', console: true });
    logInfo('player', 'trace');
    assert.equal(getEntries().length, 0);
    assert.deepEqual(spy.calls.map(([kind]) => kind), ['info']);
  } finally {
    spy.restore();
    delete globalThis.window;
  }
});

test('a missing window and localStorage do not throw', () => {
  reset();
  assert.doesNotThrow(() => logInfo('core', 'x'));
});
