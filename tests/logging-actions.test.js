import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { installFakeDom, makeElement } from './stubs/fake-dom.mjs';

installFakeDom();
register('./stubs/gm-loader.mjs', import.meta.url);

document.body = makeElement('body');
document.documentElement = makeElement('html');
document.getElementById = function find(id, node = document.body) {
  if (node.id === id) return node;
  for (const child of node.children || []) {
    const hit = find(id, child);
    if (hit) return hit;
  }
  return null;
};

const { registerFeature } = await import('../src/core/features.js');
const { field } = await import('../src/core/schema.js');
registerFeature({
  id: 'general', order: 0, tabs: [],
  fields: {
    toastsEnabled: field.bool(true),
    toastDuration: field.int(0, { min: 0, max: 60 }),
    toastPosition: field.enum(['bottom-center'], 'bottom-center'),
  },
});

const {
  configure, clear, getEntries, record,
} = await import('../src/core/logger.js');
const { loggingTab } = await import('../src/features/logging/tab.js');
const { renderTab } = await import('../src/features/settings/renderer.js');

const draft = { logging: { level: 'debug', console: true, limit: 1000 } };
const render = () => renderTab(loggingTab, { draft, featureId: 'logging', onChange() {} });
const walk = (node, out = []) => {
  for (const child of node.children || []) {
    if (child.nodeType === 1) {
      out.push(child);
      walk(child, out);
    }
  }
  return out;
};
const action = (root, name) =>
  walk(root).find((node) => node.getAttribute('data-yp-action') === name);
const textOf = (node) => [node.textContent || '', ...(node.children || []).map(textOf)].join('');
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('copy filters and copy all use different entry sets', async () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
  record({ level: 'error', area: 'player', message: 'boom' });
  record({ level: 'warn', area: 'translate', message: 'slow' });
  let copied = '';
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { clipboard: { writeText: async (text) => { copied = text; } } },
  });
  const view = render();
  const errorChip = walk(view.root).find((node) => node.getAttribute('data-yp-level') === 'error');
  errorChip.dispatchEvent({ type: 'click' });
  action(view.root, 'copy').dispatchEvent({ type: 'click' });
  await settle();
  assert.match(copied, /slow/);
  assert.equal(copied.includes('boom'), false);
  copied = '';
  action(view.root, 'copyAll').dispatchEvent({ type: 'click' });
  await settle();
  assert.match(copied, /boom/);
  assert.match(copied, /slow/);
});

test('clear empties the store and the list', () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
  record({ level: 'warn', area: 'core', message: 'x' });
  const view = render();
  action(view.root, 'clear').dispatchEvent({ type: 'click' });
  assert.equal(getEntries().length, 0);
  assert.equal(textOf(walk(view.root).find((node) => node.classList.contains('yp-logs__empty'))).trim().length > 0, true);
});

test('download starts a text blob and a JSON blob', () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
  record({ level: 'warn', area: 'core', message: 'x' });
  const created = [];
  const original = URL.createObjectURL;
  URL.createObjectURL = (blob) => { created.push(blob); return 'blob:test'; };
  try {
    const view = render();
    action(view.root, 'download').dispatchEvent({ type: 'click' });
    action(view.root, 'downloadJson').dispatchEvent({ type: 'click' });
    assert.equal(created.length, 2);
    assert.match(created[0].type, /text\/plain/);
    assert.match(created[1].type, /application\/json/);
  } finally {
    URL.createObjectURL = original;
  }
});
