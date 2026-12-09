import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { installFakeDom } from './stubs/fake-dom.mjs';

installFakeDom();
globalThis.window = globalThis;
register('./stubs/gm-loader.mjs', import.meta.url);

const { renderTab } = await import('../src/features/settings/renderer.js');
const { emit } = await import('../src/core/bus.js');

const preview = () => ({
  id: 'probe',
  titleKey: 'probe.title',
  sections: [{
    titleKey: 'probe.section',
    controls: [{ type: 'custom', render: (ctx) => ctx.createProbe(ctx) }],
  }],
});

test('watchTheme re-renders the tab when the theme flips and survives draft edits', () => {
  let themeRuns = 0;
  let draftRuns = 0;
  const tab = preview();
  tab.sections[0].controls[0].render = (ctx) => {
    ctx.watchTheme(() => { themeRuns += 1; });
    ctx.watchDraft(() => { draftRuns += 1; });
    return null;
  };
  const view = renderTab(tab, { draft: { probe: {} }, featureId: 'probe' });
  assert.equal(themeRuns, 0);
  // watchDraft paints once on subscription and once in the initial refresh.
  const painted = draftRuns;
  assert.ok(painted >= 1);
  emit('theme', 'light');
  assert.equal(themeRuns, 1);
  view.refresh();
  assert.equal(draftRuns, painted + 1);
  emit('theme', 'dark');
  assert.equal(themeRuns, 2);
  view.dispose();
});

test('dispose detaches the theme subscription so a discarded pane stops repainting', () => {
  let runs = 0;
  const tab = preview();
  tab.sections[0].controls[0].render = (ctx) => {
    ctx.watchTheme(() => { runs += 1; });
    return null;
  };
  const view = renderTab(tab, { draft: { probe: {} }, featureId: 'probe' });
  emit('theme', 'light');
  assert.equal(runs, 1);
  view.dispose();
  emit('theme', 'dark');
  emit('theme', 'light');
  assert.equal(runs, 1, 'no theme repaint after dispose');
  view.refresh();
  assert.equal(runs, 1);
});

test('an unsubscribing theme watcher stops receiving flips', () => {
  let runs = 0;
  const tab = preview();
  tab.sections[0].controls[0].render = (ctx) => {
    const off = ctx.watchTheme(() => { runs += 1; });
    ctx.watchTheme(() => {});
    off();
    return null;
  };
  const view = renderTab(tab, { draft: { probe: {} }, featureId: 'probe' });
  emit('theme', 'dark');
  assert.equal(runs, 0);
  view.dispose();
});

test('the comment kit preview follows YouTube theme flips through watchTheme', async () => {
  const { createCommentsPreview } = await import('../src/features/commentKit/settings-preview.js');
  const tab = preview();
  tab.sections[0].controls[0].render = (ctx) => createCommentsPreview(ctx).node;
  const draft = { probe: { commentKit: {} } };
  const view = renderTab(tab, { draft, featureId: 'commentKit' });
  const board = view.root.querySelectorAll('.yp-ck-demo')[0];
  assert.ok(board, 'preview board renders');
  // The sample draft has no explicit theme, so the board resolves the page
  // theme; flipping it must repaint without a draft edit.
  document.documentElement = {
    getAttribute: () => 'light',
  };
  emit('theme', 'light');
  assert.equal(board.dataset.theme, 'light');
  document.documentElement.getAttribute = () => 'dark';
  emit('theme', 'dark');
  assert.equal(board.dataset.theme, 'dark');
  view.dispose();
});

test('a custom control can edit another feature section through featureId', () => {
  const tab = preview();
  let scoped = null;
  tab.sections[0].controls[0] = {
    type: 'custom',
    featureId: 'other',
    render: (ctx) => {
      scoped = ctx;
      return null;
    },
  };
  const draft = { probe: {} };
  renderTab(tab, { draft, featureId: 'probe' });
  assert.deepEqual(scoped.section, {});
  scoped.setPath('value', 2);
  assert.equal(draft.other.value, 2);
  assert.equal(scoped.section.value, 2);
});
