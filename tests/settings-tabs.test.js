import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { generalTab } from '../src/features/general/settings.js';
import { interfaceTab } from '../src/features/interface/settings.js';
import { playerTab } from '../src/features/player/settings.js';
import { dislikesTab } from '../src/features/dislikes/settings.js';
import { commentKitTab } from '../src/features/commentKit/settings.js';
import { commentFilterTab } from '../src/features/commentFilter/settings.js';
import { aboutTab } from '../src/features/settings/tabs/about.js';
import { loggingTab } from '../src/features/logging/tab.js';
import { ICON_NAMES } from '../src/ui/icons.js';
import { buildIndex } from '../src/features/settings/search.js';
import { closeOpenSiblings } from '../src/features/settings/renderer.js';
import { NAV_GROUPS, RULES, navGroupTitleKey, ruleId } from '../src/features/interface/rules.js';
import en from '../src/i18n/locales/en.js';

register('./stubs/gm-loader.mjs', import.meta.url);
const { translateTabs } = await import('../src/features/translate/settings.js');
const { cacheTab } = await import('../src/features/cache/settings.js');

const tabs = [generalTab(), interfaceTab(), dislikesTab(), playerTab(), commentKitTab(), commentFilterTab(),
  ...translateTabs(), cacheTab(), loggingTab, aboutTab];

/** Flatten nested `group` controls into the switches and fields they contain. */
const flatten = (controls) =>
  (controls || []).flatMap((control) =>
    control.type === 'group' ? flatten(control.controls) : [control],
  );

test('Interface places page settings together and exposes every hide rule once', () => {
  const sections = interfaceTab().sections;
  for (const [titleKey, paths] of [
    ['interface.group.nav', ['nav.home', 'navButton']],
    ['interface.group.feed', ['feed.watched', 'grid.home']],
    ['interface.group.watch', ['watch.comments', 'chrome.endCards']],
    ['shorts.title', ['autoScroll', 'scrollDelay', 'skipLong', 'maxDuration']],
    ['interface.group.channel', ['channel.trailer', 'grid.channel']],
    ['interface.group.subscriptions', ['subscriptions.mixes', 'grid.subscriptions']],
    ['interface.group.search', ['search.shelves']],
    ['cards.title', ['hideAvatar', 'fullTitles', 'hideMetadata', 'hoverPreview', 'watched.style']],
    ['layout.title', ['grid.targetWidth']],
  ]) {
    const section = sections.find((item) => item.titleKey === titleKey);
    assert.equal(section?.collapsible, true, titleKey);
    const controls = flatten(section.controls);
    for (const path of paths) assert.ok(controls.some((control) => control.path === path), path);
  }
  const ruleIds = flatten(sections.flatMap(({ controls }) => controls))
    .map((control) => control.ruleId)
    .filter(Boolean);
  assert.deepEqual(
    ruleIds.sort(),
    RULES.filter((rule) => !rule.masterOnly).map(ruleId).sort(),
  );
});

test('the Header group follows Clean-up and precedes the Sidebar', () => {
  const sections = interfaceTab().sections;
  const header = sections.findIndex(({ titleKey }) => titleKey === 'interface.group.header');
  const nav = sections.findIndex(({ titleKey }) => titleKey === 'interface.group.nav');
  assert.ok(header > 0, 'Header section');
  assert.ok(header < nav, 'Header comes before the Sidebar');
});

test('the Sidebar block mirrors the guide with a master switch per section', () => {
  const nav = interfaceTab().sections.find(({ titleKey }) => titleKey === 'interface.group.nav');
  assert.equal(nav.open, true, 'the guide is open by default');
  const groups = nav.controls.filter((control) => control.type === 'group');
  assert.deepEqual(
    groups.map((group) => group.titleKey),
    NAV_GROUPS.map(navGroupTitleKey),
  );
  for (const group of groups) {
    assert.ok(group.descKey, `${group.titleKey} needs a description`);
    const switches = flatten(group.controls).filter((control) => control.path);
    assert.ok(switches.length, `${group.titleKey} needs switches`);
    if (group.master) {
      for (const control of switches) assert.ok(group.master.paths.includes(control.path));
      const sectionRule = NAV_GROUPS.find((item) => navGroupTitleKey(item) === group.titleKey).section;
      if (sectionRule) assert.ok(group.master.paths.includes(`nav.${sectionRule}`));
    }
  }
});

test('Interface search distinguishes the three feature switches and their groups', () => {
  const index = buildIndex([interfaceTab()]);
  for (const [id, sectionId] of [
    ['enabled', 'interface:interface.section'],
    ['layout:enabled', 'interface:layout.title'],
    ['shorts:enabled', 'interface:shorts.title'],
    ['layout:grid.home', 'interface:interface.group.feed'],
  ]) {
    const hits = index.filter((entry) => entry.id === id);
    assert.equal(hits.length, 1, id);
    assert.equal(hits[0].sectionId, sectionId);
  }
});

test('Home can show layout controls even when Interface hiding is disabled', () => {
  const home = interfaceTab().sections.find(({ titleKey }) => titleKey === 'interface.group.feed');
  const draft = { interface: { enabled: false }, layout: { enabled: true } };
  const columns = home.controls.find(({ path }) => path === 'grid.home');
  const hideWatched = home.controls.find(({ path }) => path === 'feed.watched');
  assert.equal(home.showIf(draft.interface, draft), true);
  assert.equal(columns.featureId, 'layout');
  assert.equal(columns.showIf(draft.layout, draft), true);
  assert.equal(hideWatched.showIf(draft.interface, draft), false);
});

test('tab ids, titles and icons', () => {
  const ids = tabs.map((tab) => tab.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const tab of tabs) {
    assert.ok(tab.titleKey in en, tab.id);
    assert.ok(ICON_NAMES.includes(tab.icon), `${tab.id}: ${tab.icon}`);
  }
});

test('expanding a section closes the open ones beside it and leaves other parents alone', () => {
  const parent = {};
  const elsewhere = {};
  const make = (parentElement, open) => {
    const entry = {
      open,
      closed: false,
      closedWith: null,
      box: { parentElement },
      isOpen: () => entry.open,
      close: (options) => {
        entry.closed = true;
        entry.closedWith = options ?? {};
        entry.open = false;
      },
    };
    return entry;
  };
  const first = make(parent, true);
  const second = make(parent, true);
  const third = make(parent, false);
  const foreign = make(elsewhere, true);
  const disclosures = [first, second, third, foreign];

  closeOpenSiblings(disclosures, second.box);

  assert.equal(first.closed, true, 'the other open section closes');
  assert.equal(second.closed, false, 'the section being opened stays open');
  assert.equal(third.closed, false, 'an already closed section is untouched');
  assert.equal(foreign.closed, false, 'a section under another parent is untouched');
  assert.deepEqual(first.closedWith, { instant: false });

  const fourth = make(parent, true);
  closeOpenSiblings([fourth], second.box, { instant: true });
  assert.deepEqual(fourth.closedWith, { instant: true }, 'search closes instantly');
});

test('spec tabs have titled sections and unique control paths', () => {
  for (const tab of tabs) {
    if (!tab.sections) continue; // custom render() tabs
    const paths = [];
    for (const section of tab.sections) {
      assert.ok(section.titleKey in en, `${tab.id} section`);
      if (section.descKey) assert.ok(section.descKey in en, `${tab.id} ${section.descKey}`);
      for (const control of flatten(section.controls)) {
        if (control.hintKey) assert.ok(control.hintKey in en, control.hintKey);
        if (control.path) paths.push(`${control.featureId ?? tab.id}:${control.path}`);
      }
    }
    assert.equal(new Set(paths).size, paths.length, `${tab.id} duplicate path`);
  }
});
