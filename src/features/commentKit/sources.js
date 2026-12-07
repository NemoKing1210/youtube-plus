// Source adapters for Comment Kit. A source exposes the same small surface to
// the page: load a target count, stop, and report whether it can still load.
// The native source drives YouTube's own comment feed; the API source lives in
// innertube-source.js.

import { createCommentLoader } from './load-comments.js';

/**
 * Which adapter a session should use. The API only feeds watch pages that are
 * not live; `auto` picks it there, `api` asks for it, but an explicit `native`
 * always wins and a channel/post page has no `next` comment feed to call.
 */
export function selectSource(mode, { watch = false, live = false } = {}) {
  const supportsApi = watch && !live;
  return supportsApi && mode !== 'native' ? 'api' : 'native';
}

/**
 * The adapter a session should use right now: an automatic fallback lock
 * outranks the setting, otherwise the setting decides.
 */
export function preferredSource(health, mode, context) {
  return health?.forced ? 'native' : selectSource(mode, context);
}

/**
 * The target a source switch must keep loading after a mid-load fallback.
 * The interrupted load's target is the promise the panel already showed; the
 * new adapter continues to it with whatever records already arrived. Returns 0
 * when there was no load in flight or it had already met its target.
 */
export function fallbackTarget(target, state) {
  const wanted = Number(target) || 0;
  return wanted > 0 && (state?.count || 0) < wanted ? wanted : 0;
}

/**
 * A native load waits for the page's comment section to render; the API has
 * no such precondition. A fallback that arrives before YouTube builds the
 * section is held (not dropped), and a later native scan releases it.
 */
export function holdTarget(kind, state, target) {
  return kind === 'native' && !state?.targetNode && target > 0 ? target : 0;
}

/**
 * Per-video API health. Two consecutive failures without a success in between
 * force the session to native for the rest of that video's page session — that
 * is what stops a broken API from flickering between sources.
 */
export function recordResult(state, ok) {
  state.failures = ok ? 0 : state.failures + 1;
  state.forced = state.failures >= 2;
  return state;
}

/**
 * Wrap the native comment loader. `read()` returns `{ count, targetNode,
 * ready }`, `request(node)` asks YouTube for the next page, and `onEnd(reason)`
 * fires when a load finishes. `observe(notify)` subscribes the loader to DOM
 * growth (the page wires a MutationObserver) and must return an unsubscribe
 * function; a growth event then reads immediately instead of waiting out the
 * poll interval.
 */
export function createNativeSource({ read, request, onEnd, observe }) {
  let active = false;
  let unsubscribe = null;
  const loader = createCommentLoader(read, request, (reason) => {
    active = false;
    unsubscribe?.();
    unsubscribe = null;
    onEnd?.(reason);
  });

  // The observer is always live while a load runs; it is created lazily so a
  // page without a loader never touches the DOM.
  const stopObserving = () => {
    unsubscribe?.();
    unsubscribe = null;
  };
  const startObserving = () => {
    if (unsubscribe || typeof observe !== 'function') return;
    unsubscribe = observe(() => loader.notify()) || null;
  };

  return {
    load(target) {
      if (active) return false;
      active = true;
      const started = loader.start(target);
      // The load can finish inside start() (the target is already met or the
      // feed ends immediately); onEnd has then already cleared `active`.
      if (!started) active = false;
      else if (active) startObserving();
      return started;
    },
    stop() {
      if (!active) return;
      active = false;
      stopObserving();
      loader.stop();
    },
    get active() {
      return active;
    },
  };
}
