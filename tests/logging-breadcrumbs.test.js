import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { installFakeDom } from './stubs/fake-dom.mjs';

installFakeDom();
register('./stubs/gm-loader.mjs', import.meta.url);

const { configure, clear, getConfig, getEntries } = await import('../src/core/logger.js');
const { emit } = await import('../src/core/bus.js');
const { runFeatureHook } = await import('../src/core/features.js');
const { getContext } = await import('../src/features/logging/context.js');
const {
  buttonBreadcrumb, installBreadcrumbs, settingsChanges,
} = await import('../src/features/logging/breadcrumbs.js');
await import('../src/features/logging/index.js');

const reset = () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
};

test('settingsChanges reports paths, redacts keys and never dumps lists', () => {
  const prev = {
    general: { language: 'en' },
    translate: { apiUrl: 'https://x.test/api?key=secret', providerConfig: { deepl: { apiKey: 'k' } } },
    commentFilter: { allowAuthors: ['alice'] },
  };
  const next = {
    general: { language: 'ru' },
    translate: { apiUrl: 'https://y.test/api?key=secret', providerConfig: { deepl: { apiKey: 'k2' } } },
    commentFilter: { allowAuthors: ['alice', 'bob'] },
  };
  const changes = settingsChanges(prev, next);
  const general = changes.find(({ section }) => section === 'general');
  assert.deepEqual(general.fields.language, { from: 'en', to: 'ru' });
  const translate = changes.find(({ section }) => section === 'translate');
  assert.equal(translate.fields['providerConfig.deepl.apiKey'].to, '[redacted]');
  assert.equal(translate.fields.apiUrl.to.includes('key=secret'), false);
  const filter = changes.find(({ section }) => section === 'commentFilter');
  assert.deepEqual(filter.fields.allowAuthors, { items: 2 });
});

test('buttonBreadcrumb reads the label and action inside the settings root', () => {
  const button = {
    getAttribute: (name) => (name === 'aria-label' ? 'Copy logs' : null),
    textContent: 'Copy logs',
    dataset: { ypAction: 'copy' },
    closest: (selector) => (selector === 'button' ? button : null),
  };
  const root = { contains: (node) => node === button };
  assert.deepEqual(buttonBreadcrumb(button, root), { label: 'Copy logs', action: 'copy' });
  assert.equal(buttonBreadcrumb(button, { contains: () => false }), null);
});

test('bus events become breadcrumbs, scans are throttled', () => {
  reset();
  installBreadcrumbs();
  emit('navigate', 'https://www.youtube.com/watch?v=abc&si=track');
  emit('theme', 'dark');
  emit('panel:state', true);
  emit('scan', {});
  emit('scan', {});
  const entries = getEntries();
  assert.equal(entries.some((entry) => entry.area === 'navigation'), true);
  assert.equal(entries.some((entry) => entry.area === 'theme'), true);
  assert.equal(entries.some((entry) => entry.area === 'ui' && entry.message === 'settings opened'), true);
  assert.equal(entries.filter((entry) => entry.area === 'scan').length, 1);
  assert.equal(JSON.stringify(entries).includes('si=track'), false);
});

test('applying the logging section configures the logger and logs boot once', () => {
  reset();
  runFeatureHook('logging', 'apply', { level: 'info', console: false, limit: 50 }, null);
  assert.deepEqual(getConfig(), { level: 'info', console: false, limit: 100 });
  runFeatureHook('logging', 'apply', { level: 'info', console: false, limit: 50 }, null);
  assert.equal(getEntries().filter((entry) => entry.area === 'boot').length, 1);
});

test('context survives a missing location and manager', () => {
  const context = getContext();
  assert.equal(typeof context.version, 'string');
  assert.equal(typeof context.manager, 'string');
  assert.equal(typeof context.url, 'string');
});
