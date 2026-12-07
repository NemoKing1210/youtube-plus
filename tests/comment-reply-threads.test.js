import assert from 'node:assert/strict';
import test from 'node:test';
import { createReplyThreads } from '../src/features/commentKit/reply-threads.js';

const settle = () => new Promise((done) => setTimeout(done, 0));

test('the API is preferred over a native reply control when it has a token', async () => {
  const apiCalls = [];
  const threads = createReplyThreads((id) => ({ count: 0, targetNode: {}, api: true }), () => {}, {
    loadReplies: async (id) => { apiCalls.push(id); return true; },
  });
  threads.load('c1');
  await settle();
  assert.deepEqual(apiCalls, ['c1']);
  assert.equal(threads.state('c1').loader, null, 'no native loader was started');
  assert.equal(threads.state('c1').failed, false);
});

test('a native reply control is used only when the API has no token', async () => {
  const apiCalls = [];
  const threads = createReplyThreads((id) => ({
    count: 0, targetNode: { matches: () => true, click() {} }, api: false,
  }), () => {}, { loadReplies: async (id) => { apiCalls.push(id); return true; } });
  threads.load('c2');
  await settle();
  assert.deepEqual(apiCalls, []);
  assert.ok(threads.state('c2').loader, 'the native loader is driving the control');
  threads.cancel();
});

test('opening a token-less thread under the API shows its count without failing', async () => {
  const apiCalls = [];
  const threads = createReplyThreads(() => ({ count: 0, targetNode: null, api: false }), () => {},
    { loadReplies: async (id) => { apiCalls.push(id); return false; } });
  threads.toggle('c4');
  await settle();
  assert.equal(threads.state('c4').open, true);
  assert.deepEqual(apiCalls, [], 'no load was started');
  assert.equal(threads.state('c4').failed, false);
});

test('a token-less record with no native control fails instead of spinning', async () => {
  const threads = createReplyThreads(() => ({ count: 0, targetNode: null, api: false }), () => {},
    { loadReplies: async () => false });
  threads.load('c3');
  await settle();
  assert.equal(threads.state('c3').failed, true);
});
