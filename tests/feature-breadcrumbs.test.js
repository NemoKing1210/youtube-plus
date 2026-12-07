import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, clear, getEntries } from '../src/core/logger.js';
import { registerFeature, runFeatureHook } from '../src/core/features.js';

const reset = () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
};

test('feature init is info and apply/scan are debug', () => {
  reset();
  registerFeature({ id: 'probe', order: 10, fields: {}, init() {}, apply() {}, scan() {} });
  runFeatureHook('probe', 'init');
  runFeatureHook('probe', 'apply', {}, null);
  runFeatureHook('probe', 'scan', {});
  const entries = getEntries().filter((entry) => entry.area === 'features');
  assert.deepEqual(entries.map((entry) => entry.level), ['info', 'debug', 'debug']);
  assert.equal(entries[0].details.feature, 'probe');
  assert.equal(entries[1].details.hook, 'apply');
});

test('a failing hook still logs the error and does not throw', () => {
  reset();
  registerFeature({
    id: 'broken', order: 11, fields: {},
    scan() { throw new Error('boom'); },
  });
  assert.doesNotThrow(() => runFeatureHook('broken', 'scan', {}));
  assert.equal(getEntries().some((entry) => entry.level === 'error'), true);
});
