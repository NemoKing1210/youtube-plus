import test from 'node:test';
import assert from 'node:assert/strict';
import { nativeRelevantChanges } from '../src/features/commentKit/changes.js';

/**
 * The observer scope is the difference between one re-extraction per loaded
 * batch and one per avatar `src` / timestamp / like-counter rewrite. These
 * tests pin the decision, which runs on every mutation batch.
 */

const native = (own = false) => ({ nodeType: 1, closest: (selector) => (own ? {} : null) });
const record = (overrides = {}) => ({
  type: 'childList',
  target: native(),
  addedNodes: [],
  removedNodes: [],
  ...overrides,
});

test('a new native comment counts as a relevant change', () => {
  const node = native();
  assert.equal(nativeRelevantChanges([record({ addedNodes: [node] })]), true);
});

test('a removed native comment counts as a relevant change', () => {
  assert.equal(nativeRelevantChanges([record({ removedNodes: [native()] })]), true);
});

test('attribute and character-data rewrites alone never trigger a rescan', () => {
  const records = [
    record({ type: 'attributes', addedNodes: [], removedNodes: [] }),
    record({ type: 'characterData', addedNodes: [], removedNodes: [] }),
  ];
  assert.equal(nativeRelevantChanges(records), false);
});

test('our own injected nodes never trigger a rescan', () => {
  assert.equal(nativeRelevantChanges([record({ addedNodes: [native(true)] })]), false);
  assert.equal(nativeRelevantChanges([record({ target: native(true), addedNodes: [native()] })]), false);
});

test('an empty batch is ignored', () => {
  assert.equal(nativeRelevantChanges([]), false);
});
