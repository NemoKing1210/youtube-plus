import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOLDERS_VERSION,
  MAX_ENTRIES,
  MAX_FOLDERS,
  assignPlaylist,
  folderOf,
  normalizeFolders,
  playlistIdFromHref,
  resolveFolders,
  slug,
} from '../src/features/playlists/folders.js';

test('a playlist id is read from a playlist or watch link', () => {
  assert.equal(playlistIdFromHref('/playlist?list=PL123'), 'PL123');
  assert.equal(playlistIdFromHref('https://www.youtube.com/playlist?list=PL1&si=x'), 'PL1');
  assert.equal(playlistIdFromHref('/watch?v=abc&list=PL9&index=2'), 'PL9');
  assert.equal(playlistIdFromHref('/watch?v=abc'), '');
  assert.equal(playlistIdFromHref('/feed/playlists'), '');
  assert.equal(playlistIdFromHref(''), '');
});

test('folders validate names, ids and playlist entries', () => {
  const result = normalizeFolders({
    version: 5,
    items: [
      {
        id: 'study',
        name: '  Study  ',
        playlistIds: ['PL1', ' PL1 ', '', null, 'PL2'],
      },
      { name: '   ' },
      null,
      { name: 'Later', playlistIds: ['PL3', 'PL1'] },
    ],
  });

  assert.equal(result.version, FOLDERS_VERSION);
  assert.deepEqual(result.items.map((folder) => folder.name), ['Study', 'Later']);
  assert.deepEqual(result.items[0].playlistIds, ['PL1', 'PL2']);
  // First folder wins; a playlist belongs to one folder at a time.
  assert.deepEqual(result.items[1].playlistIds, ['PL3']);
  assert.equal(result.items[1].id, 'later');
  assert.equal(slug('Later'), 'later');
});

test('folders cap at one hundred and five thousand entries', () => {
  const many = Array.from({ length: MAX_FOLDERS + 5 }, (_, index) => ({
    id: `f${index}`,
    name: `Folder ${index}`,
  }));
  assert.equal(normalizeFolders({ items: many }).items.length, MAX_FOLDERS);

  const ids = Array.from({ length: MAX_ENTRIES + 10 }, (_, index) => `PL${index}`);
  const big = normalizeFolders({ items: [{ name: 'Big', playlistIds: ids }] });
  assert.equal(big.items[0].playlistIds.length, MAX_ENTRIES);

  const long = normalizeFolders({ items: [{ name: 'x'.repeat(80) }] });
  assert.equal(long.items[0].name.length, 40);
});

test('duplicate ids and garbage input fall back safely', () => {
  const result = normalizeFolders({
    items: [
      { id: 'same', name: 'First' },
      { id: 'same', name: 'Second' },
    ],
  });
  assert.deepEqual(result.items.map((folder) => folder.id), ['same', 'same-2']);
  assert.deepEqual(normalizeFolders(null), { version: FOLDERS_VERSION, items: [] });
  assert.deepEqual(normalizeFolders('nope'), { version: FOLDERS_VERSION, items: [] });
});

test('normalization is fresh and idempotent', () => {
  const source = { items: [{ id: 'a', name: 'A', playlistIds: ['PL1'] }] };
  const once = normalizeFolders(source);
  assert.deepEqual(normalizeFolders(once), once);
  once.items[0].playlistIds.push('PL2');
  assert.deepEqual(source.items[0].playlistIds, ['PL1']);
});

test('resolving folders keeps unavailable ids and reports them', () => {
  const state = normalizeFolders({
    items: [
      { id: 'a', name: 'A', playlistIds: ['PL1', 'PL2'] },
      { id: 'b', name: 'B', playlistIds: ['PL3'] },
    ],
  });
  const resolved = resolveFolders(state, [
    { id: 'PL1', title: 'First' },
    { id: 'PL3', title: 'Third' },
  ]);
  assert.deepEqual(resolved[0].playlists, [
    { id: 'PL1', title: 'First', available: true },
    { id: 'PL2', title: '', available: false },
  ]);
  assert.equal(folderOf(state, 'PL3')?.id, 'b');
  assert.equal(folderOf(state, 'PL9'), null);
});

test('assigning a playlist moves it between folders and can remove it', () => {
  const state = normalizeFolders({
    items: [
      { id: 'a', name: 'A', playlistIds: ['PL1'] },
      { id: 'b', name: 'B', playlistIds: [] },
    ],
  });
  const moved = assignPlaylist(state, 'b', 'PL1', true);
  assert.deepEqual(moved.items[0].playlistIds, []);
  assert.deepEqual(moved.items[1].playlistIds, ['PL1']);

  const removed = assignPlaylist(moved, 'b', 'PL1', false);
  assert.deepEqual(removed.items[1].playlistIds, []);
});

test('playlists are collected from guide links with titles and de-duplicated', async () => {
  const { collectPlaylists, buildFoldersCss, GROUPED_ATTR } = await import(
    '../src/features/playlists/folders.js'
  );
  const link = (href, text, title) => ({
    getAttribute: (name) => (name === 'href' ? href : name === 'title' ? title : null),
    querySelector: () => null,
    textContent: text,
  });
  const root = {
    querySelectorAll: () => [
      link('/playlist?list=PL1', 'Study mix'),
      link('/playlist?list=PL1', 'Duplicate'),
      link('/watch?v=x&list=PL2', '', 'Watch later'),
      link('/feed/playlists', 'All playlists'),
    ],
  };
  assert.deepEqual(collectPlaylists(root), [
    { id: 'PL1', title: 'Study mix' },
    { id: 'PL2', title: 'Watch later' },
  ]);
  assert.equal(buildFoldersCss(), `[${GROUPED_ATTR}="1"]{display:none!important}`);
});
