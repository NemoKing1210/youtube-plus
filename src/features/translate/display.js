import { getLocale, t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { showToast } from '../../ui/toast.js';
import { el } from '../../utils/dom.js';
import { ATTR, tr } from './config.js';
import { languageDisplayName } from './lang.js';
import { targetLanguageRow } from './languages.js';

/** Human-readable language name for a detected source code. */
export function formatLanguageLabel(code) {
  const raw = String(code || '').trim();
  if (!raw) return '';
  const row = targetLanguageRow(raw);
  if (row) return row.name;
  return languageDisplayName(raw, getLocale()) || raw.toUpperCase();
}

/** Insert `node` directly after `anchor`, inside the same parent. */
export function insertAfter(anchor, node) {
  if (anchor?.parentNode) anchor.parentNode.insertBefore(node, anchor.nextSibling);
}

/** Hide the native text root while replace mode shows a translation. */
export function hideOriginal(root) {
  if (!root || root.hasAttribute(ATTR.original)) return;
  root.setAttribute(ATTR.original, '1');
}

export function restoreOriginal(root) {
  root?.removeAttribute?.(ATTR.original);
}

/** Remove every replace-mode mark left in the document. */
export function restoreAllOriginals(scope = document) {
  scope.querySelectorAll?.(`[${ATTR.original}]`).forEach(restoreOriginal);
}

export async function copyTranslation(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(tr('copied'), { type: 'success' });
    return true;
  } catch {
    showToast(tr('copyFailed'), { type: 'error' });
    return false;
  }
}

function iconButton(name, label, className, onClick) {
  const button = el('button', className);
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  const glyph = iconNode(name, 16);
  if (glyph) button.append(glyph);
  button.addEventListener('click', onClick);
  return button;
}

function resultHead({ detected, fromCache, disabled, onCopy, onClose }) {
  const head = el('div', 'yp-tr-result__head');
  const badge = el('span', 'yp-tr-result__badge');
  badge.append(iconNode('translate', 16), el('span', '', tr('resultLabel')));
  head.append(badge);

  const source = formatLanguageLabel(detected);
  if (source) {
    const lang = el('span', 'yp-tr-result__lang', source);
    lang.title = t('translate.detectedLang', { lang: source });
    head.append(lang);
  }
  if (fromCache) head.append(el('span', 'yp-tr-result__cache', tr('fromCache')));

  const spacer = el('span', 'yp-tr-result__spacer');
  head.append(spacer);
  if (onCopy) head.append(iconButton('copy', tr('copy'), 'yp-tr-result__action', onCopy));
  if (onClose) head.append(iconButton('close', t('common.close'), 'yp-tr-result__action', onClose));
  if (disabled) head.classList.add('is-dim');
  return head;
}

/**
 * Build the translation result block.
 *
 * @param {{
 *   translated?: string,
 *   detected?: string | null,
 *   fromCache?: boolean,
 *   error?: string,
 *   notice?: string,
 *   configError?: boolean,
 * }} payload
 * @param {{
 *   onClose?: () => void,
 *   onRetry?: () => void,
 *   onCopy?: () => void,
 *   onOpenSettings?: () => void,
 * }} handlers
 */
export function createResultBlock(payload, handlers = {}) {
  const block = el('div', 'yp-tr-result');
  block.setAttribute(ATTR.result, '1');
  block.setAttribute('role', 'region');
  block.setAttribute('aria-label', tr('resultLabel'));

  if (payload.error || payload.notice) {
    block.classList.add(payload.error ? 'yp-tr-result--error' : 'yp-tr-result--notice');
    block.append(
      resultHead({
        detected: payload.detected,
        fromCache: payload.fromCache,
        disabled: true,
        onClose: handlers.onClose,
      }),
    );
    const body = el('div', 'yp-tr-result__message');
    body.textContent = payload.error || payload.notice;
    block.append(body);
    if (payload.error) {
      const actions = el('div', 'yp-tr-result__actions');
      if (handlers.onRetry) {
        const retry = el('button', 'yp-tr-result__button', tr('retry'));
        retry.type = 'button';
        retry.append(iconNode('refresh', 15));
        retry.addEventListener('click', handlers.onRetry);
        actions.append(retry);
      }
      if (payload.configError && handlers.onOpenSettings) {
        const open = el('button', 'yp-tr-result__button', tr('openSettings'));
        open.type = 'button';
        open.addEventListener('click', handlers.onOpenSettings);
        actions.append(open);
      }
      if (actions.childElementCount) block.append(actions);
    }
    return block;
  }

  block.append(
    resultHead({
      detected: payload.detected,
      fromCache: payload.fromCache,
      onCopy: handlers.onCopy,
      onClose: handlers.onClose,
    }),
  );
  const body = el('div', 'yp-tr-result__text');
  body.setAttribute('dir', 'auto');
  body.textContent = payload.translated || '';
  block.append(body);
  return block;
}
