import test from 'node:test';
import assert from 'node:assert/strict';
import { createAutoRunner } from '../src/features/translate/auto.js';

function fakeTarget(overrides = {}) {
  const state = {
    queued: false,
    done: false,
    open: false,
    status: 'idle',
    retryAt: 0,
    ...overrides.state,
  };
  const target = {
    disposed: false,
    state,
    requested: 0,
    session: () => state,
    request() {
      target.requested += 1;
      return Promise.resolve();
    },
  };
  return target;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('auto runner translates visible targets up to the in-flight cap', async () => {
  const runner = createAutoRunner({ maxInflight: 2, run: (target) => target.request() });
  const targets = [fakeTarget(), fakeTarget(), fakeTarget()];
  for (const target of targets) runner.enqueue(target);
  assert.equal(runner.inflight(), 2);
  assert.equal(runner.size(), 1);
  await settle();
  assert.equal(runner.inflight(), 0);
  assert.equal(runner.size(), 0);
  for (const target of targets) assert.equal(target.requested, 1);
});

test('auto runner never queues the same target twice', () => {
  const runner = createAutoRunner({ maxInflight: 3, run: () => new Promise(() => {}) });
  const target = fakeTarget();
  runner.enqueue(target);
  runner.enqueue(target);
  assert.equal(runner.size(), 0);
  assert.equal(target.state.queued, false, 'a target in flight is not left marked as queued');
});

test('auto runner clears the queued flag when automatic mode stops', async () => {
  const runner = createAutoRunner({ maxInflight: 1, run: () => new Promise(() => {}) });
  const running = fakeTarget();
  const waiting = fakeTarget();
  runner.enqueue(running);
  runner.enqueue(waiting);
  assert.equal(waiting.state.queued, true);
  runner.clear();
  assert.equal(waiting.state.queued, false);
  assert.equal(runner.size(), 0);
  // The cleared target is queueable again once a slot frees up.
  const again = createAutoRunner({ maxInflight: 1, run: (target) => target.request() });
  again.enqueue(waiting);
  await settle();
  assert.equal(waiting.requested, 1);
});

test('auto runner skips disposed targets and skipped ones do not stay queued', async () => {
  const runner = createAutoRunner({ maxInflight: 2, run: (target) => target.request() });
  const disposed = fakeTarget();
  disposed.disposed = true;
  runner.enqueue(disposed);
  assert.equal(disposed.requested, 0);
  assert.equal(disposed.state.queued, false);

  const done = fakeTarget({ state: { done: true } });
  runner.enqueue(done);
  assert.equal(done.requested, 0);

  const open = fakeTarget({ state: { open: true } });
  runner.enqueue(open);
  assert.equal(open.requested, 0);
});

test('auto runner honours the retry delay, including the permanent one', async () => {
  const runner = createAutoRunner({ maxInflight: 2, run: (target) => target.request() });
  const cooling = fakeTarget({ state: { retryAt: Date.now() + 60_000 } });
  runner.enqueue(cooling);
  assert.equal(cooling.requested, 0);
  assert.equal(cooling.state.queued, false);

  const permanent = fakeTarget({ state: { retryAt: Number.POSITIVE_INFINITY } });
  runner.enqueue(permanent);
  assert.equal(permanent.requested, 0);
});

test('a target removed while waiting is dropped and unmarked', () => {
  const runner = createAutoRunner({ maxInflight: 1, run: () => new Promise(() => {}) });
  runner.enqueue(fakeTarget());
  const waiting = fakeTarget();
  runner.enqueue(waiting);
  runner.remove(waiting);
  assert.equal(waiting.state.queued, false);
  assert.equal(runner.size(), 0);
});

test('a synchronous request failure frees the in-flight slot', async () => {
  let calls = 0;
  const runner = createAutoRunner({
    maxInflight: 1,
    run: () => {
      calls += 1;
      throw new Error('boom');
    },
  });
  runner.enqueue(fakeTarget());
  runner.enqueue(fakeTarget());
  await settle();
  // Both targets get their attempt; neither is stuck behind a leaked slot.
  assert.equal(calls, 2);
  assert.equal(runner.inflight(), 0);
});
