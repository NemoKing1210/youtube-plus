import { SCRIPT_NAME } from '../../core/constants.js';
import { emit } from '../../core/bus.js';
import { getFeatures } from '../../core/features.js';
import { getDefaults, getSettings, saveSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { lockPageScroll, unlockPageScroll } from '../../ui/scroll-lock.js';
import { showToast } from '../../ui/toast.js';
import { attachRipple } from '../../ui/ripple.js';
import { el } from '../../utils/dom.js';
import { confirmDialog } from './confirm.js';
import { renderTab } from './renderer.js';
import { buildIndex, highlight, searchIndex, tokenize } from './search.js';

/**
 * Settings dialog shell: header, search, responsive tabs, lazily rendered panels
 * and a Reset / Cancel / Save footer. Panels edit a *draft* copy of the
 * settings; nothing is persisted (or applied) until Save.
 */

const ROOT_ID = 'yp-settings-root';
const WIDE_LAYOUT = '(min-width: 800px)';

const cloneSettings = (settings) => JSON.parse(JSON.stringify(settings));

let state = null;
let previousFocus = null;

/** Tabs contributed by every registered feature, in feature order. */
function collectTabs() {
  const tabs = [];
  for (const feature of getFeatures()) {
    for (const tab of feature.tabs || []) tabs.push({ ...tab, featureId: feature.id });
  }
  return tabs;
}

const isSettingsOpen = () => Boolean(state);

function tabButton(tab, active) {
  const button = el('button', `yp-settings__tab${active ? ' is-active' : ''}`);
  button.type = 'button';
  button.id = `yp-tab-${tab.id}`;
  button.dataset.ypTab = tab.id;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-selected', active ? 'true' : 'false');
  button.tabIndex = active ? 0 : -1;
  const icon = tab.icon ? iconNode(tab.icon, 18) : null;
  if (icon) {
    const glyph = el('span', 'yp-settings__tab-icon');
    glyph.append(icon);
    button.append(glyph);
  }
  button.append(el('span', 'yp-settings__tab-label', t(tab.titleKey)));
  if (tab.badge) button.append(el('span', 'yp-settings__badge'));
  return button;
}

function updateBadges() {
  if (!state) return;
  for (const tab of state.tabs) {
    if (!tab.badge) continue;
    const node = state.dialog.querySelector(`#yp-tab-${CSS.escape(tab.id)} .yp-settings__badge`);
    if (!node) continue;
    const text = tab.badge(state.draft);
    node.textContent = text || '';
    node.hidden = !text;
  }
}

function ensurePanel(tab) {
  let entry = state.rendered.get(tab.id);
  if (entry) return entry;

  const panel = el('div', 'yp-settings__panel');
  panel.id = `yp-panel-${tab.id}`;
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', `yp-tab-${tab.id}`);
  panel.tabIndex = 0;
  panel.hidden = true;

  panel.append(el('h3', 'yp-settings__section-title', t(tab.titleKey)));
  const opened = state;
  const view = renderTab(tab, {
    draft: state.draft,
    featureId: tab.featureId,
    onChange: updateBadges,
    onPreview: (ruleId) => emit('interface:preview', ruleId),
    rerender: rerenderAll,
    reloadDraft,
    isDialogOpen: () => state === opened && !opened.closing,
  });
  panel.append(view.root);
  state.body.append(panel);
  state.dialog.querySelector(`#yp-tab-${CSS.escape(tab.id)}`).setAttribute('aria-controls', panel.id);

  entry = { panel, view };
  state.rendered.set(tab.id, entry);
  return entry;
}

function activateTab(tabId) {
  const tab = state.tabs.find((candidate) => candidate.id === tabId);
  if (!tab) return;
  state.active = tabId;
  ensurePanel(tab);

  state.dialog.querySelectorAll('[data-yp-tab]').forEach((button) => {
    const on = button.dataset.ypTab === tabId;
    button.classList.toggle('is-active', on);
    button.setAttribute('aria-selected', on ? 'true' : 'false');
    button.tabIndex = on ? 0 : -1;
  });
  for (const [id, entry] of state.rendered) {
    const on = id === tabId;
    entry.panel.hidden = !on;
  }
  const activeButton = state.dialog.querySelector(`[data-yp-tab="${CSS.escape(tabId)}"]`);
  activeButton?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  state.body.scrollTop = 0;
}

function rerenderAll() {
  if (!state) return;
  const focusWasInPane = state.body.contains(document.activeElement);
  for (const { panel } of state.rendered.values()) panel.remove();
  for (const button of state.dialog.querySelectorAll('[data-yp-tab]')) {
    button.removeAttribute('aria-controls');
  }
  state.rendered.clear();
  activateTab(state.active);
  if (focusWasInPane) state.rendered.get(state.active)?.panel.focus({ preventScroll: true });
  updateBadges();
}

/** Replace the draft with the persisted settings (after an import). */
function reloadDraft() {
  if (!state) return;
  state.draft = cloneSettings(getSettings());
  rerenderAll();
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

function setActiveResult(index, scroll = true) {
  const { search } = state;
  const items = [...search.results.querySelectorAll('.yp-hit')];
  search.active = items.length ? Math.max(0, Math.min(items.length - 1, index)) : -1;
  items.forEach((item, i) => {
    const on = i === search.active;
    item.classList.toggle('is-active', on);
    item.setAttribute('aria-selected', on ? 'true' : 'false');
    if (on) {
      search.input.setAttribute('aria-activedescendant', item.id);
      if (scroll) item.scrollIntoView({ block: 'nearest' });
    }
  });
}

function renderResults() {
  if (!state) return;
  const { search } = state;
  const query = search.input.value;
  const tokens = tokenize(query);
  const searching = tokens.length > 0;
  search.clear.hidden = !query;
  search.results.hidden = true;
  search.empty.textContent = '';
  search.input.setAttribute('aria-expanded', 'false');
  search.input.removeAttribute('aria-activedescendant');
  state.dialog.classList.toggle('is-searching', searching);
  state.body.scrollTop = 0;
  search.results.replaceChildren();
  search.found = [];
  search.active = -1;
  if (!searching) {
    emit('interface:preview', null);
    return;
  }

  search.index ??= buildIndex(state.tabs);
  search.found = searchIndex(search.index, query);
  if (!search.found.length) {
    search.empty.textContent = t('panel.searchEmpty');
    return;
  }
  search.results.hidden = false;
  search.input.setAttribute('aria-expanded', 'true');
  search.found.forEach((entry, i) => {
    const item = el('button', 'yp-hit');
    item.type = 'button';
    item.id = `yp-hit-${i}`;
    item.setAttribute('role', 'option');
    item.tabIndex = -1;
    const crumb = [entry.tabTitle, entry.sectionTitle]
      .filter((part) => part && part !== entry.label)
      .join(' › ');
    const title = el('span', 'yp-hit__title');
    title.append(highlight(entry.label, tokens));
    item.append(title);
    if (crumb) item.append(el('span', 'yp-hit__crumb', crumb));
    if (entry.hint) {
      const hint = el('span', 'yp-hit__hint');
      hint.append(highlight(entry.hint, tokens));
      item.append(hint);
    }
    item.addEventListener('mousemove', () => {
      if (search.active !== i) setActiveResult(i, false);
    });
    item.addEventListener('click', () => jumpTo(entry));
    search.results.append(item);
  });
  setActiveResult(0, false);
}

function clearSearch() {
  if (!state?.search.input.value) return;
  state.search.input.value = '';
  renderResults();
}

/** Open the tab of a result, focus the setting and bring it into view. */
function jumpTo(entry) {
  clearSearch();
  activateTab(entry.tabId);
  const panel = state.rendered.get(entry.tabId)?.panel;
  if (!panel) return;
  panel.focus({ preventScroll: true });
  if (entry.kind === 'tab') return;
  const pick = (id) => panel.querySelector(`[data-yp-find="${CSS.escape(id)}"]`);
  const visible = (node) => {
    for (let current = node; current && current !== panel; current = current.parentElement) {
      if (current.hidden) return false;
    }
    return true;
  };
  let node = pick(entry.id);
  if (node && visible(node)) {
    const group = node.closest('details.yp-card');
    if (group) group.open = true;
    node.querySelector('input, select, textarea, button, a[href]')?.focus({ preventScroll: true });
  } else {
    const section = entry.sectionId ? pick(entry.sectionId) : null;
    if (section && visible(section)) node = section;
    else node = [...panel.querySelectorAll('.yp-card')].find(visible) ?? null;
  }
  if (!node) return;
  node.scrollIntoView({
    block: 'center',
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
  node.classList.remove('is-found');
  void node.offsetWidth;
  node.classList.add('is-found');
  node.addEventListener('animationend', () => node.classList.remove('is-found'), { once: true });
}

function buildSearch() {
  const row = el('div', 'yp-settings__search');
  const box = el('div', 'yp-search');
  const glyph = el('span', 'yp-search__icon');
  glyph.append(iconNode('search'));
  const input = el('input', 'yp-search__input');
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.placeholder = t('panel.search');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-label', t('panel.search'));
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-keyshortcuts', '/ Control+k Meta+k');
  input.setAttribute('aria-controls', 'yp-settings-results');
  const clear = el('button', 'yp-search__clear');
  clear.type = 'button';
  clear.hidden = true;
  clear.append(iconNode('close'));
  clear.setAttribute('aria-label', t('panel.searchClear'));
  clear.title = t('panel.searchClear');
  box.append(glyph, input, clear);
  row.append(box);

  const results = el('div', 'yp-hits');
  results.id = 'yp-settings-results';
  results.hidden = true;
  results.setAttribute('role', 'listbox');
  results.setAttribute('aria-label', t('panel.search'));
  const empty = el('p', 'yp-hits__empty');
  empty.setAttribute('role', 'status');

  input.addEventListener('input', renderResults);
  clear.addEventListener('click', () => {
    clearSearch();
    input.focus();
  });
  input.addEventListener('keydown', (event) => {
    if (!state?.search) return;
    if (event.key === 'ArrowDown') setActiveResult(state.search.active + 1);
    else if (event.key === 'ArrowUp') setActiveResult(state.search.active - 1);
    else if (event.key === 'Enter' && state.search.found[state.search.active]) {
      jumpTo(state.search.found[state.search.active]);
    } else return;
    event.preventDefault();
  });

  return {
    row,
    search: { input, clear, results, empty, index: null, found: [], active: -1 },
  };
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function teardown() {
  if (!state) return;
  const root = state.root;
  clearTimeout(state.closeTimer);
  state.layout.removeEventListener('change', state.updateTabLayout);
  document.removeEventListener('keydown', onKeyDown, true);
  emit('interface:preview', null);
  root.remove();
  state = null;
  unlockPageScroll();
  if (previousFocus?.isConnected) previousFocus.focus?.();
  previousFocus = null;
}

export function closeSettings() {
  if (!state || state.closing) return;
  state.closing = true;
  const root = state.root;
  root.classList.add('is-closing');
  const finish = (event) => {
    if (event && event.target !== root) return;
    root.removeEventListener('animationend', finish);
    teardown();
  };
  root.addEventListener('animationend', finish);
  state.closeTimer = setTimeout(finish, 200);
}

function focusables() {
  if (!state) return [];
  return [
    ...state.dialog.querySelectorAll(
      'button, input, select, textarea, a[href], [tabindex]',
    ),
  ].filter((node) => node.tabIndex >= 0 && !node.matches(':disabled') && node.getClientRects().length);
}

function onKeyDown(event) {
  if (!state) return;
  if (document.querySelector('.yp-confirm-overlay')) return;

  const typing =
    event.target instanceof Element &&
    event.target.closest('input, textarea, select, [contenteditable="true"]');
  const shortcut =
    (event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) ||
    ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k');
  if (shortcut && state.search) {
    event.preventDefault();
    event.stopPropagation();
    state.search.input.focus();
    state.search.input.select();
    return;
  }

  if (event.key === 'Escape') {
    event.stopPropagation();
    if (state.search.input.value) {
      clearSearch();
      state.search.input.focus();
    } else closeSettings();
    return;
  }
  if (event.key !== 'Tab') return;

  const nodes = focusables();
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  const focused = document.activeElement;
  if (!state.dialog.contains(focused)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  } else if (event.shiftKey && (focused === first || focused === state.dialog)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && focused === last) {
    event.preventDefault();
    first.focus();
  }
}

function save() {
  if (!state) return;
  saveSettings(state.draft);
  showToast(t('panel.saved'), { type: 'success' });
  closeSettings();
}

async function reset() {
  if (!state) return;
  const opened = state;
  const confirmed = await confirmDialog({
    title: t('panel.resetTitle'),
    message: t('panel.resetText'),
    confirmLabel: t('common.reset'),
    danger: true,
  });
  if (!confirmed || state !== opened) return;
  state.draft = getDefaults();
  rerenderAll();
}

function buildDialog(tabs, active) {
  const root = el('div', 'yp-settings-backdrop');
  root.id = ROOT_ID;

  const dialog = el('div', 'yp-settings');
  dialog.tabIndex = -1;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'yp-settings-title');

  const header = el('header', 'yp-settings__header');
  const close = el('button', 'yp-settings__x');
  close.type = 'button';
  close.dataset.ypClose = '';
  close.setAttribute('aria-label', t('common.close'));
  close.title = t('common.close');
  close.append(iconNode('close'));
  const heading = el('div', 'yp-settings__heading');
  const mark = el('span', 'yp-settings__mark');
  mark.append(iconNode('play', 18));
  const title = el('h2', 'yp-settings__title', SCRIPT_NAME);
  title.id = 'yp-settings-title';
  heading.append(mark, title);

  const searchUi = buildSearch();
  header.append(heading, searchUi.row, close);

  const strip = el('div', 'yp-settings__tabs');
  strip.setAttribute('role', 'tablist');
  strip.setAttribute('aria-label', SCRIPT_NAME);
  const layout = window.matchMedia(WIDE_LAYOUT);
  const updateTabLayout = () => {
    strip.setAttribute('aria-orientation', layout.matches ? 'vertical' : 'horizontal');
    strip.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  updateTabLayout();
  layout.addEventListener('change', updateTabLayout);
  for (const tab of tabs) strip.append(tabButton(tab, tab.id === active));

  const body = el('div', 'yp-settings__body');
  body.append(searchUi.search.results, searchUi.search.empty);

  const actions = el('div', 'yp-settings__actions');
  const resetButton = el('button', 'yp-btn-ui yp-btn-ui--text yp-btn-ui--danger', t('common.reset'));
  const cancelButton = el('button', 'yp-btn-ui yp-btn-ui--tonal', t('common.cancel'));
  const saveButton = el('button', 'yp-btn-ui yp-btn-ui--primary', t('common.save'));
  for (const button of [resetButton, cancelButton, saveButton]) {
    button.type = 'button';
    attachRipple(button);
  }
  resetButton.addEventListener('click', reset);
  cancelButton.addEventListener('click', closeSettings);
  saveButton.addEventListener('click', save);
  actions.append(resetButton, cancelButton, saveButton);

  dialog.append(header, strip, body, actions);
  root.append(dialog);

  root.addEventListener('click', (event) => {
    if (event.target === root || event.target.closest?.('[data-yp-close]')) closeSettings();
  });

  strip.addEventListener('click', (event) => {
    const button = event.target.closest?.('[data-yp-tab]');
    if (!button) return;
    clearSearch();
    activateTab(button.dataset.ypTab);
  });
  strip.addEventListener('keydown', (event) => {
    const buttons = [...strip.querySelectorAll('[data-yp-tab]')];
    const current = event.target.closest?.('[data-yp-tab]');
    if (!current) return;
    const index = buttons.indexOf(current);
    let next = index;
    const forward = layout.matches ? 'ArrowDown' : 'ArrowRight';
    const backward = layout.matches ? 'ArrowUp' : 'ArrowLeft';
    if (event.key === forward) next = (index + 1) % buttons.length;
    else if (event.key === backward) {
      next = (index - 1 + buttons.length) % buttons.length;
    } else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else return;
    event.preventDefault();
    clearSearch();
    activateTab(buttons[next].dataset.ypTab);
    buttons[next].focus({ preventScroll: true });
  });

  return { root, dialog, body, layout, updateTabLayout, search: searchUi.search };
}

/** Open the settings dialog (optionally on a given tab id). */
export function openSettings(tabId) {
  teardown();
  const tabs = collectTabs();
  if (!tabs.length) return;
  const active = tabs.some((tab) => tab.id === tabId) ? tabId : tabs[0].id;

  const shell = buildDialog(tabs, active);
  const { root, dialog } = shell;
  state = {
    ...shell,
    draft: cloneSettings(getSettings()),
    tabs,
    active,
    rendered: new Map(),
  };

  document.addEventListener('keydown', onKeyDown, true);
  previousFocus = document.activeElement;
  (document.body || document.documentElement).append(root);
  lockPageScroll();
  activateTab(active);
  dialog.focus();
  requestAnimationFrame(() => {
    if (state?.root !== root) return;
    root.classList.add('is-open');
    updateBadges();
  });
}

export { isSettingsOpen };
