import {
  LOCALE_FLAGS,
  LOCALE_NATIVE_NAMES,
  resolveLocale,
  tIn,
} from '../../i18n/index.js';
import { DEFAULT_TOAST_POSITION, SCRIPT_NAME, TOAST_POSITIONS } from '../../core/constants.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { CHANNEL_TABS } from './channel.js';

/**
 * A miniature YouTube page for the General settings: the guide entry with its
 * tooltip, the Ctrl+M shortcut, a small settings panel in the chosen language
 * and a notification in the configured corner. Everything is decorative
 * (`aria-hidden`), built from spans, and redrawn from the draft.
 */
export function createGeneralPreview(ctx) {
  const board = el('div', 'yp-general-demo yp-tab-demo');
  board.setAttribute('aria-hidden', 'true');

  const page = el('div', 'yp-general-demo__page');

  const masthead = el('div', 'yp-general-demo__masthead');
  const brand = el('span', 'yp-general-demo__brand');
  const brandMark = el('span', 'yp-general-demo__brand-mark');
  brandMark.append(iconNode('play', 9));
  brand.append(brandMark, el('span', '', 'YouTube'));

  const actions = el('span', 'yp-general-demo__actions');
  const keys = el('span', 'yp-general-demo__keys');
  keys.append(
    el('kbd', 'yp-general-demo__key', 'Ctrl'),
    el('kbd', 'yp-general-demo__key', 'M'),
  );
  const gear = el('span', 'yp-general-demo__gear');
  gear.append(iconNode('settings', 12));
  actions.append(keys, gear);
  masthead.append(brand, actions);

  const screen = el('div', 'yp-general-demo__screen');

  const guide = el('div', 'yp-general-demo__guide');
  const guideRow = el('span', 'yp-general-demo__guide-row');
  guideRow.append(iconNode('settings', 12), el('span', 'yp-general-demo__guide-label', SCRIPT_NAME));
  const tip = el('span', 'yp-general-demo__tip');
  guide.append(guideRow, tip);

  const panel = el('div', 'yp-general-demo__panel');
  const panelHead = el('span', 'yp-general-demo__panel-head');
  const panelTitle = el('span', 'yp-general-demo__panel-title');
  panelHead.append(el('span', 'yp-general-demo__dot'), panelTitle);
  const languageRow = el('span', 'yp-general-demo__panel-row');
  const languageLabel = el('span', 'yp-general-demo__panel-label');
  const languageValue = el('span', 'yp-general-demo__panel-value');
  languageRow.append(languageLabel, languageValue);
  const channelRow = el('span', 'yp-general-demo__panel-row');
  const channelLabel = el('span', 'yp-general-demo__panel-label');
  const channelValue = el('span', 'yp-general-demo__panel-value');
  channelRow.append(channelLabel, channelValue);
  panel.append(panelHead, languageRow, channelRow);

  const toast = el('div', 'yp-general-demo__toast');
  const toastBody = el('span', 'yp-general-demo__toast-body');
  const toastText = el('span', 'yp-general-demo__toast-text');
  const toastMeta = el('span', 'yp-general-demo__toast-meta');
  const toastBar = el('span', 'yp-general-demo__toast-bar');
  const toastFill = el('span');
  const toastDuration = el('span', 'yp-general-demo__toast-duration');
  toastBar.append(toastFill);
  toastMeta.append(toastBar, toastDuration);
  toastBody.append(toastText, toastMeta);
  toast.append(iconNode('check', 12), toastBody);

  const off = el('span', 'yp-general-demo__off');

  screen.append(guide, panel, toast, off);
  page.append(masthead, screen);
  board.append(page);

  /* State ------------------------------------------------------------- */

  function render(settings) {
    const locale = resolveLocale(settings.language ?? 'auto');
    const tr = (key, vars) => tIn(locale, key, vars);

    let position = String(settings.toastPosition || DEFAULT_TOAST_POSITION);
    if (!TOAST_POSITIONS.includes(position)) position = DEFAULT_TOAST_POSITION;
    for (const candidate of TOAST_POSITIONS) {
      toast.classList.toggle(`is-${candidate}`, candidate === position);
    }

    panelTitle.textContent = tr('menu.settings');
    languageLabel.textContent = tr('general.language');
    languageValue.textContent = `${LOCALE_FLAGS[locale] ?? ''} ${LOCALE_NATIVE_NAMES[locale] ?? locale}`.trim();
    channelLabel.textContent = tr('general.channelTab');
    const landing = CHANNEL_TABS.includes(settings.channelTab) ? settings.channelTab : 'default';
    channelValue.textContent = tr(`general.channelTab.${landing}`);
    toastText.textContent = tr('panel.saved');
    off.textContent = tr('general.previewOff');

    const hint = settings.hotkey !== false && settings.hotkeyHint !== false;
    keys.classList.toggle('is-dim', settings.hotkey === false);
    tip.textContent = hint ? `${SCRIPT_NAME} (Ctrl+M)` : SCRIPT_NAME;

    const enabled = settings.toastsEnabled !== false;
    toast.hidden = !enabled;
    off.hidden = enabled;

    const seconds = Math.min(120, Math.max(0, Number(settings.toastDuration ?? 5) || 0));
    toastDuration.textContent = seconds === 0 ? '∞' : tr('general.previewSeconds', { count: seconds });
    toastFill.style.inlineSize = seconds === 0 ? '100%' : `${Math.min(100, Math.max(8, seconds * 4))}%`;
  }

  /* Hover samples ----------------------------------------------------- */

  const targets = {
    language: [panel],
    channelTab: [channelRow],
    hotkey: [keys],
    hotkeyHint: [tip],
    toastsEnabled: [toast, off],
    toastPosition: [toast],
    toastDuration: [toastMeta],
  };

  function sample(id) {
    for (const nodes of Object.values(targets)) {
      for (const node of nodes) node.classList.remove('is-sample');
    }
    if (!id) return;
    for (const node of targets[id] || []) node.classList.add('is-sample');
  }

  ctx.watchDraft((draft) => render(draft[ctx.featureId] ?? {}));
  ctx.watchSample(sample);

  return { node: board, render, sample };
}
