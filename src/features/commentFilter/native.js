import {
  commentAuthor,
  commentItems,
  commentText,
  findCommentSection,
  isPrivilegedComment,
} from '../../core/comment-dom.js';
import { SEL } from '../../core/constants.js';
import { Codes, logError } from '../../core/debug.js';
import { t } from '../../i18n/index.js';
import { el, isOwnNode } from '../../utils/dom.js';
import { ensureStyle } from '../../utils/style.js';
import { allowAuthor } from './allow.js';
import {
  classifyNativeComment,
  getFilterAction,
  getFilterConfig,
  getFilterRevision,
  isFilterActive,
  nativeMode,
} from './filter.js';

const CLASS_HIDE = 'yp-cf-hide';
const CLASS_BLUR = 'yp-cf-blur';
const CLASS_MARK = 'yp-cf-mark';
const CLASS_REVEALED = 'yp-cf-revealed';
const NOTICE = 'yp-cf-notice';
const TEXT = 'yp-cf-notice-text';
const SHOW = 'yp-cf-show';
const ALLOW = 'yp-cf-allow';
const ACTION = 'yp-cf-action';
const BADGE = 'yp-cf-badge';
const DOT = 'yp-cf-badge-dot';
const LABEL = 'yp-cf-badge-label';
const STALE = `.${CLASS_HIDE}, .${CLASS_BLUR}, .${CLASS_MARK}`;
const STATE = new WeakMap();
const REVISIONS = new WeakMap();

/** The generated stylesheet for native YouTube comment marks. */
export const NATIVE_CSS = `
.yp-cf-hide:not(.yp-cf-revealed) #content-text,
.yp-cf-hide:not(.yp-cf-revealed) #comment-content { display: none !important; }
.yp-cf-hide.yp-cf-revealed .yp-cf-notice { display: none; }
.yp-cf-blur #content-text,
.yp-cf-blur #comment-content { filter: blur(4px) grayscale(1); opacity: .55; transition: filter .15s var(--yp-ease), opacity .15s var(--yp-ease); }
.yp-cf-blur:hover #content-text, .yp-cf-blur:focus-within #content-text,
.yp-cf-blur:hover #comment-content, .yp-cf-blur:focus-within #comment-content,
.yp-cf-blur.yp-cf-revealed #content-text, .yp-cf-blur.yp-cf-revealed #comment-content { filter: none; opacity: 1; }
.yp-cf-notice { display: flex; align-items: center; gap: 8px; margin: 6px 0 8px; padding: 8px 10px; border: 1px solid var(--yp-border); border-radius: var(--yp-radius-sm); background: var(--yp-surface-2); color: var(--yp-fg); font-size: 13px; }
.yp-cf-notice-text { flex: 1; }
.yp-cf-action { padding: 3px 10px; border: 1px solid var(--yp-border); border-radius: var(--yp-radius-sm); background: var(--yp-surface-3); color: var(--yp-fg); font: inherit; font-size: 12px; cursor: pointer; }
.yp-cf-action:hover { background: var(--yp-hover); }
.yp-cf-action:focus-visible { outline: 2px solid var(--yp-primary); outline-offset: 1px; }
.yp-cf-badge { display: inline-flex; align-items: center; gap: 4px; margin-right: 6px; padding: 1px 6px; border: 1px solid var(--yp-border); border-radius: 999px; background: var(--yp-surface-3); color: var(--yp-muted); font-size: 11px; line-height: 16px; vertical-align: middle; }
.yp-cf-badge-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.yp-cf-badge[data-level='high'] { border-color: var(--yp-warning); color: var(--yp-warning); }
.yp-cf-badge[data-level='critical'] { border-color: var(--yp-danger); color: var(--yp-danger); }
@media (prefers-reduced-motion: reduce) { .yp-cf-blur #content-text, .yp-cf-blur #comment-content { transition: none; } }
`;

function scopeOf(root) {
  return root?.querySelector?.(SEL.pageManager) || root;
}

function modeOf(node) {
  if (node.classList.contains(CLASS_HIDE)) return 'hide';
  if (node.classList.contains(CLASS_BLUR)) return 'blur';
  if (node.classList.contains(CLASS_MARK)) return 'mark';
  return 'normal';
}

function noticeHost(node) {
  return node.querySelector('#main') || node.querySelector('#content') || node;
}

function ensureNotice(node, result, author) {
  const host = noticeHost(node);
  let notice = host.querySelector(`.${NOTICE}`);
  if (!notice) {
    notice = el('div', NOTICE);
    const text = el('span', TEXT);
    const show = el('button', `${ACTION} ${SHOW}`);
    show.type = 'button';
    const allow = el('button', `${ACTION} ${ALLOW}`);
    allow.type = 'button';
    show.addEventListener('click', () => {
      notice.closest(SEL.commentItem)?.classList.add(CLASS_REVEALED);
    });
    allow.addEventListener('click', () => allowAuthor(notice.dataset.ypAuthor));
    notice.append(text, show, allow);
    host.prepend(notice);
  }
  notice.dataset.ypAuthor = author;
  notice.querySelector(`.${TEXT}`).textContent = t('commentFilter.nativeHidden', { score: result.score });
  notice.querySelector(`.${SHOW}`).textContent = t('commentFilter.nativeShow');
  notice.querySelector(`.${ALLOW}`).textContent = t('commentFilter.nativeAllow');
}

function ensureBadge(node, result) {
  let badge = node.querySelector(`.${BADGE}`);
  if (!badge) {
    badge = el('span', BADGE);
    const dot = el('span', DOT);
    dot.setAttribute('aria-hidden', 'true');
    badge.append(dot, el('span', LABEL));
    const author = node.querySelector(SEL.commentAuthor);
    const header = node.querySelector('#header-author') || node.querySelector('#header');
    if (author) author.before(badge);
    else if (header) header.prepend(badge);
    else noticeHost(node).prepend(badge);
  }
  const percent = Number(result?.percent) || 0;
  badge.dataset.level = percent >= 80 ? 'critical' : percent >= 60 ? 'high' : 'low';
  badge.setAttribute('aria-label', t('commentFilter.badgeLabel', { percent }));
  badge.title = t('commentFilter.badgeTitle', { score: result?.score ?? 0 });
  badge.querySelector(`.${LABEL}`).textContent = `${percent}%`;
}

function applyMode(node, mode, result, author) {
  if (modeOf(node) !== mode) node.classList.remove(CLASS_REVEALED);
  node.classList.toggle(CLASS_HIDE, mode === 'hide');
  node.classList.toggle(CLASS_BLUR, mode === 'blur');
  node.classList.toggle(CLASS_MARK, mode === 'mark');
  if (mode === 'hide') ensureNotice(node, result, author);
  else node.querySelector(`.${NOTICE}`)?.remove();
  if (mode !== 'normal' && (mode === 'mark' || getFilterConfig()?.badge === true)) ensureBadge(node, result);
  else node.querySelector(`.${BADGE}`)?.remove();
}

/** True when the UI `applyMode` injects for this mode is still in the DOM. */
function injectedUiPresent(node, mode) {
  if (mode === 'hide' && !node.querySelector(`.${NOTICE}`)) return false;
  if (mode !== 'normal' && (mode === 'mark' || getFilterConfig()?.badge === true)
      && !node.querySelector(`.${BADGE}`)) return false;
  return true;
}

function clearNode(node) {
  node.classList?.remove(CLASS_HIDE, CLASS_BLUR, CLASS_MARK, CLASS_REVEALED);
  node.querySelector(`.${NOTICE}`)?.remove();
  node.querySelector(`.${BADGE}`)?.remove();
  STATE.delete(node);
  REVISIONS.delete(node);
}

/** Written once per page: re-assigning identical text re-parses the sheet and
 * invalidates style for every marked comment on each ~350 ms scan. */
let cssWritten = false;

function ensureNativeStyle() {
  if (cssWritten) return;
  const node = ensureStyle('yp-comment-filter-style');
  if (node.textContent !== NATIVE_CSS) node.textContent = NATIVE_CSS;
  cssWritten = true;
}

/**
 * Mark the native YouTube comments that match the filter. Idempotent: a
 * WeakMap keyed by revision, author, text and mode skips unchanged items.
 */
export function syncNative(root = document) {
  if (!isFilterActive('native')) {
    clearNative(root);
    return;
  }
  const scope = scopeOf(root);
  const section = findCommentSection(scope);
  if (!section) {
    clearNative(scope);
    return;
  }
  ensureNativeStyle();
  const seen = new Set();
  for (const node of commentItems(section)) {
    if (isOwnNode(node)) continue;
    const author = commentAuthor(node);
    if (!author) continue;
    const text = commentText(node);
    const privileged = isPrivilegedComment(node);
    const result = classifyNativeComment({ author, text, privileged });
    const mode = nativeMode(result, getFilterAction());
    const revision = getFilterRevision();
    const key = [revision, privileged ? 1 : 0, author, text, mode].join('\u0000');
    if (STATE.get(node) === key) {
      // YouTube rerenders `#main`/`#header` in place; only trust the memo while
      // the UI applied for this mode survived, otherwise apply it again.
      if (injectedUiPresent(node, mode)) {
        seen.add(node);
        continue;
      }
    }
    if (mode === 'hide' && node.contains(document.activeElement)) {
      seen.add(node);
      continue;
    }
    // A configuration change re-surfaces every filtered comment, including
    // ones the user revealed with "Show"; action changes are handled by
    // applyMode's mode comparison.
    if (REVISIONS.get(node) !== revision) node.classList.remove(CLASS_REVEALED);
    try {
      applyMode(node, mode, result, author);
      // Record the memo only after the apply succeeded, so a failure retries.
      STATE.set(node, key);
      REVISIONS.set(node, revision);
    } catch (error) {
      logError(Codes.COMMENT_FILTER, 'native filter apply failed', { error });
    }
    seen.add(node);
  }
  for (const node of scope.querySelectorAll(STALE)) {
    if (!seen.has(node)) clearNode(node);
  }
}

/** Remove every mark, notice, badge and the generated stylesheet. */
export function clearNative(root = document) {
  const scope = scopeOf(root);
  if (!scope?.querySelectorAll) return;
  for (const node of scope.querySelectorAll(STALE)) clearNode(node);
  for (const node of scope.querySelectorAll(`.${NOTICE}, .${BADGE}`)) node.remove();
  // Runs on every scan while the filter is inactive; re-assigning `''` to an
  // already empty sheet re-parses it every ~350 ms for nothing.
  if (cssWritten) {
    ensureStyle('yp-comment-filter-style').textContent = '';
    cssWritten = false;
  }
}
