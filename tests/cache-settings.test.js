import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import en from '../src/i18n/locales/en.js';

register('./stubs/gm-loader.mjs', import.meta.url);

const { cacheTab, cacheEntities } = await import('../src/features/cache/settings.js');
const { watchedStore, MAX_WATCHED } = await import('../src/core/watched.js');

const flatten = (controls) =>
  (controls || []).flatMap((control) =>
    control.type === 'group' ? flatten(control.controls) : [control],
  );

test('the Cache tab has an overview and one section per stored entity', () => {
  const tab = cacheTab();
  assert.equal(tab.id, 'cache');
  assert.equal(tab.titleKey, 'cache.title');
  assert.deepEqual(
    tab.sections.map((section) => section.titleKey),
    ['cache.overview', 'cache.translations', 'cache.watched'],
  );

  // The tab owns no settings; each control edits the feature that does.
  const controls = tab.sections.flatMap((section) => flatten(section.controls));
  const hours = controls.find((control) => control.path === 'cacheHours');
  assert.equal(hours?.featureId, 'translate');
  assert.equal(hours?.type, 'number');
  const track = controls.find((control) => control.path === 'trackWatched');
  assert.equal(track?.featureId, 'cards');
  assert.equal(track?.type, 'switch');
});

test('cacheEntities splits the bar between translations and watched videos', () => {
  watchedStore.clear();
  watchedStore.mark('dQw4w9WgXcQ');

  const state = cacheEntities({ translate: { cacheHours: 24 } });
  assert.deepEqual(state.entities.map((entity) => entity.id), ['translate', 'watched']);

  const [translations, watched] = state.entities;
  assert.equal(translations.nameKey, 'cache.translations');
  assert.equal(watched.nameKey, 'cache.watched');
  assert.equal(watched.count, 1);
  assert.equal(watched.value, en['cache.watchedUsage']
    .replace('{count}', '1')
    .replace('{max}', String(MAX_WATCHED)));
  // One of 5000 is a sliver, never a full bar.
  assert.ok(watched.pct > 0 && watched.pct < 1);
  assert.equal(state.total, translations.count + 1);

  watchedStore.clear();
});

test('a disabled translation cache fills nothing and says so', () => {
  const [translations] = cacheEntities({ translate: { cacheHours: 0 } }).entities;
  assert.equal(translations.pct, 0);
  assert.equal(translations.value, en['translate.cacheOff']);
});

test('the fill is clamped to the track', () => {
  watchedStore.clear();
  for (let i = 0; i < 3; i += 1) watchedStore.mark(`video${i}`);
  const watched = cacheEntities({ translate: { cacheHours: 24 } }).entities[1];
  assert.equal(watched.count, 3);
  assert.ok(watched.pct <= 100);
  watchedStore.clear();
});

/** Just enough DOM for `el()`, the buttons and the meter to render. */
function fakeElement(tag) {
  return {
    tagName: tag,
    className: '',
    textContent: '',
    dataset: {},
    style: {},
    attributes: new Map(),
    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    },
    getAttribute(name) {
      return this.attributes.has(name) ? this.attributes.get(name) : null;
    },
    addEventListener() {},
    append() {},
  };
}

test('every custom cache control renders a node the panel can host', async () => {
  // Same contract as the cards tab: a custom control returns the node itself,
  // because the renderer writes `dataset.ypFind` on the return value.
  globalThis.document = { createElement: (tag) => fakeElement(tag) };
  try {
    const ctx = {
      draft: { translate: { cacheHours: 24 }, cards: { trackWatched: true } },
      refresh() {},
      watchDraft(fn) {
        fn(this.draft);
      },
    };
    const controls = cacheTab().sections.flatMap((section) => flatten(section.controls));
    const custom = controls.filter((control) => control.type === 'custom');
    assert.equal(custom.length, 3, 'overview plus one action row per entity');
    for (const control of custom) {
      const node = control.render(ctx);
      assert.equal(typeof node.dataset, 'object');
      assert.equal(typeof node.addEventListener, 'function');
      assert.equal(typeof node.setAttribute, 'function');
    }
  } finally {
    delete globalThis.document;
  }
});
