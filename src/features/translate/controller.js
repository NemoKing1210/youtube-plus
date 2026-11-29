import { Codes, logWarn } from '../../core/debug.js';
import { getLocale } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { openSettings } from '../settings/panel.js';
import { translateText } from './api.js';
import { createAutoRunner } from './auto.js';
import {
  ATTR,
  AUTO_MAX_INFLIGHT,
  AUTO_RETRY_MS,
  SESSION_LIMIT,
  cfg,
  tr,
} from './config.js';
import { getLanguageSkipReason } from './filters.js';
import { resolveTargetLang } from './languages.js';
import {
  copyTranslation,
  createResultBlock,
  hideOriginal,
  insertAfter,
  restoreAllOriginals,
  restoreOriginal,
} from './display.js';

/**
 * Per-target translation lifecycle shared by native comments, the video
 * description and Comment Kit rows.
 *
 * A target owns:
 *  - a Translate button in a host element;
 *  - a result block inserted after an anchor;
 *  - a session entry keyed by the comment / video, so a YouTube re-render or
 *    a Comment Kit row rebuild reopens the same translation.
 */

/** @type {Map<string, object>} */
const session = new Map();
/** @type {Map<string, Set<object>>} */
const targetsByKey = new Map();
/** @type {Set<object>} */
const activeTargets = new Set();

/* ------------------------------------------------------------------ */
/* Automatic mode                                                      */
/* ------------------------------------------------------------------ */

let visibilityObserver = null;

const autoRunner = createAutoRunner({
  maxInflight: AUTO_MAX_INFLIGHT,
  run: (target) => target.request(),
});

function isAutoMode() {
  return cfg().translateMode === 'auto';
}

/** Start observing an element for automatic translation. */
function ensureVisibilityObserver() {
  if (visibilityObserver) return visibilityObserver;
  visibilityObserver = new IntersectionObserver(
    (entries) => {
      if (!isAutoMode()) return;
      for (const entry of entries) {
        if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;
        const target = observedTargets.get(entry.target);
        if (target) autoRunner.enqueue(target);
      }
    },
    { root: null, rootMargin: '0px', threshold: 0 },
  );
  return visibilityObserver;
}

/** @type {WeakMap<Element, object>} */
let observedTargets = new WeakMap();

/**
 * Observe `element` for `target`. Called on every scan, and a re-rendered
 * Comment Kit row hands the same element a new target: the map must always
 * point at the current target, or the old (disposed) one stays there forever.
 */
export function observeAuto(target, element) {
  if (!element || target?.disposed) return;
  const known = observedTargets.get(element);
  if (known && known !== target) {
    // The row was recycled for a new comment: the old target must not
    // unobserve this element when it is disposed, or the new target goes dark.
    known.observedElement = null;
  }
  observedTargets.set(element, target);
  target.observedElement = element;
  if (!known) ensureVisibilityObserver().observe(element);
}

export function stopAuto() {
  autoRunner.clear();
  // Do not reset the in-flight counter: requests already in flight still settle.
  visibilityObserver?.disconnect();
  visibilityObserver = null;
  // A later re-enable must be able to observe the same comment nodes again.
  observedTargets = new WeakMap();
}

/* ------------------------------------------------------------------ */
/* Session map                                                         */
/* ------------------------------------------------------------------ */

function pruneSessions() {
  if (session.size <= SESSION_LIMIT) return;
  for (const [key, state] of session) {
    if (session.size <= SESSION_LIMIT) break;
    if (state.open || state.status === 'loading') continue;
    session.delete(key);
  }
}

function stateFor(key) {
  let state = session.get(key);
  if (!state) {
    state = {
      open: false,
      status: 'idle',
      payload: null,
      error: null,
      configError: false,
      signature: '',
      promise: null,
      retryAt: 0,
      queued: false,
      done: false,
    };
    session.set(key, state);
    pruneSessions();
  } else {
    // Least-recently-used ordering.
    session.delete(key);
    session.set(key, state);
  }
  return state;
}

function notify(key) {
  const targets = targetsByKey.get(key);
  if (!targets) return;
  for (const target of [...targets]) target.syncFromSession();
}

export function clearTranslationSessions() {
  stopAuto();
  for (const target of [...activeTargets]) target.dispose();
  session.clear();
  restoreAllOriginals();
}

/** The session entry of one key, for the native scanner's auto checks. */
export function translationState(key) {
  return session.get(key) || null;
}

/* ------------------------------------------------------------------ */
/* Button                                                              */
/* ------------------------------------------------------------------ */

function buttonLabelKey(state) {
  if (state.status === 'loading') return 'translating';
  if (state.open) return cfg().displayMode === 'replace' ? 'showOriginal' : 'hide';
  if (state.status === 'error') return 'retry';
  return 'button';
}

function createButton(className) {
  const button = el('button', `yp-tr-button${className ? ` ${className}` : ''}`);
  button.type = 'button';
  button.setAttribute(ATTR.button, '1');
  const glyph = iconNode('translate', 16);
  if (glyph) button.append(glyph);
  button.append(el('span', 'yp-tr-button__label'));
  return button;
}

/* ------------------------------------------------------------------ */
/* Target                                                              */
/* ------------------------------------------------------------------ */

/**
 * @param {{
 *   key: string,
 *   text: string | (() => string),
 *   anchor: Element,
 *   buttonHost?: Element | null,
 *   hideRoot?: Element | null,
 *   className?: string,
 *   kind?: 'native'|'description'|'kit',
 *   auto?: boolean,
 *   buttonFirst?: boolean,
 * }} options
 */
export function createTarget(options) {
  const {
    key, anchor, buttonHost = null, hideRoot = null, className = '', kind = 'native',
    buttonFirst = false,
  } = options;
  const readText = typeof options.text === 'function' ? options.text : () => options.text || '';
  const state = stateFor(key);
  const button = createButton(className);
  const label = button.querySelector('.yp-tr-button__label');
  let result = null;
  let disposed = false;

  const target = {
    key,
    kind,
    anchor,
    button,
    disposed: false,
    /** Element passed to `observeAuto`, unobserved again on dispose. */
    observedElement: null,
    session: () => state,
    syncFromSession,
    request,
    requestAuto,
    dispose,
  };

  function currentText() {
    return String(readText() || '').trim();
  }

  function targetLang() {
    return resolveTargetLang(cfg().targetLang, getLocale());
  }

  function buttonText() {
    return tr(buttonLabelKey(state));
  }

  function onClick() {
    if (disposed || state.status === 'loading') return;
    if (state.status === 'error') {
      retry();
      return;
    }
    if (state.open) {
      close();
      return;
    }
    if (state.payload) {
      state.open = true;
      render();
      paintButton();
      return;
    }
    request();
  }

  function paintButton() {
    if (disposed) return;
    const text = buttonText();
    if (label.textContent !== text) label.textContent = text;
    const loading = state.status === 'loading';
    const open = state.open && Boolean(result);
    button.classList.toggle('is-loading', loading);
    button.classList.toggle('is-open', open);
    button.classList.toggle('is-error', state.status === 'error');
    button.setAttribute('aria-busy', loading ? 'true' : 'false');
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.title = text;
  }

  function clearResult() {
    if (result) {
      result.remove();
      result = null;
    }
    restoreOriginal(hideRoot);
  }

  function resultPayload() {
    if (state.payload) return state.payload;
    if (state.error) {
      return { error: state.error, configError: state.configError };
    }
    return null;
  }

  function render() {
    if (disposed || !state.open) {
      clearResult();
      return;
    }
    const payload = resultPayload();
    if (!payload) {
      clearResult();
      return;
    }
    // A YouTube re-render can drop the block while the session is still open.
    if (result?.isConnected) {
      const mode = result.dataset.ypTrMode || 'inline';
      if (mode === cfg().displayMode) return;
    }
    clearResult();
    const replace = cfg().displayMode === 'replace' && !payload.error && !payload.notice;
    result = createResultBlock(payload, {
      onClose: () => close(),
      onRetry: payload.error ? () => retry() : null,
      onCopy: payload.translated
        ? () => copyTranslation(payload.translated)
        : null,
      onOpenSettings: payload.configError ? () => openSettings('translate') : null,
    });
    result.dataset.ypTrMode = replace ? 'replace' : 'inline';
    result.classList.toggle('yp-tr-result--replace', replace);
    insertAfter(anchor, result);
    if (replace) hideOriginal(hideRoot);
  }

  function syncFromSession() {
    if (disposed) return;
    const next = currentText();
    if (
      state.signature
      && next
      && next !== state.signature
      && state.status !== 'loading'
    ) {
      // The comment was edited or YouTube recycled the node for another one:
      // the stored translation no longer describes what is on screen.
      session.delete(key);
      Object.assign(state, stateFor(key));
      state.signature = next;
      clearResult();
    }
    paintButton();
    render();
  }

  function close() {
    state.open = false;
    clearResult();
    paintButton();
  }

  function retry() {
    state.payload = null;
    state.error = null;
    state.configError = false;
    state.status = 'idle';
    state.signature = '';
    state.done = false;
    state.retryAt = 0;
    clearResult();
    request();
  }

  function applyResult(resultValue, text) {
    const skip = getLanguageSkipReason(resultValue.detectedSourceLang);
    if (skip) {
      state.payload = {
        notice: skip === 'blocked' ? tr('skippedBlocked') : tr('skippedNotAllowed'),
        detected: resultValue.detectedSourceLang,
        fromCache: resultValue.fromCache,
      };
      state.status = 'notice';
      state.error = null;
      state.configError = false;
      state.done = true;
      state.open = true;
      return;
    }
    if (
      resultValue.detectedSourceLang
      && resultValue.detectedSourceLang.toLowerCase() === targetLang().toLowerCase()
      && resultValue.text.trim() === text
    ) {
      // Already in the target language: stay quiet.
      state.payload = null;
      state.error = null;
      state.status = 'idle';
      state.done = true;
      state.retryAt = Number.POSITIVE_INFINITY;
      state.open = false;
      return;
    }
    state.payload = {
      translated: resultValue.text,
      detected: resultValue.detectedSourceLang,
      fromCache: resultValue.fromCache,
    };
    state.error = null;
    state.configError = false;
    state.status = 'shown';
    state.done = true;
    state.open = true;
  }

  function request() {
    if (disposed) return Promise.resolve();
    const text = currentText();
    if (!text) return Promise.resolve();
    if (state.status === 'loading' && state.promise) {
      return state.promise.catch(() => {});
    }

    state.signature = text;
    state.status = 'loading';
    state.open = false;
    state.error = null;
    state.payload = null;
    state.done = false;
    paintButton();
    notify(key);

    const promise = translateText(text, targetLang())
      .then((resultValue) => {
        applyResult(resultValue, text);
        // `applyResult` may flag "already in the target language" with an
        // infinite retry delay. That is permanent for this text: clearing it
        // here would make every later scan queue the same comment again.
        if (Number.isFinite(state.retryAt)) state.retryAt = 0;
      })
      .catch((error) => {
        if (error?.message === 'missing-config') {
          state.error = tr('errorConfig');
          state.configError = true;
        } else {
          state.error = tr('errorGeneric');
          state.configError = false;
          logWarn(Codes.TRANSLATE_API, 'translation failed', { error });
        }
        state.status = 'error';
        state.done = false;
        state.payload = null;
        state.open = !cfg().hideErrors;
        state.retryAt = Date.now() + AUTO_RETRY_MS;
      })
      .finally(() => {
        state.promise = null;
        paintButton();
        render();
        notify(key);
      });

    state.promise = promise;
    return promise.catch(() => {});
  }

  function requestAuto() {
    if (disposed || !isAutoMode() || state.done) return;
    if (state.open || state.status === 'loading') return;
    autoRunner.enqueue(target);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    target.disposed = true;
    autoRunner.remove(target);
    // An IntersectionObserver holds a strong reference to its element until
    // it is told to forget it, so a disposed target must stop being observed.
    if (target.observedElement) {
      const element = target.observedElement;
      visibilityObserver?.unobserve(element);
      target.observedElement = null;
      // Otherwise a later target on the same element would think it is still
      // observed and never call `observe()` again.
      if (observedTargets.get(element) === target) observedTargets.delete(element);
    }
    clearResult();
    button.remove();
    const targets = targetsByKey.get(key);
    if (targets) {
      targets.delete(target);
      if (!targets.size) targetsByKey.delete(key);
    }
    activeTargets.delete(target);
  }

  // Register first so an in-flight request from another target updates us too.
  if (!targetsByKey.has(key)) targetsByKey.set(key, new Set());
  targetsByKey.get(key).add(target);
  activeTargets.add(target);

  button.addEventListener('click', onClick);
  if (buttonHost) {
    if (buttonFirst) buttonHost.prepend(button);
    else buttonHost.append(button);
  }
  paintButton();
  if (state.open) render();
  if (state.status === 'loading' && state.promise) {
    state.promise.then(syncFromSession, syncFromSession);
  }

  return target;
}

/** Re-label every mounted target after the UI locale or a display setting changed. */
export function relabelTargets() {
  for (const target of activeTargets) target.syncFromSession();
}

/**
 * Dispose every target mounted inside `root`. Comment Kit uses this when a
 * panel or view is torn down; sessions are kept, so reopening restores them.
 */
export function disposeTargetsWithin(root) {
  if (!root) return;
  for (const target of [...activeTargets]) {
    if (root.contains(target.button) || root.contains(target.anchor)) target.dispose();
  }
}
