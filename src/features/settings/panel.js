import {
  SCRIPT_NAME, SCRIPT_VERSION, SETTINGS_DOCK_KEY, SETTINGS_TAB_KEY,
} from '../../core/constants.js';
import { emit, on } from '../../core/bus.js';
import { getFeatures } from '../../core/features.js';
import {
  getDefaults,
  previewSettings,
  saveSettings,
  snapshotSettings,
} from '../../core/settings.js';
import { getValue, setValue } from '../../core/storage.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { attachRipple } from '../../ui/ripple.js';
import { showToast } from '../../ui/toast.js';
import { debounce, el } from '../../utils/dom.js';
import { withAllowedAuthor } from '../commentFilter/filter.js';
import { resolveActiveTab } from './active-tab.js';
import { confirmDialog } from './confirm.js';
import {
  clampDockWidth,
  DOCK_COMPACT,
  DOCK_DEFAULT,
  DOCK_MAX,
  DOCK_MIN,
  dockOffset,
} from './dock.js';
import { renderTab } from './renderer.js';
import { buildIndex, highlight, searchIndex, tokenize } from './search.js';

/**
 * Docked settings panel: a full-height rail on the right that **pushes the
 * page** aside while it is open, so every change can be watched on the real
 * page. Edits are applied to the page immediately (`previewSettings`) but stay
 * in memory: Save persists them, Cancel (or closing) puts the snapshot taken
 * when the panel opened back on the page.
 *
 * The rail always docks, at every window size: the page keeps a minimum width
 * next to it and is shifted, never covered. Below `DOCK_COMPACT` the tab rail
 * drops its labels so the controls stay usable.
 *
 * Structure: header, a vertical tab rail (icons + labels) and a content column
 * with the active tab title, search, the lazily rendered tab body and the
 * Reset / Cancel / Save footer. The left edge is a drag handle that resizes and
 * remembers the rail width, and the panel reopens on the tab last looked at.
 */

const ROOT_ID = 'yp-settings-root';
/** Matches the slide / padding transitions in settings.css. */
const CLOSE_MS = 280;

/** @type {null | { root: HTMLElement, rail: HTMLElement, strip: HTMLElement,
 *   ink: HTMLElement, body: HTMLElement, tabTitle: HTMLElement,
 *   tabBadge: HTMLElement, status: HTMLElement, resizer: HTMLElement,
 *   draft: object, draftRevision: number, hoverTab: string|null, tabs: object[],
 *   active: string, rendered: Map<string, object>,
 *   search: object, width: number, wanted: number, compact: boolean,
 *   baseline: object, saving: boolean }} */
let state = null;
/** Panel being animated out; a reopen cancels it instead of stacking roots. */
let closing = null;
let viewportFrame = 0;
let previousFocus = null;

// An author allowed from the live panel (or YouTube's own notice) must survive
// the next preview tick and a later Save while the rail is open.
on('commentFilter:allowed', (author) => {
  if (!state) return;
  const draft = state.draft.commentFilter;
  const baseline = state.baseline.commentFilter;
  if (!draft || !baseline) return;
  draft.allowAuthors = withAllowedAuthor(draft.allowAuthors || [], author);
  baseline.allowAuthors = withAllowedAuthor(baseline.allowAuthors || [], author);
  // A mounted allowAuthors textarea still holds its old value; rebuild the
  // active tab from the merged draft so a later edit cannot overwrite the
  // allow, then keep the page showing the other unsaved fields.
  rerenderAll();
  applyPreview();
});

// Every label in the open rail was translated when it was rendered. Switching
// the UI language (a live preview applies it immediately) leaves the rail in
// the old language and the search index matching old words, so re-translate
// the static chrome and rebuild both. Deferred: this fires inside the change
// handler of the control being rebuilt.
on('settings:general', (next, prev) => {
  if (next.language === prev?.language) return;
  queueMicrotask(() => {
    if (!state) return;
    relabelChrome();
    state.search.index = null;
    rerenderAll();
    if (state.search.input.value) renderResults();
  });
});

const setText = (node, text) => {
  if (node && node.textContent !== text) node.textContent = text;
};
const setLabel = (node, label) => {
  if (!node) return;
  if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label);
  if (node.title !== label) node.title = label;
};
const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Re-translate the parts of the rail built once at open: the tab labels, the
 * search field, the footer buttons and the accessible names. Panels are
 * rebuilt separately by `rerenderAll`.
 */
function relabelChrome() {
  if (!state) return;
  const { strip, chrome } = state;
  for (const button of strip.querySelectorAll('[data-yp-tab]')) {
    const tab = state.tabs.find((candidate) => candidate.id === button.dataset.ypTab);
    if (!tab) continue;
    setText(button.querySelector('.yp-settings__tab-label'), t(tab.titleKey));
    applyNavBadge(button, tab);
  }
  const { input, clear, results, empty } = state.search;
  setLabel(input, t('panel.search'));
  input.placeholder = t('panel.search');
  setLabel(clear, t('panel.searchClear'));
  results.setAttribute('aria-label', t('panel.search'));
  setText(empty.querySelector('.yp-hits__empty-title'), t('panel.searchEmpty'));
  setText(empty.querySelector('.yp-hits__empty-hint'), t('panel.searchEmptyHint'));
  setText(empty.querySelector('.yp-hits__empty-action'), t('panel.searchClear'));
  setLabel(chrome.close, t('common.close'));
  setText(chrome.statusText, t('panel.preview'));
  chrome.status.title = t('panel.previewHint');
  setText(chrome.reset, t('common.reset'));
  setText(chrome.cancel, t('common.cancel'));
  setText(chrome.save, t('common.save'));
  setLabel(chrome.resizer, t('panel.resize'));
}

const cloneSettings = (settings) => JSON.parse(JSON.stringify(settings));

/* ------------------------------------------------------------------ */
/* Live preview                                                        */
/* ------------------------------------------------------------------ */

/** Re-apply the draft to the page; never while Save is persisting it. */
function applyPreview() {
  if (!state || state.saving) return;
  previewSettings(state.draft);
  updateDirty();
}

const schedulePreview = debounce(applyPreview, 120);

/** Apply a pending preview now (Save, Reset). */
function flushPreview() {
  schedulePreview.cancel();
  applyPreview();
}

function isDirty() {
  return (
    Boolean(state) &&
    JSON.stringify(state.draft) !== JSON.stringify(state.baseline)
  );
}

function updateDirty() {
  if (!state) return;
  const dirty = isDirty();
  state.status.hidden = !dirty;
  state.root.classList.toggle('is-dirty', dirty);
}

/** Every draft edit: preview soon, refresh badges, show the preview chip. */
function onDraftChange() {
  if (state) {
    // Panes built before this edit are refreshed when they are opened; the
    // active pane refreshed itself before calling us. See `ensurePanel`.
    state.draftRevision += 1;
    const active = state.rendered.get(state.active);
    if (active) active.revision = state.draftRevision;
  }
  schedulePreview();
  updateBadges();
  updateDirty();
}

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

/** YouTube's layout viewport (fixed positioning) ends before the page scrollbar. */
function layoutWidth() {
  return document.documentElement?.clientWidth || window.innerWidth || 0;
}

function setVar(name, value) {
  document.documentElement.style.setProperty(name, value);
}

function clearVars() {
  for (const name of ['--yp-settings-dock', '--yp-settings-panel']) {
    document.documentElement.style.removeProperty(name);
  }
}

function syncGeometry() {
  if (!state) return;
  setVar('--yp-settings-panel', `${state.width}px`);
  state.resizer.setAttribute('aria-valuenow', String(state.width));
}

/**
 * Push the page aside by the rail width plus a gap. The rail never overlays
 * the page and never touches it: there is no modal mode to switch to, only the
 * compact rail for small widths.
 */
function syncDockMode() {
  if (!state) return;
  const compact = state.width < DOCK_COMPACT;
  state.compact = compact;
  state.root.classList.toggle('is-compact', compact);
  document.documentElement.classList.add('yp-settings-docked');
  setVar('--yp-settings-dock', `${dockOffset(state.width, layoutWidth())}px`);
  // Compact mode hides the tab labels, which changes the pill's geometry.
  moveInk({ force: true });
}

function applyWidth(width, { persist = false } = {}) {
  if (!state) return;
  // Remember what the user asked for, so a temporarily small window does not
  // overwrite the choice: the effective width is re-derived from it on resize.
  state.wanted = Number.isFinite(Number(width)) ? Number(width) : state.wanted;
  state.width = clampDockWidth(state.wanted, layoutWidth());
  syncGeometry();
  syncDockMode();
  if (persist) setValue(SETTINGS_DOCK_KEY, Math.round(state.wanted));
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */

/** Tabs contributed by every registered feature, in feature order. */
function collectTabs() {
  const tabs = [];
  for (const feature of getFeatures()) {
    for (const tab of feature.tabs || []) tabs.push({ ...tab, featureId: feature.id });
  }
  return tabs;
}

function tabButton(tab, active) {
  const button = el('button', `yp-settings__tab${active ? ' is-active' : ''}`);
  button.type = 'button';
  button.id = `yp-tab-${tab.id}`;
  button.dataset.ypTab = tab.id;
  // Navigation buttons, not ARIA tabs: the page's own `[role="tab"]` styles
  // (feed tabs) would otherwise repaint this rail.
  if (active) button.setAttribute('aria-current', 'true');
  button.setAttribute('aria-controls', `yp-panel-${tab.id}`);
  button.tabIndex = active ? 0 : -1;

  const glyph = el('span', 'yp-settings__tab-icon');
  glyph.append(iconNode(tab.icon || 'settings', 20));
  button.append(glyph, el('span', 'yp-settings__tab-label', t(tab.titleKey)));
  if (tab.badge && tab.railBadge !== false) button.append(el('span', 'yp-settings__badge'));
  applyNavBadge(button, tab);
  return button;
}

/**
 * A tab may declare `navBadge()` returning a short translated label while it
 * has something the user has not seen (the Updates tab does). The dot sits on
 * the tab icon, so it works in the compact rail too, and the label joins the
 * tooltip for screen readers.
 */
function applyNavBadge(button, tab) {
  const badge = typeof tab.navBadge === 'function' ? tab.navBadge(state?.draft) || '' : '';
  const title = badge ? `${t(tab.titleKey)} · ${badge}` : t(tab.titleKey);
  // `title =` re-parses the attribute even when unchanged; this runs for every
  // tab on every draft edit.
  if (button.title !== title) button.title = title;
  const glyph = button.querySelector('.yp-settings__tab-icon');
  let dot = glyph?.querySelector('.yp-settings__tab-dot');
  if (badge && !dot && glyph) {
    dot = el('span', 'yp-settings__tab-dot');
    dot.setAttribute('aria-hidden', 'true');
    glyph.appendChild(dot);
  } else if (!badge) {
    dot?.remove();
  }
}

/** Re-read every tab's badge (opening a tab may have marked it as seen). */
function syncNavBadges() {
  if (!state) return;
  for (const button of state.strip.querySelectorAll('[data-yp-tab]')) {
    const tab = state.tabs.find((candidate) => candidate.id === button.dataset.ypTab);
    if (tab) applyNavBadge(button, tab);
  }
}

/** Fill every tab badge from the draft, and the active tab's content-head badge. */
function updateBadges() {
  if (!state) return;
  for (const tab of state.tabs) {
    if (!tab.badge) continue;
    const node = state.strip.querySelector(
      `#yp-tab-${CSS.escape(tab.id)} .yp-settings__badge`,
    );
    if (!node) continue;
    const text = tab.badge(state.draft);
    node.textContent = text || '';
    node.hidden = !text;
  }
  updateHeader();
  // Draft-based nav dots (such as Appearance) follow every edit too.
  syncNavBadges();
}

/** Active tab title + badge in the content head. */
function updateHeader() {
  if (!state) return;
  const tab = state.tabs.find((candidate) => candidate.id === state.active);
  const title = tab ? t(tab.titleKey) : '';
  if (state.tabTitle.textContent !== title) state.tabTitle.textContent = title;
  const badge = tab?.badge ? tab.badge(state.draft) || '' : '';
  if (state.tabBadge.textContent !== badge) state.tabBadge.textContent = badge;
  state.tabBadge.hidden = !badge;
}

/* ------------------------------------------------------------------ */
/* Panels                                                              */
/* ------------------------------------------------------------------ */

function ensurePanel(tab) {
  let entry = state.rendered.get(tab.id);
  if (entry) {
    if (entry.revision === state.draftRevision) return entry;
    // A pane built before the latest edit (hover-built, usually) is updated
    // from the draft instead of rebuilt. Custom tabs have no refresh hook, but
    // they are cheap to rebuild and may show saved state.
    if (entry.view.refresh) {
      entry.view.refresh();
      entry.revision = state.draftRevision;
      return entry;
    }
    entry.panel.remove();
    state.rendered.delete(tab.id);
  }

  const panel = el('div', 'yp-settings__panel');
  panel.id = `yp-panel-${tab.id}`;
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-labelledby', `yp-tab-${tab.id}`);
  panel.tabIndex = 0;
  panel.hidden = true;

  const opened = state;
  const view = renderTab(tab, {
    draft: state.draft,
    featureId: tab.featureId,
    onChange: onDraftChange,
    onPreview: (ruleId) => emit('interface:preview', ruleId),
    rerender: rerenderAll,
    reloadDraft,
    isDialogOpen: () => state === opened,
  });
  panel.append(view.root);
  state.body.append(panel);
  state.strip
    .querySelector(`#yp-tab-${CSS.escape(tab.id)}`)
    ?.setAttribute('aria-controls', panel.id);

  entry = { panel, view, revision: state.draftRevision, entered: false, warmed: false };
  state.rendered.set(tab.id, entry);
  return entry;
}

/**
 * Show or hide a pane. The entrance animation belongs to the first mount: a
 * pane that was already built (hover-built, or visited before) becomes visible
 * at once, so a switch no longer restarts a 180 ms fade and its style recalc.
 */
function showPanel(entry, on) {
  if (!on) {
    entry.panel.hidden = true;
    entry.panel.classList.remove('is-active', 'is-entering');
    return;
  }
  if (!entry.entered) {
    entry.entered = true;
    if (!prefersReducedMotion()) {
      entry.panel.classList.add('is-entering');
      entry.panel.addEventListener('animationend', (event) => {
        // Child animations bubble; only the pane's own entrance clears it.
        if (event.target === entry.panel) entry.panel.classList.remove('is-entering');
      });
    }
  }
  entry.panel.classList.add('is-active');
  entry.panel.hidden = false;
  // Showing a pane lays it out anyway, so it needs no background warm-up.
  entry.warmed = true;
}

/**
 * Park the sliding pill on the active tab. `offsetTop`/`offsetHeight` are read
 * from the rail, so the pill follows the tabs through label wrapping, the
 * compact rail and the rail's own scrolling.
 *
 * Both reads force layout, and the resizer calls this on every drag frame, so
 * the result is cached per tab and rail mode (the only two things that move it
 * — tab labels never wrap) and a drag frame is a no-op.
 */
function moveInk({ force = false } = {}) {
  if (!state?.ink) return;
  const key = `${state.active}|${state.compact ? 'compact' : 'wide'}`;
  if (!force && state.inkKey === key) return;
  const active = state.strip.querySelector('.yp-settings__tab.is-active');
  if (!active) return;
  state.inkKey = key;
  state.ink.style.height = `${active.offsetHeight}px`;
  state.ink.style.transform = `translateY(${active.offsetTop}px)`;
}

function activateTab(tabId) {
  const tab = state.tabs.find((candidate) => candidate.id === tabId);
  if (!tab) return;
  // Remember the page the user last looked at, so the next open returns there.
  if (state.active !== tabId) setValue(SETTINGS_TAB_KEY, tabId);
  state.active = tabId;
  ensurePanel(tab);
  state.strip.querySelectorAll('[data-yp-tab]').forEach((button) => {
    const on = button.dataset.ypTab === tabId;
    button.classList.toggle('is-active', on);
    if (on) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
    button.tabIndex = on ? 0 : -1;
  });
  // Everything that reads geometry happens before the new pane is unhidden:
  // the pill and the strip scroll only need the rail, so the click handler
  // never forces a layout of the freshly built pane. The browser lays the
  // pane out once, for the frame that shows it.
  moveInk({ force: true });
  state.strip
    .querySelector('.yp-settings__tab.is-active')
    ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  state.body.scrollTop = 0;
  for (const [id, entry] of state.rendered) showPanel(entry, id === tabId);
  updateHeader();
  // Rendering a tab may have consumed its badge (the Updates tab marks the
  // release as seen), so the rail is refreshed after the panel exists.
  syncNavBadges();
}

/**
 * Lay a hidden pane out once so its first visit does not pay for it. The pane
 * is made absolute, invisible and as wide as the scroll body for the duration
 * of one synchronous task — the browser never paints between these statements
 * — and Chrome keeps that result when the pane returns to its normal place.
 * The scroll body is the containing block (`settings.css`).
 *
 * @returns {boolean} whether the pane actually had a box to lay out.
 */
function warmPanel(panel) {
  if (!panel.isConnected) return false;
  panel.hidden = false;
  panel.style.position = 'absolute';
  panel.style.visibility = 'hidden';
  panel.style.insetInline = '0';
  panel.style.insetBlockStart = '0';
  try {
    // A plain `void panel.offsetHeight` is dropped by the minifier, so the
    // value is returned: an empty or still-hidden pane has nothing to warm.
    return Boolean(panel.offsetHeight);
  } finally {
    panel.style.position = '';
    panel.style.visibility = '';
    panel.style.insetInline = '';
    panel.style.insetBlockStart = '';
    panel.hidden = true;
  }
}

/**
 * Build and lay out a pane the user is about to open.
 *
 * A pointer entering a tab, or keyboard focus landing on one, is the only
 * signal that arrives *before* the click. Doing the render there keeps the
 * whole cost off the click handler without any background task: an idle
 * prefetch looks free, but it runs heavy renders between input events, and a
 * click that arrives while one is running waits for it (measured at ~100 ms on
 * a live page). Hovering has no such failure mode, and moving across several
 * tabs only ever builds those tabs — never the ones the user ignores.
 *
 * The pane is warmed again on every new hover because any later layout change
 * (the next hover building a sibling, a preview repaint) discards the cached
 * layout; the read costs about a millisecond and makes the click paint-only.
 * Tabs whose render has a side effect opt out with `prebuild: false`.
 */
function prebuild(tabId) {
  if (!state || tabId === state.active || tabId === state.hoverTab) return;
  // While the search overlays the rail there is no pane to show, and a build
  // now would only be invalidated by clearing the search.
  if (state.rail.classList.contains('is-searching')) return;
  const tab = state.tabs.find((candidate) => candidate.id === tabId);
  if (!tab || tab.prebuild === false) return;
  state.hoverTab = tabId;
  const entry = ensurePanel(tab);
  if (entry.panel.hidden) entry.warmed = warmPanel(entry.panel) || entry.warmed;
}

/**
 * Forget which tab was last hovered once the pointer leaves the rail, so
 * coming back to the same tab builds (and warms) it again after the layouts in
 * between have been invalidated.
 */
function resetHover() {
  if (state) state.hoverTab = null;
}

/** Drop every rendered panel and rebuild the active one (reset / import). */
function rerenderAll() {
  if (!state) return;
  const focusWasInPane = state.body.contains(document.activeElement);
  // Rebuilt structure and freshly translated labels can move the pill.
  state.inkKey = null;
  for (const { panel } of state.rendered.values()) panel.remove();
  for (const button of state.strip.querySelectorAll('[data-yp-tab]')) {
    button.removeAttribute('aria-controls');
  }
  state.rendered.clear();
  activateTab(state.active);
  updateBadges();
  // Rebuilt panes need their hover build again: a reset, an import or a
  // language switch replaces every one of them, and no new pointer event is
  // guaranteed while the pointer already rests on a tab.
  const hovered = state.hoverTab;
  state.hoverTab = null;
  if (hovered) prebuild(hovered);
  if (focusWasInPane) state.rendered.get(state.active)?.panel.focus({ preventScroll: true });
}

/** Replace the draft with the persisted settings (after an import). */
function reloadDraft() {
  if (!state) return;
  schedulePreview.cancel();
  state.baseline = snapshotSettings();
  state.draft = cloneSettings(state.baseline);
  rerenderAll();
  updateDirty();
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

/** Keep the combobox's announced state in step with the visible result list. */
function setSearchExpanded(open) {
  const input = state.search.input;
  input.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (!open) input.removeAttribute('aria-activedescendant');
}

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
  search.empty.hidden = true;
  search.results.replaceChildren();
  state.rail.classList.toggle('is-searching', searching);
  state.body.scrollTop = 0;
  search.found = [];
  search.active = -1;
  if (!searching) {
    search.results.hidden = true;
    setSearchExpanded(false);
    emit('interface:preview', null);
    return;
  }

  search.index ??= buildIndex(state.tabs);
  search.found = searchIndex(search.index, query);
  if (!search.found.length) {
    search.empty.hidden = false;
    search.results.hidden = true;
    setSearchExpanded(false);
    return;
  }
  search.results.hidden = false;
  setSearchExpanded(true);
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
    if (group) {
      // The renderer treats the tab's sections as an accordion. Close the open
      // siblings now — not on the queued `toggle` event — so the layout is
      // final before `scrollIntoView` computes where to stop.
      for (const peer of group.parentElement.querySelectorAll('details.yp-card[open]')) {
        if (peer === group) continue;
        if (peer.ypDisclosure) peer.ypDisclosure.close({ instant: true });
        else peer.open = false;
      }
      group.open = true;
    }
    node.querySelector('input, select, textarea, button, a[href]')?.focus({ preventScroll: true });
  } else {
    const section = entry.sectionId ? pick(entry.sectionId) : null;
    if (section && visible(section)) node = section;
    else node = [...panel.querySelectorAll('.yp-card')].find(visible) ?? null;
  }
  if (!node) return;
  node.scrollIntoView({
    block: 'center',
    behavior: prefersReducedMotion() ? 'instant' : 'smooth',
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
  // A composed empty state: the live region is the title, so a search that
  // matches nothing is announced once, while the icon, hint and clear button
  // stay out of it.
  const empty = el('div', 'yp-hits__empty');
  empty.hidden = true;
  const emptyIcon = el('span', 'yp-hits__empty-icon');
  emptyIcon.append(iconNode('search', 26));
  const emptyTitle = el('p', 'yp-hits__empty-title', t('panel.searchEmpty'));
  emptyTitle.setAttribute('role', 'status');
  const emptyHint = el('p', 'yp-hits__empty-hint', t('panel.searchEmptyHint'));
  const emptyClear = el('button', 'yp-btn-ui yp-btn-ui--tonal yp-hits__empty-action', t('panel.searchClear'));
  emptyClear.type = 'button';
  attachRipple(emptyClear);
  emptyClear.addEventListener('click', () => {
    clearSearch();
    state?.search.input.focus();
  });
  empty.append(emptyIcon, emptyTitle, emptyHint, emptyClear);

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

export const isSettingsOpen = () => Boolean(state);

export function closeSettings() {
  finish({ restore: true });
}

/** True when a YouTube dialog, menu or our confirmation owns Escape. */
function nativeOverlayOpen() {
  if (document.querySelector('.yp-confirm-overlay')) return true;
  const visible = (node) => Boolean(node.getClientRects?.().length);
  return (
    [...document.querySelectorAll('tp-yt-iron-overlay-backdrop')].some(visible) ||
    [...document.querySelectorAll('ytd-popup-container > *')].some(visible)
  );
}

function finish({ restore }) {
  if (!state) return;
  const snapshot = state;
  state = null;
  emit('panel:state', false);

  document.removeEventListener('keydown', onKeyDown, true);
  window.removeEventListener('resize', onViewportResize);
  if (viewportFrame) {
    cancelAnimationFrame(viewportFrame);
    viewportFrame = 0;
  }
  emit('interface:preview', null);
  // Drop a pending preview, then put the snapshot taken at open back on the page.
  schedulePreview.cancel();
  if (restore && snapshot.baseline) previewSettings(snapshot.baseline);

  snapshot.root.classList.remove('is-open');
  snapshot.root.classList.add('is-closing');
  // Let the page padding animate back while the rail slides out.
  setVar('--yp-settings-dock', '0px');

  const reduced = prefersReducedMotion();
  const root = snapshot.root;
  const timer = setTimeout(() => {
    root.remove();
    if (!state) {
      clearVars();
      document.documentElement.classList.remove('yp-settings-docked', 'yp-settings-resizing');
    }
    if (closing?.root === root) closing = null;
  }, reduced ? 0 : CLOSE_MS);
  closing = { root, timer };

  if (previousFocus?.isConnected) previousFocus.focus?.({ preventScroll: true });
  previousFocus = null;
}

function cancelClosing() {
  if (!closing) return;
  clearTimeout(closing.timer);
  closing.root.remove();
  closing = null;
}

function onKeyDown(event) {
  if (!state) return;
  if (nativeOverlayOpen()) return;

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

  if (event.key !== 'Escape') return;
  event.stopPropagation();
  // First Escape clears the search, the next one closes the rail.
  if (state.search.input.value) {
    clearSearch();
    state.search.input.focus();
  } else closeSettings();
}

function save() {
  if (!state) return;
  // Persist exactly what the page is already showing.
  flushPreview();
  state.saving = true;
  saveSettings(state.draft);
  showToast(t('panel.saved'), { type: 'success' });
  finish({ restore: false });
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
  flushPreview();
}

/* ------------------------------------------------------------------ */
/* Rail resize                                                         */
/* ------------------------------------------------------------------ */

function bindResizer(resizer) {
  let drag = null;

  const widthAt = (clientX) => clampDockWidth(layoutWidth() - clientX, layoutWidth());

  resizer.addEventListener('pointerdown', (event) => {
    if (!state || event.button !== 0) return;
    event.preventDefault();
    drag = { id: event.pointerId, frame: 0, pending: 0 };
    resizer.setPointerCapture(event.pointerId);
    resizer.classList.add('is-active');
    document.documentElement.classList.add('yp-settings-resizing');
  });

  resizer.addEventListener('pointermove', (event) => {
    if (!drag || !state) return;
    drag.pending = widthAt(event.clientX);
    if (drag.frame) return;
    drag.frame = requestAnimationFrame(() => {
      if (!drag || !state) return;
      drag.frame = 0;
      state.width = drag.pending;
      syncGeometry();
      // The page shift may need a different mode while dragging.
      syncDockMode();
    });
  });

  const end = () => {
    if (!drag) return;
    if (drag.frame) cancelAnimationFrame(drag.frame);
    drag = null;
    resizer.classList.remove('is-active');
    document.documentElement.classList.remove('yp-settings-resizing');
    if (state) applyWidth(state.width, { persist: true });
  };
  resizer.addEventListener('pointerup', end);
  resizer.addEventListener('pointercancel', end);
  resizer.addEventListener('lostpointercapture', end);

  resizer.addEventListener('keydown', (event) => {
    if (!state) return;
    const step = event.shiftKey ? 48 : 16;
    let width = state.width;
    if (event.key === 'ArrowLeft') width += step;
    else if (event.key === 'ArrowRight') width -= step;
    else if (event.key === 'Home') width = DOCK_MIN;
    else if (event.key === 'End') width = DOCK_MAX;
    else return;
    event.preventDefault();
    applyWidth(width, { persist: true });
  });
}

/* ------------------------------------------------------------------ */
/* Open                                                                */
/* ------------------------------------------------------------------ */

function buildPanel(tabs, active) {
  const root = el('div', 'yp-settings-dock');
  root.id = ROOT_ID;

  // A div with an ARIA role, not an <aside>: YouTube's clean-up rules target
  // `aside`, and the rail must never be mistaken for the guide.
  const rail = el('div', 'yp-settings');
  rail.setAttribute('role', 'complementary');
  rail.setAttribute('aria-labelledby', 'yp-settings-title');
  rail.tabIndex = -1;

  const header = el('header', 'yp-settings__header');
  const close = el('button', 'yp-settings__x');
  close.type = 'button';
  close.dataset.ypClose = '';
  close.setAttribute('aria-label', t('common.close'));
  close.title = t('common.close');
  close.append(iconNode('close'));
  const heading = el('div', 'yp-settings__heading');
  const title = el('h2', 'yp-settings__title', SCRIPT_NAME);
  title.id = 'yp-settings-title';
  heading.append(title, el('span', 'yp-settings__ver', `v${SCRIPT_VERSION}`));
  // The search sits in the header, between the title and the close button, so
  // it is reachable from every tab without scrolling the content.
  const searchUi = buildSearch();
  header.append(heading, searchUi.row, close);

  const main = el('div', 'yp-settings__main');

  const strip = el('div', 'yp-settings__tabs');
  strip.setAttribute('role', 'navigation');
  strip.setAttribute('aria-label', SCRIPT_NAME);
  // The pill glides between tabs; it starts without a transition so opening the
  // panel does not fly it in from the top of the rail.
  const ink = el('div', 'yp-settings__tab-ink');
  ink.setAttribute('aria-hidden', 'true');
  ink.style.transition = 'none';
  strip.appendChild(ink);
  for (const tab of tabs) strip.appendChild(tabButton(tab, tab.id === active));

  const content = el('div', 'yp-settings__content');
  const contentHead = el('div', 'yp-settings__content-head');
  const tabTitle = el('h3', 'yp-settings__tab-title');
  tabTitle.id = 'yp-settings-tab-title';
  const tabBadge = el('span', 'yp-settings__tab-badge');
  tabBadge.hidden = true;
  contentHead.append(tabTitle, tabBadge);

  const body = el('div', 'yp-settings__body');
  body.append(searchUi.search.results, searchUi.search.empty);

  const actions = el('div', 'yp-settings__actions');
  const status = el('div', 'yp-settings__status');
  status.hidden = true;
  status.title = t('panel.previewHint');
  status.append(
    el('span', 'yp-settings__status-dot'),
    el('span', 'yp-settings__status-text', t('panel.preview')),
  );

  const resetButton = el('button', 'yp-btn-ui yp-btn-ui--ghost yp-btn-ui--danger', t('common.reset'));
  const cancelButton = el('button', 'yp-btn-ui yp-btn-ui--tonal', t('common.cancel'));
  const saveButton = el('button', 'yp-btn-ui yp-btn-ui--primary', t('common.save'));
  for (const button of [resetButton, cancelButton, saveButton]) {
    button.type = 'button';
    attachRipple(button);
  }
  resetButton.addEventListener('click', reset);
  cancelButton.addEventListener('click', closeSettings);
  saveButton.addEventListener('click', save);

  const buttons = el('div', 'yp-settings__actions-row');
  buttons.append(resetButton, el('span', 'yp-settings__spacer'), cancelButton, saveButton);
  actions.append(status, buttons);

  content.append(contentHead, body, actions);
  main.append(strip, content);
  rail.append(header, main);

  const resizer = el('div', 'yp-settings-dock__resizer');
  resizer.tabIndex = 0;
  resizer.setAttribute('role', 'separator');
  resizer.setAttribute('aria-orientation', 'vertical');
  resizer.setAttribute('aria-label', t('panel.resize'));
  resizer.title = t('panel.resize');
  resizer.setAttribute('aria-valuemin', String(DOCK_MIN));
  resizer.setAttribute('aria-valuemax', String(DOCK_MAX));
  bindResizer(resizer);

  root.append(rail, resizer);

  root.addEventListener('click', (event) => {
    if (event.target.closest?.('[data-yp-close]')) closeSettings();
  });

  // Intent, not a background timer: the pane of the tab the pointer rests on
  // (or keyboard focus reaches) is built and laid out before the click.
  strip.addEventListener('pointerover', (event) => {
    const button = event.target.closest?.('[data-yp-tab]');
    if (button) prebuild(button.dataset.ypTab);
  });
  strip.addEventListener('pointerleave', resetHover);
  strip.addEventListener('focusin', (event) => {
    const button = event.target.closest?.('[data-yp-tab]');
    if (button) prebuild(button.dataset.ypTab);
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
    if (event.key === 'ArrowDown') next = (index + 1) % buttons.length;
    else if (event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else return;
    event.preventDefault();
    clearSearch();
    activateTab(buttons[next].dataset.ypTab);
    buttons[next].focus({ preventScroll: true });
  });

  return {
    root, rail, strip, ink, body, tabTitle, tabBadge, status, resizer,
    search: searchUi.search,
    // Built once at open, re-translated in place on a language switch.
    chrome: {
      close, status, statusText: status.querySelector('.yp-settings__status-text'),
      reset: resetButton, cancel: cancelButton, save: saveButton, resizer,
    },
  };
}

function onViewportResize() {
  if (viewportFrame) return;
  viewportFrame = requestAnimationFrame(() => {
    viewportFrame = 0;
    if (!state) return;
    applyWidth(state.wanted);
  });
}

/** Open the settings panel (optionally on a given tab id). */
export function openSettings(tabId) {
  const wanted = typeof tabId === 'string' ? tabId : null;
  if (state) {
    if (wanted && state.tabs.some((tab) => tab.id === wanted)) activateTab(wanted);
    return;
  }
  cancelClosing();

  const tabs = collectTabs();
  if (!tabs.length) return;
  // An explicit tab (e.g. from the Comments panel) wins, then the tab that was
  // open last time, then the first one. Opening a tab also remembers it.
  const active = resolveActiveTab(tabs, wanted, getValue(SETTINGS_TAB_KEY, ''));
  if (!active) return;
  setValue(SETTINGS_TAB_KEY, active);
  const ui = buildPanel(tabs, active);
  const remembered = clampDockWidth(getValue(SETTINGS_DOCK_KEY, DOCK_DEFAULT), layoutWidth());
  const baseline = snapshotSettings();
  state = {
    ...ui,
    draft: cloneSettings(baseline),
    baseline,
    saving: false,
    tabs,
    active,
    rendered: new Map(),
    /** Bumped by every edit; see `ensurePanel`. */
    draftRevision: 0,
    /** Last tab the pointer or keyboard focused; see `prebuild`. */
    hoverTab: null,
    wanted: getValue(SETTINGS_DOCK_KEY, DOCK_DEFAULT),
    width: remembered,
    compact: false,
    /** Cache key for `moveInk`; see there. */
    inkKey: null,
  };
  emit('panel:state', true);

  syncGeometry();
  previousFocus = document.activeElement;
  document.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('resize', onViewportResize);
  (document.body || document.documentElement).appendChild(state.root);
  syncDockMode();
  // Paint the page unshifted first, then let the padding transition run.
  setVar('--yp-settings-dock', '0px');
  activateTab(active);
  updateBadges();
  requestAnimationFrame(() => {
    if (!state) return;
    state.root.classList.add('is-open');
    // Start the page shift on the same frame the rail slides in.
    setVar('--yp-settings-dock', `${dockOffset(state.width, layoutWidth())}px`);
    // The pill is in place; from now on it animates between tabs.
    state.ink.style.transition = '';
  });
  state.rail.focus({ preventScroll: true });
}
