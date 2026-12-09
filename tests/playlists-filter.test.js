import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DURATION_MODES,
  FILTERED_ATTR,
  PLAYLIST_FILTER_STYLE_ID,
  WATCHED_MODES,
  applyFilters,
  buildPlaylistCss,
  filtersActive,
  matchesItem,
  playlistSurfaceFor,
} from '../src/features/playlists/filter.js';
import { PLAYLIST_ITEM_SELECTOR } from '../src/features/playlists/items.js';

const item = (patch) => ({
  key: 'k',
  videoId: 'v',
  title: 'A video',
  seconds: 300,
  watched: false,
  ...patch,
});

test('playlists and the watch panel are surfaces; mixes are not', () => {
  assert.equal(playlistSurfaceFor('/playlist', '?list=PL123'), 'page');
  assert.equal(playlistSurfaceFor('/playlist/', '?list=WL'), 'page');
  assert.equal(playlistSurfaceFor('/watch', '?v=abc&list=PL123'), 'panel');
  assert.equal(playlistSurfaceFor('/watch', '?v=abc&list=WL'), 'panel');
  for (const [path, search] of [
    ['/playlist', '?list=RD123'],
    ['/watch', '?v=abc&list=RD123'],
    ['/watch', '?v=abc'],
    ['/', ''],
    ['/feed/subscriptions', ''],
    ['/results', '?search_query=x'],
    ['', ''],
  ]) {
    assert.equal(playlistSurfaceFor(path, search), null, `${path} ${search}`);
  }
});

test('filters are off until the query or a select changes', () => {
  assert.equal(filtersActive({ query: '', watched: 'all', duration: 'all' }), false);
  assert.equal(filtersActive({ query: '  ', watched: 'all', duration: 'all' }), false);
  assert.equal(filtersActive({ query: 'mix', watched: 'all', duration: 'all' }), true);
  assert.equal(filtersActive({ query: '', watched: 'unwatched', duration: 'all' }), true);
  assert.equal(filtersActive({ query: '', watched: 'all', duration: 'long' }), true);
});

test('search is a case-insensitive substring of the title', () => {
  const filters = (query) => ({ query, watched: 'all', duration: 'all' });
  assert.equal(matchesItem(item({ title: 'Deep House Mix' }), filters('house')), true);
  assert.equal(matchesItem(item({ title: 'Deep House Mix' }), filters('  MIX ')), true);
  assert.equal(matchesItem(item({ title: 'Deep House Mix' }), filters('techno')), false);
  assert.equal(matchesItem(item({ title: 'Deep House Mix' }), filters('')), true);
});

test('watched modes treat partial progress as unwatched', () => {
  const mode = (watched) => ({ query: '', watched, duration: 'all' });
  assert.equal(matchesItem(item({ watched: true }), mode('all')), true);
  assert.equal(matchesItem(item({ watched: false }), mode('all')), true);
  assert.equal(matchesItem(item({ watched: false }), mode('unwatched')), true);
  assert.equal(matchesItem(item({ watched: true }), mode('unwatched')), false);
  assert.equal(matchesItem(item({ watched: true }), mode('watched')), true);
  assert.equal(matchesItem(item({ watched: false }), mode('watched')), false);
});

test('duration modes only exclude unknown lengths when chosen', () => {
  const mode = (duration) => ({ query: '', watched: 'all', duration });
  assert.equal(matchesItem(item({ seconds: 599 }), mode('short')), true);
  assert.equal(matchesItem(item({ seconds: 600 }), mode('short')), false);
  assert.equal(matchesItem(item({ seconds: 600 }), mode('medium')), true);
  assert.equal(matchesItem(item({ seconds: 3600 }), mode('medium')), true);
  assert.equal(matchesItem(item({ seconds: 3601 }), mode('medium')), false);
  assert.equal(matchesItem(item({ seconds: 3601 }), mode('long')), true);
  assert.equal(matchesItem(item({ seconds: null }), mode('all')), true);
  assert.equal(matchesItem(item({ seconds: null }), mode('long')), false);
  assert.deepEqual(WATCHED_MODES, ['all', 'unwatched', 'watched']);
  assert.deepEqual(DURATION_MODES, ['all', 'short', 'medium', 'long']);
});

test('the generated sheet hides marked items', () => {
  assert.equal(PLAYLIST_FILTER_STYLE_ID, 'yp-playlist-style');
  const css = buildPlaylistCss();
  assert.ok(css.includes(`[${FILTERED_ATTR}]`));
  assert.ok(css.includes('display:none!important'));
});

function row({ href = '/watch?v=abc123', title = 'A video', duration = '5:00', progress = null } = {}) {
  const attrs = new Map();
  return {
    attrs,
    getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
    setAttribute: (name, value) => attrs.set(name, String(value)),
    removeAttribute: (name) => attrs.delete(name),
    hasAttribute: (name) => attrs.has(name),
    querySelector: (selector) => {
      if (selector.includes('video-title') || selector.includes('wc-endpoint') || selector.includes('/watch')) {
        return { getAttribute: (name) => (name === 'href' ? href : null), textContent: title };
      }
      if (selector.includes('time-status')) return { textContent: duration };
      if (selector.includes('progress')) {
        return progress == null ? null : { getAttribute: () => `width: ${progress}%;` };
      }
      return null;
    },
  };
}

function root(rows) {
  return {
    querySelectorAll: (selector) => {
      if (selector === PLAYLIST_ITEM_SELECTOR) return rows;
      return rows.filter((node) => node.hasAttribute(FILTERED_ATTR));
    },
  };
}

test('applyFilters marks non-matching rows and clears stale marks', () => {
  const keep = row({ title: 'Keep me', duration: '5:00' });
  const hide = row({ title: 'Hide me', duration: '1:10:00' });
  const scope = root([keep, hide]);
  const counts = ({ total, visible, changed }) => ({ total, visible, changed });

  assert.deepEqual(counts(applyFilters(scope, { query: '', watched: 'all', duration: 'long' })), {
    total: 2,
    visible: 1,
    changed: true,
  });
  assert.equal(keep.hasAttribute(FILTERED_ATTR), true);
  assert.equal(hide.hasAttribute(FILTERED_ATTR), false);

  // Same filters again: nothing changes.
  assert.deepEqual(counts(applyFilters(scope, { query: '', watched: 'all', duration: 'long' })), {
    total: 2,
    visible: 1,
    changed: false,
  });

  // A different filter moves the mark and counts again.
  assert.deepEqual(counts(applyFilters(scope, { query: 'keep', watched: 'all', duration: 'all' })), {
    total: 2,
    visible: 1,
    changed: true,
  });
  assert.equal(keep.hasAttribute(FILTERED_ATTR), false);
  assert.equal(hide.hasAttribute(FILTERED_ATTR), true);

  // Clearing every filter restores both and removes the marks.
  assert.deepEqual(counts(applyFilters(scope, { query: '', watched: 'all', duration: 'all' })), {
    total: 2,
    visible: 2,
    changed: true,
  });
  assert.equal(keep.attrs.size, 0);
  assert.equal(hide.attrs.size, 0);
});

test('the local watched store marks a row as watched', () => {
  const tracked = row({ href: '/watch?v=tracked1' });
  const scope = root([tracked]);
  applyFilters(scope, { query: '', watched: 'unwatched', duration: 'all' }, {
    isWatched: (id) => id === 'tracked1',
  });
  assert.equal(tracked.hasAttribute(FILTERED_ATTR), true);
});
