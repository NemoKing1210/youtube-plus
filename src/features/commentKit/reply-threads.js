import { createCommentLoader, createCommentLoadPlacement } from './load-comments.js';

export function createReplyThreads(read, notify, { loadReplies } = {}) {
  const states = new Map();

  function state(id) {
    if (!states.has(id)) states.set(id, { open: false, failed: false, loader: null, pending: false });
    return states.get(id);
  }

  // The API path: the page resolves the parent's reply token and merges the
  // returned records; the source reports failure with a rejected promise.
  async function loadThroughApi(id, thread) {
    thread.pending = true;
    thread.failed = false;
    notify();
    try {
      const ok = await loadReplies(id);
      // A page teardown may have replaced the record state while the request
      // was in flight; that stale result must not touch the new state.
      if (states.get(id) !== thread) return;
      thread.failed = ok === false;
    } catch {
      if (states.get(id) !== thread) return;
      thread.failed = true;
    } finally {
      if (states.get(id) === thread) {
        thread.pending = false;
        notify();
      }
    }
  }

  function load(id) {
    const thread = state(id);
    if (thread.loader || thread.pending) return;
    const { count, targetNode, api } = read(id);
    // A token is the only reply path that can feed an API-owned list: the
    // native control's replies never reach the panel while the API is active.
    if (api && typeof loadReplies === 'function') return loadThroughApi(id, thread);
    if (targetNode) return loadNative(id, thread, count, targetNode);
    if (typeof loadReplies !== 'function') {
      thread.failed = true;
      return notify();
    }
    return loadThroughApi(id, thread);
  }

  function loadNative(id, thread, count, targetNode) {
    const place = createCommentLoadPlacement();
    const loader = createCommentLoader(() => read(id), (node) => {
      if (node.matches('button, [role="button"]')) {
        place(null);
        node.click();
      } else place(node);
    }, (reason) => {
      place(null);
      thread.loader = null;
      // "end" means YouTube has nothing more to offer, not that the request
      // broke: the loaded replies are the whole thread even when the native
      // label counted more.
      thread.failed = reason === 'stalled';
      notify();
    });
    thread.loader = loader;
    if (!loader.start(count + 1)) thread.loader = null;
    notify();
  }

  return {
    state(id) { return states.get(id); },
    peek(id) { return states.get(id); },
    load,
    toggle(id) {
      const thread = state(id);
      thread.open = !thread.open;
      // A token-less record under the API has no reply lane at all, so opening
      // it just shows its count instead of starting a load that cannot succeed.
      if (thread.open && !thread.pending) {
        const { count, targetNode, api } = read(id);
        if (!count && (targetNode || api)) return load(id);
      }
      if (!thread.open && thread.loader) return thread.loader.stop();
      notify();
    },
    cancel() {
      for (const thread of states.values()) thread.loader?.stop();
    },
  };
}
