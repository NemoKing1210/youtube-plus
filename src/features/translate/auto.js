/**
 * Queue for automatic translations triggered by an IntersectionObserver.
 *
 * Kept free of DOM and `$` access so the bookkeeping — which target is queued,
 * how many requests may run at once, clearing and removing — can be tested in
 * Node. The controller owns the observer and the actual `request()`.
 *
 * A target is `{ disposed, session(), request() }`. `session()` returns the
 * shared per-key state, which carries `queued`, `done`, `open`, `status` and
 * `retryAt`.
 */

export function createAutoRunner({ maxInflight = 2, now = Date.now, run } = {}) {
  const queue = [];
  let inflight = 0;

  /** Queue a target unless it is already queued, disposed or settled. */
  function pump() {    while (inflight < maxInflight && queue.length) {
      const target = queue.shift();
      // `queued` is cleared for every dequeued item, including skipped ones,
      // so a target is never stuck as "queued" outside the queue.
      const state = target?.session?.();
      if (state) state.queued = false;
      if (!target || target.disposed) continue;
      if (state.done || state.open || state.status === 'loading') continue;
      if (state.retryAt > now()) continue;
      inflight += 1;
      let promise;
      try {
        promise = run(target);
      } catch {
        // A synchronous throw must not leave `inflight` stuck above zero.
        inflight = Math.max(0, inflight - 1);
        continue;
      }
      Promise.resolve(promise).finally(() => {
        inflight = Math.max(0, inflight - 1);
        pump();
      });
    }
  }

  function enqueue(target) {
    if (!target || target.disposed) return;
    const state = target.session();
    if (state.done || state.open || state.status === 'loading' || state.queued) return;
    if (state.retryAt > now()) return;
    state.queued = true;
    queue.push(target);
    pump();
  }

  /** Drop queued targets, e.g. when automatic mode is turned off. */
  function clear() {
    for (const target of queue) {
      const state = target?.session?.();
      if (state) state.queued = false;
    }
    queue.length = 0;
    // In-flight requests are deliberately left to settle on their own.
  }

  /** Forget one target; it is usually being disposed. */
  function remove(target) {
    const state = target?.session?.();
    if (state && queue.includes(target)) {
      queue.splice(queue.indexOf(target), 1);
      state.queued = false;
    }
  }

  return {
    enqueue,
    clear,
    remove,
    size: () => queue.length,
    inflight: () => inflight,
  };
}
