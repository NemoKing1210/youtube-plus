import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const { on } = await import('../src/core/bus.js');
const { createWatchedStore } = await import('../src/core/watched.js');
const { paintToggle, setManualWatched, shouldOfferToggle } = await import(
  '../src/features/cards/manual-watched.js'
);

/** A store over a plain map; `reload()` simulates a page reload. */
function memoryStore() {
  let map = {};
  const make = () =>
    createWatchedStore(
      () => map,
      (next) => {
        map = next;
        return true;
      },
    );
  return { store: make(), reload: () => ({ store: make(), map: () => map }) };
}

test('ads, Shorts and live cards never get a toggle', () => {
  assert.equal(shouldOfferToggle({ href: '/watch?v=abc123' }), true);
  assert.equal(shouldOfferToggle({ href: 'https://youtu.be/abc123' }), true);
  assert.equal(shouldOfferToggle({ href: '/watch?v=abc123', ad: true }), false);
  assert.equal(shouldOfferToggle({ href: '/watch?v=abc123', live: true }), false);
  assert.equal(shouldOfferToggle({ href: '/shorts/abc123' }), false);
  assert.equal(shouldOfferToggle({ href: '' }), false);
  assert.equal(shouldOfferToggle({ href: '/' }), false);
  assert.equal(shouldOfferToggle({}), false);
});

test('a manual mark writes, emits and unmarks the same entry', () => {
  const { store, reload } = memoryStore();
  let events = 0;
  const off = on('watched:changed', () => {
    events += 1;
  });

  assert.equal(setManualWatched(store, 'abc123', true), true);
  assert.equal(store.has('abc123'), true);
  assert.equal(events, 1);

  // A manual mark survives a reload: it lives in the persisted map.
  const reopened = reload().store;
  assert.equal(reopened.has('abc123'), true);

  assert.equal(setManualWatched(reopened, 'abc123', false), true);
  assert.equal(reopened.has('abc123'), false);
  assert.equal(events, 2);
  off();

  assert.equal(setManualWatched(store, '', true), false);
});

test('clearing the history removes manual marks too', () => {
  const { store, reload } = memoryStore();
  setManualWatched(store, 'abc123', true);
  assert.equal(store.clear(), true);
  assert.equal(reload().store.has('abc123'), false);
});

test('paintToggle mirrors the state on the button', () => {
  const classes = new Set();
  const attrs = new Map();
  const button = {
    dataset: {},
    classList: {
      toggle: (name, force) => {
        if (force) classes.add(name);
        else classes.delete(name);
      },
    },
    setAttribute: (name, value) => attrs.set(name, String(value)),
    getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
    title: '',
  };

  paintToggle(button, true, 'abc123');
  assert.equal(button.dataset.videoId, 'abc123');
  assert.equal(attrs.get('aria-pressed'), 'true');
  assert.equal(classes.has('is-on'), true);
  assert.ok(button.title.length > 0);

  paintToggle(button, false, 'abc123');
  assert.equal(attrs.get('aria-pressed'), 'false');
  assert.equal(classes.has('is-on'), false);
});
