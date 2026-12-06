import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const gm = await import('./stubs/gm-client.mjs');
const { UPDATES_SEEN_KEY } = await import('../src/core/constants.js');
const { compareVersions, newestVersion, RELEASES, unseenReleases } = await import(
  '../src/features/settings/updates.js'
);
const { updatesTab } = await import('../src/features/settings/tabs/updates.js');
const { ICON_NAMES } = await import('../src/ui/icons.js');

const locales = {};
for (const name of ['en', 'ru', 'zh', 'es', 'pt', 'de', 'fr', 'ja']) {
  locales[name] = (await import(`../src/i18n/locales/${name}.js`)).default;
}

const panelSource = readFileSync(
  new URL('../src/features/settings/panel.js', import.meta.url),
  'utf8',
);
const css = readFileSync(new URL('../src/styles/settings.css', import.meta.url), 'utf8');

test('versions compare numerically, part by part', () => {
  assert.equal(compareVersions('0.16.0', '0.9.9'), 1);
  assert.equal(compareVersions('0.16.10', '0.16.9'), 1);
  assert.equal(compareVersions('v0.2', '0.2.0'), 0);
  assert.equal(compareVersions('0.1.0', '0.1.1'), -1);
});

test('the release list is newest first and every entry is dated', () => {
  for (let i = 1; i < RELEASES.length; i += 1) {
    assert.equal(compareVersions(RELEASES[i - 1].version, RELEASES[i].version), 1);
  }
  for (const release of RELEASES) {
    assert.equal(release.upcoming, undefined, release.version);
    assert.match(release.date, /^\d{4}-\d{2}-\d{2}$/, release.version);
    assert.ok(release.items.length, release.version);
  }
  assert.equal(newestVersion(), RELEASES[0].version);
  assert.equal(newestVersion(), '0.45.0');
  const latest = RELEASES[0];
  assert.equal(latest.version, '0.45.0');
  assert.equal(latest.date, '2026-12-06');
  assert.deepEqual(latest.items, [
    'updates.v0450.commentImages', 'updates.v0450.commentSearch', 'updates.v0450.inlineTimes',
  ]);
});

test('upcoming releases are skipped by the newest-version helpers', () => {
  const releases = [
    { version: '0.3.0', upcoming: true, items: ['a'] },
    { version: '0.2.0', date: '2026-01-02', items: ['b'] },
    { version: '0.1.0', date: '2026-01-01', items: ['c'] },
  ];
  assert.equal(newestVersion(releases), '0.2.0');
  assert.deepEqual(
    unseenReleases('', releases).map((release) => release.version),
    ['0.2.0', '0.1.0'],
  );
  assert.deepEqual(unseenReleases('0.2.0', releases), []);
});

test('unseen releases stop at the version the user has read', () => {
  const released = RELEASES.map((release) => release.version);
  assert.deepEqual(unseenReleases('').map((release) => release.version), released);
  assert.deepEqual(
    unseenReleases(released[1]).map((release) => release.version),
    [released[0]],
  );
  assert.deepEqual(unseenReleases(released[0]), []);
  assert.deepEqual(unseenReleases('9.0.0'), []);
});

test('the tab identifies itself, has an icon and a renderer', () => {
  assert.equal(updatesTab.id, 'updates');
  assert.ok(updatesTab.titleKey in locales.en);
  assert.ok(ICON_NAMES.includes(updatesTab.icon), updatesTab.icon);
  assert.equal(typeof updatesTab.render, 'function');
  assert.equal(typeof updatesTab.navBadge, 'function');
});

test('the rail badge shows until the newest released version has been seen', () => {
  gm.__reset();
  assert.equal(updatesTab.navBadge(), locales.en['updates.new']);
  gm.GM_setValue(UPDATES_SEEN_KEY, newestVersion());
  assert.equal(updatesTab.navBadge(), '');
  gm.GM_setValue(UPDATES_SEEN_KEY, '0.1.0');
  assert.equal(updatesTab.navBadge(), locales.en['updates.new']);
  gm.__reset();
});

test('every release item is translated in every locale', () => {
  for (const release of RELEASES) {
    for (const key of release.items) {
      for (const [name, map] of Object.entries(locales)) {
        assert.ok(key in map, `${name}: ${key}`);
      }
    }
  }
});

test('the panel draws a dot for nav badges and refreshes it after a tab renders', () => {
  assert.match(panelSource, /function applyNavBadge\(button, tab\)/);
  assert.match(panelSource, /yp-settings__tab-dot/);
  assert.match(panelSource, /function syncNavBadges\(\)/);
  const activate = panelSource.indexOf('function activateTab');
  const shown = panelSource.indexOf('showPanel(entry, id === tabId)', activate);
  const refreshed = panelSource.indexOf('syncNavBadges();', activate);
  assert.ok(shown > activate && refreshed > shown, 'the badge is re-read after the pane renders');
  assert.match(css, /\.yp-settings__tab-dot\s*\{[^}]*position:\s*absolute/);
  assert.match(css, /\.yp-release\.is-latest\s*\{[^}]*var\(--yp-primary\)/);
});

test('the Updates tab is never built on hover', () => {
  // Rendering marks the newest release as seen, so a hover build would clear
  // the rail dot without the user ever opening the tab.
  assert.equal(updatesTab.prebuild, false);
  assert.match(panelSource, /tab\.prebuild === false/);
});
