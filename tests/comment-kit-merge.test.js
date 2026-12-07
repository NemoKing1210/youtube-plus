import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeComments, mergeThreads, orderComments } from '../src/features/commentKit/merge.js';

const record = (id, over = {}) => ({ id, author: 'A', text: id, order: 0, isReply: false, parentId: '', ...over });

test('merging appends new ids once and keeps existing objects by reference', () => {
  const first = mergeComments([], [record('a'), record('b')]);
  const second = mergeComments(first.comments, [record('b'), record('c')]);
  assert.deepEqual(second.comments.map((c) => c.id), ['a', 'b', 'c']);
  assert.equal(second.comments[1], first.comments[1]);
  assert.equal(second.added, 1);
  assert.deepEqual(second.comments.map((c) => c.order), [0, 1, 2]);
});

test('includeReplies false drops reply records from the merged list', () => {
  const merged = mergeComments([], [record('a'), record('a.r', { isReply: true, parentId: 'a' })],
    { includeReplies: false });
  assert.deepEqual(merged.comments.map((c) => c.id), ['a']);
});

test('replies are indexed by parent id', () => {
  const merged = mergeComments([], [record('a'), record('a.r', { isReply: true, parentId: 'a' })]);
  assert.deepEqual(merged.repliesByParent.get('a').map((c) => c.id), ['a.r']);
});

test('a reply whose parent is unknown stays out of every thread until the parent arrives', () => {
  const merged = mergeComments([], [record('x.r', { isReply: true, parentId: 'x' })]);
  assert.equal(merged.comments.length, 1);
  assert.equal(merged.repliesByParent.size, 0);
  const later = mergeComments(merged.comments, [record('x')]);
  assert.deepEqual(later.repliesByParent.get('x').map((c) => c.id), ['x.r']);
});

test('duplicate ids from a later page keep the first object', () => {
  const first = mergeComments([], [record('a', { text: 'first' })]);
  const second = mergeComments(first.comments, [record('a', { text: 'later' })]);
  assert.equal(second.comments.length, 1);
  assert.equal(second.comments[0].text, 'first');
  assert.equal(second.added, 0);
});

test('order is sequential and assigned only where it changes', () => {
  const ordered = orderComments([record('a', { order: 5 }), record('b', { order: 5 })]);
  assert.deepEqual(ordered.map((c) => c.order), [0, 1]);
  const same = [record('a', { order: 0 }), record('b', { order: 1 })];
  assert.equal(orderComments(same)[0], same[0]);
});

test('mergeThreads re-extracts only replaced or new native threads', () => {
  const nodeA = { id: 'node-a' };
  const nodeB = { id: 'node-b' };
  const previous = new Map([['a', { record: record('a'), node: nodeA }]]);
  let calls = 0;
  const extract = (node) => { calls += 1; return { record: record(node.id), node }; };
  const merged = mergeThreads(previous, [nodeA, nodeB], extract);
  assert.equal(calls, 1, 'only the new thread is extracted');
  assert.equal(merged.get('a').node, nodeA);
  assert.equal(merged.get('node-b').node, nodeB);
});

test('mergeThreads drops entries whose node is gone from the DOM', () => {
  const nodeA = { id: 'node-a' };
  const previous = new Map([['a', { record: record('a'), node: nodeA }]]);
  const merged = mergeThreads(previous, [], () => null);
  assert.equal(merged.size, 0);
});
