import { getLocale, t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { resolveTargetLang, targetLanguageRow } from './languages.js';

/**
 * A miniature comment that shows what the display and language settings do.
 * Decorative only: no buttons or inputs, `aria-hidden`, rebuilt from the draft
 * on every edit so the preview follows the controls.
 */
export function createTranslatePreview(ctx) {
  const board = el('div', 'yp-tr-demo yp-tab-demo');
  board.setAttribute('aria-hidden', 'true');

  const card = el('div', 'yp-tr-demo__card');
  const head = el('div', 'yp-tr-demo__head');
  head.append(
    el('span', 'yp-tr-demo__avatar', 'A'),
    el('strong', '', 'Alex'),
    el('span', 'yp-tr-demo__time', '2:14'),
  );
  const original = el('p', 'yp-tr-demo__original', t('translate.previewOriginal'));

  const result = el('div', 'yp-tr-demo__result');
  const resultHead = el('div', 'yp-tr-demo__result-head');
  const badge = el('span', 'yp-tr-demo__badge');
  badge.append(iconNode('translate', 13), el('span', '', t('translate.resultLabel')));
  const lang = el('span', 'yp-tr-demo__lang');
  resultHead.append(badge, lang);
  const translated = el('p', 'yp-tr-demo__translated', t('translate.previewTranslated'));
  result.append(resultHead, translated);

  const actions = el('div', 'yp-tr-demo__actions');
  const likes = el('span');
  likes.append(iconNode('thumbUp', 12), el('span', '', '1.2K'));
  const reply = el('span');
  reply.append(iconNode('chat', 12), el('span', '', t('commentKit.replyCount', { count: 3 })));
  const action = el('span', 'yp-tr-demo__button');
  action.append(iconNode('translate', 13), el('span', '', t('translate.button')));
  actions.append(likes, reply, action);

  card.append(head, original, result, actions);
  const off = el('span', 'yp-tr-demo__off', t('translate.previewOff'));
  board.append(card, off);

  ctx.watchDraft((draft) => {
    const section = draft.translate || {};
    const enabled = section.enabled === true;
    const replace = section.displayMode === 'replace';
    board.classList.toggle('is-off', !enabled);
    board.classList.toggle('is-replace', replace);
    original.hidden = enabled && replace;
    result.hidden = !enabled;
    const row = targetLanguageRow(resolveTargetLang(section.targetLang, getLocale()));
    lang.textContent = row ? `${row.flag} ${row.name}` : resolveTargetLang(section.targetLang, getLocale());
    action.hidden = !enabled;
  });

  return board;
}
