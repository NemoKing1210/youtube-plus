import { nativeReplyTarget } from './extract.js';
import { createCommentLoader, createCommentLoadPlacement } from './load-comments.js';

export function createReplyThreads(read, notify) {
  const states = new Map();

  function state(id) {
    if (!states.has(id)) states.set(id, { open: false, failed: false, loader: null });
    return states.get(id);
  }

  function load(id) {
    const thread = state(id);
    if (thread.loader) return;
    const { count, targetNode } = read(id);
    thread.failed = !targetNode;
    if (!targetNode) return notify();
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
      if (thread.open && !read(id).count) return load(id);
      if (!thread.open && thread.loader) return thread.loader.stop();
      notify();
    },
    cancel() {
      for (const thread of states.values()) thread.loader?.stop();
    },
  };
}
