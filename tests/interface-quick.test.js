import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFields } from '../src/core/schema.js';
import { interfaceFields, interfaceTab } from '../src/features/interface/settings.js';
import {
  QUICK_RULES,
  blockHidden,
  isWatchPath,
  nextWatch,
  shouldMountQuickToggles,
} from '../src/features/interface/quick.js';

test('the quick toggles cover comments and the suggestions column', () => {
  assert.deepEqual(QUICK_RULES, ['comments', 'related']);
});

test('mounting requires a watch page, both switches and an anchor', () => {
  const base = { pathname: '/watch', enabled: true, quickEnabled: true, anchor: {} };
  assert.equal(shouldMountQuickToggles(base), true);
  assert.equal(shouldMountQuickToggles({ ...base, anchor: null }), false);
  assert.equal(shouldMountQuickToggles({ ...base, enabled: false }), false);
  assert.equal(shouldMountQuickToggles({ ...base, quickEnabled: false }), false);
  for (const pathname of ['/', '/feed/subscriptions', '/feed/channels', '/shorts/abc', '/results', '/@name']) {
    assert.equal(shouldMountQuickToggles({ ...base, pathname }), false, pathname);
  }
});

test('watch paths tolerate a trailing slash only', () => {
  assert.equal(isWatchPath('/watch'), true);
  assert.equal(isWatchPath('/watch/'), true);
  assert.equal(isWatchPath('/watch/abc'), false);
  assert.equal(isWatchPath(undefined), false);
});

test('the rules are the only state: a missing value means shown', () => {
  assert.equal(blockHidden({ watch: { comments: true } }, 'comments'), true);
  assert.equal(blockHidden({ watch: { comments: false } }, 'comments'), false);
  assert.equal(blockHidden({}, 'comments'), false);
  assert.equal(blockHidden(null, 'related'), false);
});

test('flipping one rule keeps the rest of the watch group', () => {
  const cfg = { watch: { comments: false, related: true, chat: true } };
  const next = nextWatch(cfg, 'comments');
  assert.deepEqual(next, { comments: true, related: true, chat: true });
  assert.deepEqual(cfg.watch, { comments: false, related: true, chat: true });
  assert.deepEqual(nextWatch({}, 'related'), { related: true });
});

test('the quick record is off by default and only accepts known positions', () => {
  const normalized = normalizeFields(interfaceFields(), {});
  assert.deepEqual(normalized.quick, { enabled: false, position: 'actions' });

  const invalid = normalizeFields(interfaceFields(), {
    quick: { enabled: true, position: 'sidebar', stale: true },
  });
  assert.deepEqual(invalid.quick, { enabled: true, position: 'actions' });
});

test('the watch page exposes the quick switches and their position', () => {
  const tab = interfaceTab();
  const section = tab.sections.find((entry) => entry.titleKey === 'interface.group.watch');
  assert.ok(section);
  const paths = section.controls.map((control) => control.path).filter(Boolean);
  assert.ok(paths.includes('quick.enabled'));
  assert.ok(paths.includes('quick.position'));
});

test('the watch page exposes the column inversion, off by default', () => {
  const normalized = normalizeFields(interfaceFields(), {});
  assert.equal(normalized.watch.invertColumns, false);

  const inverted = normalizeFields(interfaceFields(), { watch: { invertColumns: true } });
  assert.equal(inverted.watch.invertColumns, true);

  const tab = interfaceTab();
  const section = tab.sections.find((entry) => entry.titleKey === 'interface.group.watch');
  assert.ok(section.controls.some((control) => control.path === 'watch.invertColumns'));
});
