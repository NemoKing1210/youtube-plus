import { SEL } from '../../core/constants.js';
import { el, isOwnNode } from '../../utils/dom.js';
import { ATTR, cfg } from './config.js';
import { createTarget, observeAuto } from './controller.js';

/**
 * Decorate YouTube's own comments and the video description with the shared
 * translation target. Everything here only *adds* nodes: the original markup
 * is never rebuilt, so YouTube keeps owning it and a removed feature leaves
 * the page exactly as it was.
 */

const COMMENT_TEXT = '#content-text, #comment-content, #expander #content';
const NATIVE_TRANSLATE = '.translate-button, #translate-button';
const DESCRIPTION = 'ytd-watch-metadata #description-inline-expander';

function visible(node) {
  return Boolean(node)
    && !node.closest('[hidden]')
    && (node.getClientRects?.().length ?? 0) > 0;
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function hash(value) {
  let result = 2166136261;
  for (let i = 0; i < value.length; i += 1) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return (result >>> 0).toString(36);
}

function pageRoot() {
  return document.querySelector(SEL.pageManager) || document;
}

/**
 * Every comment section currently on screen. A watch page has one, but a
 * channel's Community tab renders one under each post, so decorating only the
 * first would leave most of the page without buttons.
 */
function visibleCommentSections() {
  const root = pageRoot();
  const sections = [
    ...root.querySelectorAll(SEL.comments),
    ...root.querySelectorAll('ytd-comments'),
  ];
  return [...new Set(sections)].filter(visible);
}

function commentTextRoot(item) {
  return item?.querySelector?.(COMMENT_TEXT) || null;
}

function commentTextOf(item) {
  return clean(commentTextRoot(item)?.textContent);
}

/**
 * Where the button lives. The comment's three-dot menu (`#action-menu`) sits at
 * the top-right of the row, so the button is mounted inside it, first in
 * order, and CSS places it just left of the dots. Older markup without that
 * menu falls back to the like / dislike / Reply row.
 *
 * The fallbacks use separate calls in priority order: a selector list would
 * return whichever node comes first in document order, and `#action-buttons`
 * is the *parent* of `#toolbar`.
 */
function commentButtonHost(item) {
  // Only the current comment view model positions `#action-menu` absolutely at
  // the top-right; the legacy renderer keeps its menu inside the action row,
  // where the toolbar fallback already places the button.
  const menu = item?.matches?.('ytd-comment-view-model')
    ? item.querySelector('#action-menu')
    : null;
  if (menu) return { host: menu, first: true };
  const toolbar = item?.querySelector?.('#action-buttons #toolbar')
    || item?.querySelector?.('#toolbar')
    || item?.querySelector?.('#action-buttons');
  return toolbar ? { host: toolbar, first: false } : null;
}

/** YouTube's own translate control inside the comment's expander. */
function nativeTranslateControl(item) {
  for (const control of item?.querySelectorAll?.(NATIVE_TRANSLATE) || []) {
    if (!isOwnNode(control)) return control;
  }
  return null;
}

function markNativeControls(item) {
  // YouTube mounts its translate control inside the action row but often keeps
  // it at zero size until hover, so mark it even while `getClientRects()` is
  // empty: our CSS hides it the moment it appears. Skip the query when the
  // mark is already there (every scan visits every comment).
  if (item?.querySelector?.(`[${ATTR.native}]`)) return;
  const control = nativeTranslateControl(item);
  if (control) control.setAttribute(ATTR.native, '1');
}

function unmarkNativeControls(item) {
  item?.querySelectorAll?.(`[${ATTR.native}]`).forEach((node) => node.removeAttribute(ATTR.native));
}

/** Stable identity: YouTube's `lc` parameter when present, author + text otherwise. */
function commentKey(item, text) {
  const link = item.querySelector('#published-time-text a[href], a[href*="lc="]');
  const href = link?.getAttribute('href');
  if (href) {
    try {
      const id = new URL(href, location.origin).searchParams.get('lc');
      if (id) return `lc:${id}`;
    } catch {
      /* fall through to the text hash */
    }
  }
  const author = clean(item.querySelector('#author-text')?.textContent);
  return `h:${hash(`${author}\n${text}`)}`;
}

/** The full description, including text hidden behind "Show more". */
function descriptionText(expander) {
  const content = expander?.text?.content;
  if (typeof content === 'string' && content.trim()) return content.trim();
  const expanded = clean(expander?.querySelector('#expanded')?.textContent);
  if (expanded) return expanded;
  return clean(expander?.querySelector('#snippet-text')?.textContent);
}

function currentVideoId() {
  try {
    const url = new URL(location.href);
    return url.pathname === '/watch' ? url.searchParams.get('v') || '' : '';
  } catch {
    return '';
  }
}

/**
 * Create the native-page decorator.
 *
 * `scan()` is idempotent: it is called on every debounced DOM change and only
 * adds, refreshes or removes targets whose underlying YouTube node changed.
 */
export function createNativeTranslator() {
  /** @type {Map<Element, { target: object, key: string, host: Element }>} */
  const comments = new Map();
  /** @type {null | { target: object, bar: Element, expander: Element, videoId: string }} */
  let description = null;

  function disposeComment(item, entry) {
    entry.target.dispose();
    unmarkNativeControls(item);
    comments.delete(item);
  }

  function disposeAllComments() {
    for (const [item, entry] of [...comments]) disposeComment(item, entry);
  }

  function disposeDescription() {
    if (!description) return;
    description.target.dispose();
    description.bar.remove();
    description = null;
  }

  function scanCommentItem(item) {
    if (isOwnNode(item)) return false;
    const textRoot = commentTextRoot(item);
    const text = clean(textRoot?.textContent);
    const host = commentButtonHost(item);
    if (!textRoot || !text || !host) return false;

    const key = commentKey(item, text);
    let entry = comments.get(item);
    if (entry) {
      // The row was recycled for another comment, or YouTube re-rendered the
      // action row out from under our button: rebuild the decoration.
      if (entry.key !== key || entry.host !== host.host || !entry.target.button.isConnected) {
        disposeComment(item, entry);
        entry = null;
      }
    }
    if (!entry) {
      const target = createTarget({
        key,
        text: () => commentTextOf(item),
        anchor: textRoot,
        buttonHost: host.host,
        buttonFirst: host.first,
        hideRoot: textRoot,
        className: 'yp-tr-button--comment',
        kind: 'native',
      });
      entry = { target, key, host: host.host };
      comments.set(item, entry);
    }

    entry.target.syncFromSession();
    if (cfg().translateMode === 'auto') observeAuto(entry.target, item);
    markNativeControls(item);
    return true;
  }

  function scanComments() {
    if (cfg().nativeComments !== true) {
      disposeAllComments();
      return;
    }
    const live = new Set();
    for (const section of visibleCommentSections()) {
      for (const item of section.querySelectorAll(SEL.commentItem)) {
        // Our decoration lives inside `#action-menu`, so the node keeps a
        // nonzero box. Only an already-decorated row that collapsed needs the
        // forced-layout check; an undecorated row does not (and one that is
        // still rendering gets picked up by the next debounced scan).
        if (item.closest('[hidden]')) continue;
        if (comments.has(item) && !visible(item)) continue;
        if (scanCommentItem(item)) live.add(item);
      }
    }
    for (const [item, entry] of [...comments]) {
      if (!live.has(item) || !item.isConnected) disposeComment(item, entry);
    }
  }

  function scanDescription() {
    if (cfg().videoDescription !== true) {
      disposeDescription();
      return;
    }
    const videoId = currentVideoId();
    if (!videoId) {
      disposeDescription();
      return;
    }
    const metadata = [...document.querySelectorAll(SEL.watchMeta)].find(visible);
    const expander = metadata?.querySelector(DESCRIPTION) || null;
    if (!expander || !visible(expander) || !descriptionText(expander)) {
      disposeDescription();
      return;
    }
    if (description && (description.expander !== expander || description.videoId !== videoId
        || !description.bar.isConnected || !description.target.button.isConnected)) {
      disposeDescription();
    }
    if (description) {
      description.target.syncFromSession();
      if (cfg().translateMode === 'auto') observeAuto(description.target, description.bar);
      return;
    }
    const bar = el('div', 'yp-tr-desc-bar');
    bar.setAttribute(ATTR.bar, '1');
    expander.after(bar);
    const target = createTarget({
      key: `desc:${videoId}`,
      text: () => descriptionText(expander),
      anchor: bar,
      buttonHost: bar,
      hideRoot: expander,
      className: 'yp-tr-button--desc',
      kind: 'description',
    });
    description = { target, bar, expander, videoId };
    if (cfg().translateMode === 'auto') observeAuto(target, bar);
  }

  return {
    scan() {
      scanDescription();
      scanComments();
    },
    destroy() {
      disposeDescription();
      disposeAllComments();
    },
  };
}
