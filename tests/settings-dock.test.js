import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  clampDockWidth,
  DOCK_DEFAULT,
  DOCK_FULL,
  DOCK_GAP,
  DOCK_MAX,
  DOCK_MIN,
  DOCK_PAGE_MIN,
  dockOffset,
  isFullDock,
} from '../src/features/settings/dock.js';

const panelSource = readFileSync(new URL('../src/features/settings/panel.js', import.meta.url), 'utf8');
const indexSource = readFileSync(new URL('../src/features/settings/index.js', import.meta.url), 'utf8');
const backupSource = readFileSync(
  new URL('../src/features/settings/tabs/backup.js', import.meta.url),
  'utf8',
);
const css = readFileSync(new URL('../src/styles/settings.css', import.meta.url), 'utf8');

test('the dock opens at 640 and can grow to 800', () => {
  assert.equal(DOCK_DEFAULT, 640);
  assert.equal(clampDockWidth(undefined, 1920), DOCK_DEFAULT);
  assert.equal(DOCK_MAX, 800);
  assert.equal(clampDockWidth(5000, 1920), DOCK_MAX);
  assert.equal(clampDockWidth(700, 1920), 700);
});

test('the rail stays inside its width bounds', () => {
  assert.equal(clampDockWidth(100, 1920), DOCK_MIN);
  assert.equal(clampDockWidth(5000, 1920), DOCK_MAX);
  assert.equal(clampDockWidth(500, 1920), 500);
});

test('a remembered width is kept but never exceeds 60% of the window', () => {
  assert.equal(clampDockWidth(600, 1920), 600);
  assert.equal(clampDockWidth(600, 1280), 464);
  assert.equal(clampDockWidth(DOCK_DEFAULT, 1024), DOCK_MIN);
});

test('the page keeps its minimum width whenever the window allows it', () => {
  assert.equal(clampDockWidth(DOCK_MAX, 1440), 624);
  assert.equal(clampDockWidth(DOCK_MAX, 1366), 550);
  for (const viewport of [1366, 1440, 1600, 1920]) {
    assert.ok(
      viewport - clampDockWidth(DOCK_MAX, viewport) >= DOCK_PAGE_MIN,
      `room at ${viewport}`,
    );
  }
});

test('a missing or broken width falls back to the default', () => {
  for (const value of [undefined, null, '', 'wide', NaN]) {
    assert.equal(clampDockWidth(value, 1920), DOCK_DEFAULT);
  }
});

test('the width is a whole number of pixels', () => {
  assert.equal(clampDockWidth(440.6, 1920), 441);
  assert.equal(clampDockWidth(440.4, 1920), 440);
});

test('an unknown viewport does not shrink the rail', () => {
  assert.equal(clampDockWidth(DOCK_DEFAULT, 0), DOCK_DEFAULT);
  assert.equal(clampDockWidth(DOCK_DEFAULT, undefined), DOCK_DEFAULT);
});

test('the page shift never exceeds the layout viewport', () => {
  assert.equal(dockOffset(440, 1569), 440 + DOCK_GAP);
  assert.equal(dockOffset(DOCK_MAX, 800), 800);
  assert.equal(dockOffset(DOCK_MIN, 0), DOCK_MIN + DOCK_GAP);
});

test('below 720 px the rail fills the window and pushes nothing', () => {
  assert.equal(DOCK_FULL, 720);
  assert.equal(isFullDock(719), true);
  assert.equal(isFullDock(720), false);
  assert.equal(isFullDock(0), false);
  assert.equal(isFullDock(undefined), false);
  // A phone has no page left to shift; padding it would only cost a relayout.
  for (const viewport of [390, 414, 600, 719]) {
    assert.equal(dockOffset(DOCK_MIN, viewport), 0, String(viewport));
  }
  assert.equal(dockOffset(DOCK_MIN, 720), DOCK_MIN + DOCK_GAP);
});

test('a full rail still reports its remembered width at every size', () => {
  // The full mode never overwrites the width the user chose; a phone-sized
  // window clamps only the effective width.
  assert.equal(clampDockWidth(DOCK_DEFAULT, 390), DOCK_MIN);
  assert.equal(clampDockWidth(700, 1920), 700);
});

test('the full rail is flagged in the DOM and styled to fill the window', () => {
  assert.match(panelSource, /isFullDock/);
  assert.match(panelSource, /is-full/);
  assert.match(css, /\.yp-settings-dock\.is-full \.yp-settings\s*\{[^}]*width:\s*100%/);
  assert.match(css, /\.yp-settings-dock\.is-full \.yp-settings-dock__resizer\s*\{[^}]*display:\s*none/);
  assert.match(css, /\.yp-settings-dock\.is-full \.yp-settings\s*\{[^}]*border-left:\s*0/);
});

test('the search combobox reports its expanded state', () => {
  assert.match(panelSource, /function setSearchExpanded\(open\) \{/);
  assert.match(panelSource, /input\.setAttribute\('aria-expanded', open \? 'true' : 'false'\)/);
  assert.match(panelSource, /input\.removeAttribute\('aria-activedescendant'\)/);
  assert.match(panelSource, /setSearchExpanded\(true\)/);
  assert.match(panelSource, /setSearchExpanded\(false\)/);
});

test('the shell is a non-modal, resizable, remembered dock', () => {
  assert.match(panelSource, /role',\s*'complementary'/);
  assert.doesNotMatch(panelSource, /aria-modal/);
  assert.doesNotMatch(panelSource, /lockPageScroll/);
  assert.match(panelSource, /clampDockWidth/);
  assert.match(panelSource, /SETTINGS_DOCK_KEY/);
  assert.match(panelSource, /getValue\(SETTINGS_DOCK_KEY/);
  assert.match(panelSource, /setValue\(SETTINGS_DOCK_KEY/);
  assert.match(panelSource, /function moveInk\(/);
  assert.match(panelSource, /function cancelClosing\(\)/);
  assert.match(panelSource, /header\.append\(heading, searchUi\.row, close\)/);
  assert.match(panelSource, /strip\.(?:append|appendChild)\(ink/);
  assert.match(panelSource, /ArrowLeft/);
  assert.doesNotMatch(panelSource, /yp-settings__section-title/, 'the content head owns the tab title');
});

test('edits preview on the page and only Save persists them', () => {
  assert.match(panelSource, /previewSettings/);
  assert.match(panelSource, /snapshotSettings/);
  assert.match(panelSource, /function flushPreview\(/);
  assert.match(panelSource, /schedulePreview\.cancel\(\)/);
  assert.match(panelSource, /previewSettings\(snapshot\.baseline\)/);
  assert.match(panelSource, /saveSettings\(state\.draft\)/);
  assert.match(panelSource, /status\.hidden\s*=\s*!dirty/);
  assert.match(panelSource, /const schedulePreview = debounce\(applyPreview,\s*120\)/);
});

test('the header carries the title but no YouTube logo', () => {
  const css = readFileSync(new URL('../src/styles/settings.css', import.meta.url), 'utf8');
  assert.doesNotMatch(panelSource, /yp-settings__mark/);
  assert.doesNotMatch(css, /\.yp-settings__mark/);
});

test('the header search fills the row so the close button sits at the right edge', () => {
  const css = readFileSync(new URL('../src/styles/settings.css', import.meta.url), 'utf8');
  assert.match(css, /\.yp-settings__search\s*\{[^}]*flex:\s*1 1 auto/);
});

test('the whole page content shifts with the dock, not just the masthead', () => {
  const css = readFileSync(new URL('../src/styles/settings.css', import.meta.url), 'utf8');
  // `ytd-app` is absolutely positioned with no `right`, so body padding never
  // moves it; anchoring its right edge to the dock (and letting `right` size
  // it) shifts every page. `width: auto` keeps an in-flow app untouched.
  assert.match(css, /html\.yp-settings-docked ytd-app\s*\{[^}]*left:\s*0 !important/);
  assert.match(css, /html\.yp-settings-docked ytd-app\s*\{[^}]*right:\s*var\(--yp-settings-dock/);
  assert.match(css, /html\.yp-settings-docked ytd-app\s*\{[^}]*width:\s*auto !important/);
  // Watch columns keep the width they had for the full viewport; without this
  // the sidebar stays under the rail and the content overflows.
  assert.match(css, /html\.yp-settings-docked #columns,\s*html\.yp-settings-docked #primary\s*\{[^}]*min-width:\s*0 !important/);
  // A narrower page needs a narrower sidebar, as YouTube does natively.
  assert.match(
    css,
    /html\.yp-settings-docked ytd-watch-flexy\s*\{[^}]*--ytd-watch-flexy-sidebar-width:\s*clamp\(300px,\s*30%,\s*427px\) !important/,
  );
});

test('fixed YouTube and Comment Kit surfaces move with the page shift', () => {
  const css = readFileSync(new URL('../src/styles/settings.css', import.meta.url), 'utf8');
  const commentCss = readFileSync(
    new URL('../src/features/commentKit/panel.css', import.meta.url),
    'utf8',
  );
  assert.match(css, /html\.yp-settings-docked #masthead-container\s*\{[^}]*right:\s*var\(--yp-settings-dock/);
  // YouTube's masthead is `width: 100%`, so `right` alone slides it left and
  // cuts the logo off-screen; the width has to become auto so `right` sizes it.
  assert.match(css, /html\.yp-settings-docked #masthead-container\s*\{[^}]*width:\s*auto/);
  assert.match(css, /html\.yp-settings-docked ytd-miniplayer\s*\{[^}]*right:\s*var\(--yp-settings-dock/);
  assert.match(commentCss, /html\.yp-settings-docked \.yp-comment-kit\.yp-ck-fixed\s*\{[^}]*inset-inline-end:\s*calc\(var\(--yp-settings-dock/);
  assert.match(commentCss, /html\.yp-settings-docked \.yp-comment-kit\.yp-ck-fixed\s*\{[^}]*inline-size:\s*min\(420px,\s*calc\(100% - var\(--yp-settings-dock/);
});

test('the guide entry toggles the dock', () => {
  assert.match(indexSource, /isSettingsOpen\(\)\s*\?\s*closeSettings\(\)\s*:\s*openSettings\(\)/);
});

test('a UI language switch re-translates the open rail', () => {
  // The tab labels, search field and footer are built once when the rail
  // opens, so a language switch has to relabel them in place; the tab bodies
  // and the search index are rebuilt.
  assert.match(panelSource, /on\('settings:general'/);
  assert.match(panelSource, /function relabelChrome\(\)/);
  assert.match(panelSource, /relabelChrome\(\);\s*\n\s*state\.search\.index = null;/);
  assert.match(panelSource, /chrome: \{/);
  assert.match(panelSource, /setText\(button\.querySelector\('\.yp-settings__tab-label'\)/);
  assert.match(panelSource, /input\.placeholder = t\('panel\.search'\)/);
});

test('a tab is built when the pointer or keyboard focus reaches it', () => {
  // A background (idle) prefetch looks free, but a click arriving while one
  // of its heavy renders is running waits for it — measured at ~100 ms on a
  // live page. Hover and focus are the only signals that arrive before the
  // click, so the build happens there and nothing runs otherwise.
  assert.match(panelSource, /function prebuild\(tabId\)/);
  assert.match(panelSource, /strip\.addEventListener\('pointerover'/);
  assert.match(panelSource, /strip\.addEventListener\('pointerleave', resetHover\)/);
  assert.match(panelSource, /strip\.addEventListener\('focusin'/);
  assert.match(panelSource, /prebuild\(button\.dataset\.ypTab\)/);
  assert.match(panelSource, /tabId === state\.active \|\| tabId === state\.hoverTab/);
  assert.match(panelSource, /tab\.prebuild === false/);
  assert.doesNotMatch(panelSource, /requestIdleCallback/);
  assert.doesNotMatch(panelSource, /schedulePrefetch/);
  // Rebuilding every pane (reset, import, language switch) re-warms the tab
  // the pointer rests on, since no new pointer event is guaranteed.
  assert.match(panelSource, /if \(hovered\) prebuild\(hovered\)/);
});

test('a hover-built pane is built but never laid out on hover', () => {
  // Laying the pane out on hover looked helpful, but the read forced a flush
  // of the whole page from inside the pointerover handler; a click arriving
  // right after waited for it (measured at ~0.5 s on a slow machine). The
  // build stays, the layout belongs to the frame that shows the pane.
  assert.doesNotMatch(panelSource, /warmPanel/);
  const prebuild = panelSource.slice(
    panelSource.indexOf('function prebuild(tabId)'),
    panelSource.indexOf('function resetHover()'),
  );
  assert.doesNotMatch(prebuild, /offsetHeight|offsetTop|scrollHeight|getBoundingClientRect|scrollIntoView/);
  assert.match(panelSource, /function prebuild\(tabId\)/);
  assert.match(panelSource, /state\.hoverTab = tabId;\s*\n\s*ensurePanel\(tab\);/);
  assert.match(panelSource, /is-searching/);
  assert.doesNotMatch(panelSource, /requestIdleCallback/);
});

test('a pane built before an edit is refreshed when it is opened', () => {
  // Hover-built panes hold the draft object but were laid out before later
  // edits; opening one must refresh bindings, visibility and draft watchers.
  assert.match(panelSource, /draftRevision: 0/);
  assert.match(panelSource, /state\.draftRevision \+= 1/);
  assert.match(panelSource, /entry\.revision === state\.draftRevision/);
  assert.match(panelSource, /entry\.view\.refresh\(\)/);
  assert.match(panelSource, /state\.rendered\.delete\(tab\.id\)/);
  assert.match(panelSource, /entry = \{ panel, view, revision: state\.draftRevision, entered: false \}/);
});

test('geometry is measured before the new pane is unhidden', () => {
  const activate = panelSource.indexOf('function activateTab');
  const ink = panelSource.indexOf('moveInk({ force: true, active: target })', activate);
  const built = panelSource.indexOf('ensurePanel(tab)', activate);
  const shown = panelSource.indexOf('showPanel(entry, id === tabId)', activate);
  assert.ok(ink > activate, 'the pill is moved in activateTab');
  assert.ok(ink < built, 'geometry is read before the pane is built');
  assert.ok(shown > ink, 'the pane is shown only after the geometry reads');
});

test('the exported backup does not soft-wrap the whole JSON', () => {
  // Wrapping a multi-kilobyte JSON document makes the browser lay out every
  // line when the Backup pane first opens; a nowrap read-only box shapes only
  // what is on screen.
  assert.match(backupSource, /yp-textarea--nowrap/);
  assert.match(backupSource, /exported\.wrap = 'off'/);
  const css = readFileSync(new URL('../src/styles/settings.css', import.meta.url), 'utf8');
  assert.match(css, /\.yp-textarea--nowrap\s*\{[^}]*white-space:\s*pre/);
});

test('a pane animates only on its first mount', () => {
  const css = readFileSync(new URL('../src/styles/settings.css', import.meta.url), 'utf8');
  assert.match(panelSource, /entry\.panel\.classList\.add\('is-entering'\)/);
  assert.match(panelSource, /if \(!prefersReducedMotion\(\)\) \{/);
  assert.match(css, /\.yp-settings__panel\.is-entering,/);
  assert.doesNotMatch(css, /\.yp-settings__panel,\s*\n\s*\.yp-hits/);
});
