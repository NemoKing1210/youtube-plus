import assert from 'node:assert/strict';
import test from 'node:test';
import { reuseCommentRecords, rowInputsMatch, snapshotRowInputs } from '../src/features/commentKit/row-state.js';
import { reconcileChildren } from '../src/utils/dom.js';

/**
 * Minimal parent node with the four DOM operations `reconcileChildren` uses.
 * Mutation counting lets us prove that an unchanged order is a no-op.
 */
class FakeNode {
  constructor(name) {
    this.name = name;
    this.children = [];
    this.parentNode = null;
    this.mutations = 0;
  }

  get firstChild() {
    return this.children[0] || null;
  }

  get nextSibling() {
    const siblings = this.parentNode?.children;
    if (!siblings) return null;
    return siblings[siblings.indexOf(this) + 1] || null;
  }

  insertBefore(node, ref) {
    if (node.parentNode) node.parentNode.removeChild(node);
    const at = ref == null ? this.children.length : this.children.indexOf(ref);
    if (at < 0) throw new Error('ref is not a child');
    this.children.splice(at, 0, node);
    node.parentNode = this;
    this.mutations += 1;
    return node;
  }

  removeChild(node) {
    const at = this.children.indexOf(node);
    if (at < 0) throw new Error('node is not a child');
    this.children.splice(at, 1);
    node.parentNode = null;
    this.mutations += 1;
    return node;
  }

  append(...nodes) {
    for (const node of nodes) this.insertBefore(node, null);
  }
}

function setup(...names) {
  const list = new FakeNode('list');
  const nodes = names.map((name) => new FakeNode(name));
  list.append(...nodes);
  list.mutations = 0;
  return { list, nodes };
}

const names = (node) => node.children.map((child) => child.name);

test('reconcileChildren leaves an already ordered list untouched', () => {
  const { list, nodes } = setup('a', 'b', 'c');
  reconcileChildren(list, nodes);
  assert.deepEqual(names(list), ['a', 'b', 'c']);
  for (let index = 0; index < nodes.length; index += 1) assert.equal(list.children[index], nodes[index]);
  assert.equal(list.mutations, 0);
});

test('reconcileChildren reorders by moving the same nodes', () => {
  const { list, nodes } = setup('a', 'b', 'c');
  reconcileChildren(list, [nodes[2], nodes[0], nodes[1]]);
  assert.deepEqual(names(list), ['c', 'a', 'b']);
  assert.equal(list.children[0], nodes[2]);
  assert.equal(list.children[1], nodes[0]);
  assert.equal(list.children[2], nodes[1]);
});

test('reconcileChildren inserts new nodes between reused ones', () => {
  const { list, nodes } = setup('a', 'c');
  const fresh = new FakeNode('b');
  reconcileChildren(list, [nodes[0], fresh, nodes[1]]);
  assert.deepEqual(names(list), ['a', 'b', 'c']);
  assert.equal(list.children[0], nodes[0]);
  assert.equal(list.children[2], nodes[1]);
});

test('reconcileChildren detaches nodes missing from the new order', () => {
  const { list, nodes } = setup('a', 'b', 'c');
  reconcileChildren(list, [nodes[1]]);
  assert.deepEqual(names(list), ['b']);
  assert.equal(nodes[0].parentNode, null);
  assert.equal(nodes[2].parentNode, null);
});

test('reconcileChildren clears the parent for an empty order', () => {
  const { list, nodes } = setup('a', 'b');
  reconcileChildren(list, []);
  assert.deepEqual(names(list), []);
  assert.equal(nodes[0].parentNode, null);
  assert.equal(nodes[1].parentNode, null);
});

const item = { id: 'c1' };
const query = { text: 'x', regex: false };

function data(overrides = {}) {
  return {
    watch: true,
    duration: 120,
    filterRevision: 1,
    settings: { includeReplies: false },
    commentNodes: new Map([[item.id, { node: 1 }]]),
    repliesByParent: new Map([[item.id, []]]),
    ...overrides,
  };
}

test('a filter revision or row mode change makes the snapshot stale', () => {
  const thread = { open: false, failed: false, loader: null };
  const current = data();
  const snapshot = snapshotRowInputs(item, current, query, thread, 'normal');
  assert.equal(rowInputsMatch(snapshot, item, current, query, thread, 'normal'), true);
  assert.equal(rowInputsMatch(snapshot, item, { ...current, filterRevision: 2 }, query, thread, 'normal'), false);
  assert.equal(rowInputsMatch(snapshot, item, current, query, thread, 'mark'), false);
});

test('rowInputsMatch accepts an unchanged snapshot', () => {
  const thread = { open: false, failed: false, loader: null };
  const current = data();
  const snapshot = snapshotRowInputs(item, current, query, thread);
  assert.equal(rowInputsMatch(snapshot, item, current, query, thread), true);
});

test('reuseCommentRecords keeps unchanged objects and adopts changed records', () => {
  const first = [{ id: 'a', text: 'x' }, { id: 'b', text: 'y' }];
  const next = [
    { id: 'a', text: 'x' },
    { id: 'b', text: 'z' },
    { id: 'c', text: 'w' },
  ];
  const merged = reuseCommentRecords(first, next);
  assert.equal(merged[0], first[0]);
  assert.equal(merged[1], next[1]);
  assert.equal(merged[2], next[2]);
  assert.notEqual(merged[1], first[1]);
});

test('reuseCommentRecords follows a reordered list without cloning records', () => {
  const first = [{ id: 'a', text: 'x' }, { id: 'b', text: 'y' }];
  const merged = reuseCommentRecords(first, [{ id: 'b', text: 'y' }, { id: 'a', text: 'x' }]);
  assert.equal(merged[0], first[1]);
  assert.equal(merged[1], first[0]);
});

test('rowInputsMatch treats an equal reply array from a new scan as unchanged', () => {
  const thread = { open: false, failed: false, loader: null };
  const reply = { id: 'r1' };
  const current = data({ repliesByParent: new Map([[item.id, [reply]]]) });
  const snapshot = snapshotRowInputs(item, current, query, thread);
  const again = { ...current, repliesByParent: new Map([[item.id, [reply]]]) };
  assert.equal(rowInputsMatch(snapshot, item, again, query, thread), true);
});

test('rowInputsMatch ignores query identity when the highlight inputs match', () => {
  const thread = { open: false, failed: false, loader: null };
  const current = data();
  const snapshot = snapshotRowInputs(item, current, query, thread);
  assert.equal(rowInputsMatch(snapshot, item, current, { ...query }, thread), true);
  assert.equal(rowInputsMatch(snapshot, item, current, undefined, thread), false);
});

test('rowInputsMatch detects every rendered dependency', () => {
  const thread = { open: false, failed: false, loader: null };
  const current = data();
  const snapshot = snapshotRowInputs(item, current, query, thread);
  const cases = {
    item: [{ id: item.id }, current, query, thread],
    queryText: [item, current, { ...query, text: 'y' }, thread],
    queryRegex: [item, current, { ...query, regex: true }, thread],
    commentNode: [item, { ...current, commentNodes: new Map([[item.id, { node: 2 }]]) }, query, thread],
    replies: [item, { ...current, repliesByParent: new Map([[item.id, [{ id: 'r1' }]]]) }, query, thread],
    watch: [item, { ...current, watch: false }, query, thread],
    duration: [item, { ...current, duration: 121 }, query, thread],
    includeReplies: [item, { ...current, settings: { includeReplies: true } }, query, thread],
    showFiltered: [item, { ...current, showFiltered: true }, query, thread],
    open: [item, current, query, { ...thread, open: true }],
    failed: [item, current, query, { ...thread, failed: true }],
    loading: [item, current, query, { ...thread, loader: { stop() {} } }],
    replyAction: [item, { ...current, replySource: () => ({ api: true }) }, query, thread],
  };
  for (const [name, args] of Object.entries(cases)) {
    assert.equal(rowInputsMatch(snapshot, ...args), false, name);
  }
});

test('snapshotRowInputs treats absent maps and thread state as empty', () => {
  const empty = data({ commentNodes: new Map(), repliesByParent: new Map() });
  const snapshot = snapshotRowInputs(item, empty, query, undefined);
  assert.equal(snapshot.commentNode, null);
  assert.equal(snapshot.replies, null);
  assert.equal(snapshot.open, false);
  assert.equal(snapshot.failed, false);
  assert.equal(snapshot.loading, false);
  assert.equal(rowInputsMatch(snapshot, item, empty, query, undefined), true);
});
