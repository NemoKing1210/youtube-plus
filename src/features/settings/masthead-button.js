import { SCRIPT_NAME, SEL } from '../../core/constants.js';
import { getFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { isSettingsOpen } from './panel.js';

/**
 * Settings entrance in the right-hand masthead cluster next to Create,
 * notifications and the account menu. The button is re-inserted after a
 * masthead re-render and removed when the cluster disappears.
 */
const ROOTS = Object.freeze([
  `${SEL.masthead} #end #buttons`,
  `${SEL.masthead} #buttons`,
  `${SEL.masthead} #end`,
]);
const ATTR = 'data-yp-masthead';

let toggleHandler = () => {};

export function setMastheadButtonHandler(fn) {
  toggleHandler = fn;
}

/** First native container that can hold the button, in order of preference. */
export function findMastheadButtons(doc = document) {
  for (const selector of ROOTS) {
    const node = doc.querySelector(selector);
    if (node) return node;
  }
  return null;
}

function general() {
  try {
    return getFeatureSettings('general') || {};
  } catch {
    return {};
  }
}

/** Accessible name and tooltip, honoring the same shortcut hint as the guide. */
export function mastheadButtonText(cfg = general()) {
  const label = `${SCRIPT_NAME}: ${t('menu.settings')}`;
  const hint = cfg.hotkey !== false && cfg.hotkeyHint !== false;
  return { label, title: hint ? `${label} (Ctrl+M)` : label };
}

/** Sync the panel state into the button; only writes what changed. */
export function applyMastheadState(button, { expanded, label, title }) {
  const value = String(expanded);
  if (button.getAttribute('aria-expanded') !== value) {
    button.setAttribute('aria-expanded', value);
  }
  if (button.getAttribute('aria-label') !== label) {
    button.setAttribute('aria-label', label);
  }
  if (button.title !== title) button.title = title;
}

function createButton() {
  const button = el('button', 'yp-masthead-button');
  button.type = 'button';
  button.setAttribute(ATTR, '');
  const icon = iconNode('settings', 24);
  if (icon) button.append(icon);
  button.addEventListener('click', () => toggleHandler());
  return button;
}

export function ensureMastheadButton() {
  const container = findMastheadButtons();
  const existing = [...document.querySelectorAll(`[${ATTR}]`)];
  const current = existing.find((node) => node.parentElement === container);
  for (const node of existing) {
    if (node !== current) node.remove();
  }
  if (!container) return;

  const button = current ?? createButton();
  applyMastheadState(button, {
    expanded: isSettingsOpen(),
    ...mastheadButtonText(general()),
  });
  if (!current) container.prepend(button);
}
