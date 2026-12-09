import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearSelection,
  invertSelection,
  itemKey,
  rangeSelection,
  selectAll,
  selectionTotals,
  toggleSelection,
} from '../src/features/playlists/selection.js';

const items = [
  { videoId: 'aaaaaaaaaaa', seconds: 60 },
  { videoId: 'bbbbbbbbbbb', seconds: 120 },
  { videoId: 'ccccccccccc', seconds: null },
];

test('a row key pairs its video id with its position', () => {
  assert.equal(itemKey({ videoId: 'aaaaaaaaaaa' }, 0), 'aaaaaaaaaaa-0');
  assert.equal(itemKey({}, 3), 'item-3');
  assert.equal(itemKey(null, 1), 'item-1');
});

test('toggle adds and removes one key without touching the rest', () => {
  const first = toggleSelection(new Set(), 'a-0');
  assert.deepEqual([...first], ['a-0']);
  const second = toggleSelection(first, 'b-1');
  assert.deepEqual([...second], ['a-0', 'b-1']);
  assert.deepEqual([...toggleSelection(second, 'a-0')], ['b-1']);
  assert.deepEqual([...first], ['a-0']);
});

test('select all, invert and clear cover exactly the loaded rows', () => {
  const all = selectAll(items);
  assert.deepEqual([...all], ['aaaaaaaaaaa-0', 'bbbbbbbbbbb-1', 'ccccccccccc-2']);
  const inverted = invertSelection(new Set(['aaaaaaaaaaa-0']), items);
  assert.deepEqual([...inverted], ['bbbbbbbbbbb-1', 'ccccccccccc-2']);
  assert.equal(clearSelection().size, 0);
});

test('a shift range follows page order and keeps the earlier selection', () => {
  const range = rangeSelection(new Set(['ccccccccccc-2']), items, 'aaaaaaaaaaa-0', 'bbbbbbbbbbb-1');
  assert.deepEqual([...range], ['ccccccccccc-2', 'aaaaaaaaaaa-0', 'bbbbbbbbbbb-1']);
  const backwards = rangeSelection(new Set(), items, 'ccccccccccc-2', 'aaaaaaaaaaa-0');
  assert.deepEqual([...backwards], ['aaaaaaaaaaa-0', 'bbbbbbbbbbb-1', 'ccccccccccc-2']);
  const missing = rangeSelection(new Set(), items, 'missing', 'aaaaaaaaaaa-0');
  assert.equal(missing.size, 0);
});

test('totals count only selected rows and know when a duration is missing', () => {
  const totals = selectionTotals(items, new Set(['aaaaaaaaaaa-0', 'bbbbbbbbbbb-1']));
  assert.deepEqual(totals, { count: 2, seconds: 180, known: true });
  const partial = selectionTotals(items, new Set(['aaaaaaaaaaa-0', 'ccccccccccc-2']));
  assert.deepEqual(partial, { count: 2, seconds: 60, known: true });
  const none = selectionTotals(items, new Set());
  assert.deepEqual(none, { count: 0, seconds: 0, known: true });
});