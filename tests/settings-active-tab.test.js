import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SETTINGS_TAB_KEY } from '../src/core/constants.js';
import { resolveActiveTab } from '../src/features/settings/active-tab.js';

const panelSource = readFileSync(new URL('../src/features/settings/panel.js', import.meta.url), 'utf8');
const tabs = [{ id: 'general' }, { id: 'interface' }, { id: 'player' }];

test('an explicit tab request wins over the remembered one', () => {
  assert.equal(resolveActiveTab(tabs, 'player', 'interface'), 'player');
});

test('without a request the last opened tab is reused', () => {
  assert.equal(resolveActiveTab(tabs, null, 'interface'), 'interface');
  assert.equal(resolveActiveTab(tabs, undefined, 'player'), 'player');
});

test('an unknown request falls back to the remembered tab', () => {
  assert.equal(resolveActiveTab(tabs, 'removed', 'interface'), 'interface');
});

test('an unknown or missing memory falls back to the first tab', () => {
  assert.equal(resolveActiveTab(tabs, null, 'removed'), 'general');
  assert.equal(resolveActiveTab(tabs, null, ''), 'general');
  assert.equal(resolveActiveTab(tabs, null, null), 'general');
  assert.equal(resolveActiveTab(tabs, null, 42), 'general');
  assert.equal(resolveActiveTab(tabs), 'general');
});

test('an empty or malformed tab list resolves to nothing', () => {
  assert.equal(resolveActiveTab([], null, 'interface'), null);
  assert.equal(resolveActiveTab(null, null, 'interface'), null);
  assert.equal(resolveActiveTab([{}, { id: '' }], null, 'interface'), null);
});

test('the panel stores and restores the open tab', () => {
  assert.equal(SETTINGS_TAB_KEY, 'yp_settings_tab_v1');
  assert.match(panelSource, /resolveActiveTab\(tabs, wanted, getValue\(SETTINGS_TAB_KEY/);
  assert.match(panelSource, /setValue\(SETTINGS_TAB_KEY, active\)/);
  // Switching tabs while the panel is open updates the remembered value too.
  assert.match(panelSource, /if \(state\.active !== tabId\) setValue\(SETTINGS_TAB_KEY, tabId\)/);
});
