import test from 'node:test';
import assert from 'node:assert/strict';
import { findWatched, findMostRelevant } from '../src/features/interface/finders.js';
import { CARD_ROOTS } from '../src/features/cards/selectors.js';

test('findWatched covers every card root the card stylesheet knows', () => {
  // Playlist rows and the new lockup markup are cards too; a rule that hides
  // watched videos must not skip them just because the lists drifted apart.
  let selector = '';
  findWatched({
    querySelectorAll: (value) => {
      selector = value;
      return [];
    },
  });
  for (const root of CARD_ROOTS) assert.ok(selector.includes(root), root);
});

test('findWatched returns only items with a resume overlay', () => {
  const watched = { querySelector: () => ({}) };
  const normal = { querySelector: () => null };
  const scope = { querySelectorAll: () => [watched, normal] };
  assert.deepEqual(findWatched(scope), [watched]);
});

test('findWatched tolerates an empty page', () => {
  assert.deepEqual(findWatched({ querySelectorAll: () => [] }), []);
});

test('findWatched recognizes the current thumbnail progress overlay', () => {
  const watched = {
    querySelector: (selector) => selector.includes('yt-thumbnail-overlay-progress-bar-view-model')
      ? {} : null,
  };
  const scope = { querySelectorAll: () => [watched] };
  assert.deepEqual(findWatched(scope), [watched]);
});

test('findWatched includes cards marked by the local history', () => {
  // A finished video has no resume overlay; the tracked mark is all it has.
  const tracked = {
    hasAttribute: (name) => name === 'data-yp-watched',
    querySelector: () => null,
  };
  const normal = { hasAttribute: () => false, querySelector: () => null };
  const scope = { querySelectorAll: () => [tracked, normal] };
  assert.deepEqual(findWatched(scope), [tracked]);
});

test('findMostRelevant marks the section containing the shelf', () => {
  const section = { id: 'section' };
  const shelf = {
    querySelector: () => ({ textContent: 'Most relevant' }),
    closest: (selector) => (selector === 'ytd-rich-section-renderer' ? section : null),
  };
  const other = {
    querySelector: () => ({ textContent: 'Shorts' }),
    closest: (selector) => (selector === 'ytd-rich-section-renderer' ? { id: 'other' } : null),
  };
  const scope = { querySelectorAll: () => [shelf, other] };
  assert.deepEqual(findMostRelevant(scope), [section]);
});

test('finders skip elements inside a hidden page', () => {
  // YouTube keeps the previous page's renderers in #page-manager, hidden.
  const hiddenItem = {
    closest: (selector) => (selector === '[hidden]' ? { hidden: true } : null),
    querySelector: () => ({}),
  };
  const visibleItem = { closest: () => null, querySelector: () => ({}) };
  assert.deepEqual(
    findWatched({ querySelectorAll: () => [hiddenItem, visibleItem] }),
    [visibleItem],
  );

  const shelf = (isHidden) => ({
    closest: (selector) => {
      if (selector === '[hidden]') return isHidden ? { hidden: true } : null;
      return { id: 'section' };
    },
    querySelector: () => ({ textContent: 'Most relevant' }),
  });
  assert.deepEqual(
    findMostRelevant({ querySelectorAll: () => [shelf(true), shelf(false)] }),
    [{ id: 'section' }],
  );
});
