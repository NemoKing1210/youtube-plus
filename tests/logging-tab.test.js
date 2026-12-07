import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { installFakeDom } from './stubs/fake-dom.mjs';

installFakeDom();
register('./stubs/gm-loader.mjs', import.meta.url);

const { el } = await import('../src/utils/dom.js');
const { configure, clear, record } = await import('../src/core/logger.js');
const { renderTab } = await import('../src/features/settings/renderer.js');
const { loggingTab } = await import('../src/features/logging/tab.js');
const { getContext } = await import('../src/features/logging/context.js');

const draft = () => ({ logging: { level: 'warn', console: true, limit: 1000 } });
const render = () => {
  const ctx = { draft: draft(), featureId: 'logging', onChange: () => {} };
  return { view: renderTab(loggingTab, ctx), ctx };
};
const walk = (node, out = []) => {
  for (const child of node.children || []) {
    if (child.nodeType === 1) {
      out.push(child);
      walk(child, out);
    }
  }
  return out;
};
const byClass = (node, name) => walk(node).filter((child) => child.classList.contains(name));
const textOf = (node) => [node.textContent || '', ...(node.children || []).map(textOf)].join('');

test('renderTab passes custom view hooks through', () => {
  clear();
  const root = el('div');
  const tab = {
    id: 'probe',
    titleKey: 'logging.title',
    render: () => ({ root, onShow() {}, dispose() {} }),
  };
  const view = renderTab(tab, { draft: {}, featureId: 'probe' });
  assert.equal(view.root, root);
  assert.equal(typeof view.onShow, 'function');
  assert.equal(typeof view.dispose, 'function');
});

test('the tab renders hero stats, capture controls and context', () => {
  clear();
  configure({ level: 'warn', console: true, limit: 1000 });
  const { view } = render();
  const all = walk(view.root);
  assert.equal(byClass(view.root, 'yp-logs__stat').length, 3);
  const select = all.find((node) => node.classList.contains('yp-select__input'));
  assert.equal(select.value, 'warn');
  const switchInput = all.find((node) => node.classList.contains('yp-switch__input'));
  assert.equal(switchInput.checked, true);
  assert.equal(byClass(view.root, 'yp-logs__context-row').length >= 4, true);
  assert.ok(textOf(byClass(view.root, 'yp-logs__privacy')[0]).length > 20);
});

test('raising and lowering the level updates the draft and the off state', () => {
  clear();
  const { view, ctx } = render();
  const all = walk(view.root);
  const select = all.find((node) => node.classList.contains('yp-select__input'));
  select.value = 'off';
  select.dispatchEvent({ type: 'change' });
  assert.equal(ctx.draft.logging.level, 'off');
  assert.equal(byClass(view.root, 'yp-logs__off')[0].hidden, false);
  select.value = 'debug';
  select.dispatchEvent({ type: 'change' });
  assert.equal(ctx.draft.logging.level, 'debug');
  assert.equal(byClass(view.root, 'yp-logs__off')[0].hidden, true);
});

test('the empty state explains that nothing is recorded yet', () => {
  clear();
  const { view } = render();
  assert.ok(textOf(byClass(view.root, 'yp-logs__empty')[0]).trim());
});

test('context survives a missing location and manager', () => {
  const context = getContext();
  assert.equal(typeof context.version, 'string');
  assert.equal(typeof context.manager, 'string');
});

test('the hero context follows SPA navigation while the tab stays open', async () => {
  clear();
  globalThis.location = { href: 'https://www.youtube.com/watch?v=first' };
  try {
    const { view } = render();
    const pageRow = () => byClass(view.root, 'yp-logs__context-row')
      .find((row) => textOf(row).includes('Page'));
    assert.match(textOf(pageRow()), /v=first/);
    globalThis.location.href = 'https://www.youtube.com/watch?v=second';
    record({ level: 'warn', area: 'core', message: 'moved' });
    await new Promise((resolve) => queueMicrotask(resolve));
    assert.match(textOf(pageRow()), /v=second/);
  } finally {
    delete globalThis.location;
  }
});

test('the list renders entries, level counts and filters', () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
  record({ level: 'error', area: 'player', message: 'boom', code: 'YP-1201' });
  record({ level: 'warn', area: 'translate', message: 'slow' });
  record({ level: 'info', area: 'navigation', message: 'navigated' });
  record({ level: 'debug', area: 'scan', message: 'dom changed' });
  const { view } = render();
  assert.equal(byClass(view.root, 'yp-logs__entry').length, 4);
  const errorChip = walk(view.root).find((node) => node.getAttribute('data-yp-level') === 'error');
  errorChip.dispatchEvent({ type: 'click' });
  assert.equal(byClass(view.root, 'yp-logs__entry').length, 3);
});

test('the area select and search narrow the list', () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
  record({ level: 'warn', area: 'player', message: 'speed applied' });
  record({ level: 'warn', area: 'translate', message: 'slow request' });
  const { view } = render();
  const area = walk(view.root).find((node) => node.classList.contains('yp-logs__area-select'));
  area.value = 'player';
  area.dispatchEvent({ type: 'change' });
  assert.equal(byClass(view.root, 'yp-logs__entry').length, 1);
  area.value = '';
  area.dispatchEvent({ type: 'change' });
  const search = walk(view.root).find((node) => node.classList.contains('yp-logs__search-input'));
  search.value = 'slow';
  search.dispatchEvent({ type: 'input' });
  assert.equal(byClass(view.root, 'yp-logs__entry').length, 1);
});

test('the row cap keeps the newest 300 and announces the rest', () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
  for (let i = 0; i < 305; i += 1) record({ level: 'warn', area: 'core', message: `m${i}` });
  const { view } = render();
  assert.equal(byClass(view.root, 'yp-logs__entry').length, 300);
  assert.match(textOf(byClass(view.root, 'yp-logs__showing')[0]), /305/);
});

test('new entries append while visible and wait while hidden', async () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
  const { view } = render();
  const list = byClass(view.root, 'yp-logs__list')[0];
  record({ level: 'warn', area: 'core', message: 'first' });
  await new Promise((resolve) => queueMicrotask(resolve));
  assert.equal(list.children.length, 1);

  const pane = el('div');
  pane.hidden = true;
  pane.append(view.root);
  record({ level: 'warn', area: 'core', message: 'hidden' });
  await new Promise((resolve) => queueMicrotask(resolve));
  assert.equal(list.children.length, 1);
  view.onShow();
  assert.equal(list.children.length, 2);
  view.dispose();
  record({ level: 'warn', area: 'core', message: 'disposed' });
  await new Promise((resolve) => queueMicrotask(resolve));
  assert.equal(list.children.length, 2);
});

test('opening an entry renders its details and stack lazily', () => {
  clear();
  const error = new Error('boom');
  record({ level: 'error', area: 'core', message: 'failed', code: 'YP-1201', details: { error } });
  const { view } = render();
  const entry = byClass(view.root, 'yp-logs__entry')[0];
  entry.open = true;
  entry.dispatchEvent({ type: 'toggle' });
  assert.match(textOf(byClass(view.root, 'yp-logs__details')[0]), /failed|boom/);
});
