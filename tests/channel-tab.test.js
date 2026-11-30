import test from 'node:test';
import assert from 'node:assert/strict';
import en from '../src/i18n/locales/en.js';
import { getFeatures } from '../src/core/features.js';
import { normalizeFields } from '../src/core/schema.js';
import {
  CHANNEL_TABS,
  channelRedirect,
  channelTabTarget,
} from '../src/features/general/channel.js';
import { generalTab } from '../src/features/general/settings.js';
// Registers the feature so the schema can be inspected.
import '../src/features/general/index.js';

const flatten = (controls) =>
  (controls || []).flatMap((control) =>
    control.type === 'group' ? flatten(control.controls) : [control],
  );

/* Matcher --------------------------------------------------------------- */

test('a channel root lands on the chosen tab in every form', () => {
  for (const root of ['/@fixture', '/channel/UCabc123', '/c/legacy-name', '/user/old-name']) {
    assert.equal(channelTabTarget(root, 'videos'), `${root}/videos`, root);
    assert.equal(channelTabTarget(`${root}/`, 'videos'), `${root}/videos`, `${root}/`);
    assert.equal(channelTabTarget(`${root}/featured`, 'shorts'), `${root}/shorts`, `${root}/featured`);
    assert.equal(channelTabTarget(`${root}/featured/`, 'about'), `${root}/about`, `${root}/featured/`);
  }
  assert.deepEqual(CHANNEL_TABS, [
    'default',
    'videos',
    'shorts',
    'playlists',
    'streams',
    'community',
    'about',
  ]);
});

test('every supported tab can be the target', () => {
  for (const tab of CHANNEL_TABS) {
    const expected = tab === 'default' ? null : `/@fixture/${tab}`;
    assert.equal(channelTabTarget('/@fixture', tab), expected, tab);
  }
});

test('channel tabs, live pages and subpaths are left alone', () => {
  for (const path of [
    '/@fixture/videos',
    '/@fixture/shorts',
    '/@fixture/featured/videos',
    '/channel/UCabc123/featured/about',
    '/channel/UCabc123/live',
  ]) {
    assert.equal(channelTabTarget(path, 'videos'), null, path);
  }
});

test('a handle may contain dots, but encoded and malformed roots are skipped', () => {
  assert.equal(channelTabTarget('/@foo.bar', 'videos'), '/@foo.bar/videos');
  assert.equal(channelTabTarget('/@foo-bar_baz.9', 'videos'), '/@foo-bar_baz.9/videos');
  for (const path of [
    '/@foo%20bar',
    '/c/My%20Channel',
    '/user/na%2Fme',
    '/@',
    '/@foo//',
    '//@foo',
    '/channel/',
    '/c/',
    '/user/',
    '/@foo.bar/baz/qux',
  ]) {
    assert.equal(channelTabTarget(path, 'videos'), null, path);
  }
});

test('non-channel pages are never redirected', () => {
  for (const path of [
    '/',
    '/watch',
    '/results',
    '/feed/subscriptions',
    '/playlist?list=PL1',
    '/shorts/mock-short-1',
    '/post/Ugkx',
    '/hashtag/music',
    '/@fixture/live',
  ]) {
    assert.equal(channelTabTarget(path, 'videos'), null, path);
  }
});

test('an unknown or default tab is a no-op', () => {
  assert.equal(channelTabTarget('/@fixture', 'default'), null);
  assert.equal(channelTabTarget('/@fixture', ''), null);
  assert.equal(channelTabTarget('/@fixture', 'featured'), null);
  assert.equal(channelTabTarget('/@fixture', undefined), null);
  assert.equal(channelTabTarget('', 'videos'), null);
});

test('the redirect keeps the query and the hash', () => {
  assert.equal(
    channelRedirect({ pathname: '/@fixture', search: '?si=abc', hash: '#top' }, 'videos'),
    '/@fixture/videos?si=abc#top',
  );
  assert.equal(
    channelRedirect({ pathname: '/channel/UCabc', search: '', hash: '' }, 'streams'),
    '/channel/UCabc/streams',
  );
  assert.equal(channelRedirect({ pathname: '/watch', search: '?v=x', hash: '' }, 'videos'), '');
  assert.equal(channelRedirect({ pathname: '/@fixture' }, 'default'), '');
});

test('the redirect target can never be redirected again', () => {
  for (const tab of ['videos', 'shorts', 'playlists', 'streams', 'community', 'about']) {
    const target = channelTabTarget('/@fixture', tab);
    assert.ok(target);
    assert.equal(channelTabTarget(target, tab), null, tab);
    assert.equal(channelTabTarget(target, 'videos'), null, `second pass for ${tab}`);
  }
});

/* Settings -------------------------------------------------------------- */

test('the General tab owns the channel landing option', () => {
  const section = generalTab().sections.find((entry) => entry.titleKey === 'general.sectionChannels');
  assert.ok(section, 'Channels section');
  assert.ok(en[section.descKey], section.descKey);
  const control = flatten(section.controls).find((entry) => entry.path === 'channelTab');
  assert.ok(control, 'channelTab control');
  assert.equal(control.type, 'select');
  assert.equal(control.labelKey in en, true);
  assert.equal(control.hintKey in en, true);
  assert.deepEqual(control.options().map((option) => option.value), CHANNEL_TABS);
  for (const option of control.options()) assert.ok(en[option.labelKey], option.labelKey);
});

test('the channel landing setting defaults to the current behavior and normalizes', () => {
  const general = getFeatures().find((feature) => feature.id === 'general');
  assert.ok(general, 'general feature');
  assert.equal(general.fields.channelTab.default, 'default');
  assert.deepEqual(general.fields.channelTab.values, CHANNEL_TABS);
  assert.equal(normalizeFields(general.fields, { channelTab: 'videos' }).channelTab, 'videos');
  assert.equal(normalizeFields(general.fields, { channelTab: 'nope' }).channelTab, 'default');
});

test('the redirect runs at boot and on navigation, never on a live preview', () => {
  const general = getFeatures().find((feature) => feature.id === 'general');
  assert.ok(general, 'general feature');
  const calls = [];
  const previous = globalThis.location;
  globalThis.location = {
    origin: 'https://www.youtube.com',
    pathname: '/@boot',
    search: '',
    hash: '',
    replace: (url) => {
      calls.push(url);
    },
  };
  try {
    // A settings draft is announced with the previous section. Navigating here
    // would drop the user's unsaved changes, so a preview must never redirect.
    general.apply(
      { language: 'en', channelTab: 'videos', navButton: true },
      { language: 'en', channelTab: 'default', navButton: true },
    );
    assert.deepEqual(calls, [], 'a live preview must not navigate');

    // The boot apply carries no previous section.
    general.apply({ language: 'en', channelTab: 'videos', navButton: true }, null);
    assert.deepEqual(calls, ['/@boot/videos'], 'boot redirects a channel root');

    // A later YouTube navigation is redirected by the navigate hook.
    general.navigate('https://www.youtube.com/@second');
    assert.deepEqual(calls, ['/@boot/videos', '/@second/videos']);

    // Changing or saving the setting mid-page takes effect on the next visit.
    general.apply(
      { language: 'en', channelTab: 'shorts', navButton: true },
      { language: 'en', channelTab: 'videos', navButton: true },
    );
    assert.equal(calls.length, 2, 'a saved change does not yank the current page');
  } finally {
    globalThis.location = previous;
  }
});
