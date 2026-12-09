import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFields } from '../src/core/schema.js';
import {
  canRunStatusCheck,
  buildStatusCss,
  matchesStatusFilter,
  staleTargets,
  statusEnabled,
} from '../src/features/channels/activity.js';
import {
  isUnsubscribeLabel,
  findUnsubscribeSnackbar,
  isFreshSnackbar,
} from '../src/features/channels/native-unsubscribe.js';
import { activePageRoot } from '../src/features/channels/scope.js';
import { sameMount } from '../src/features/channels/mount.js';
import { channelsFields } from '../src/features/channels/settings.js';

test('the activity pass needs both the feature and the opt-in', () => {
  assert.equal(statusEnabled({ enabled: true, showStatus: true }), true);
  assert.equal(statusEnabled({ enabled: true, showStatus: false }), false);
  assert.equal(statusEnabled({ enabled: false, showStatus: true }), false);
  assert.equal(statusEnabled(null), false);
});

test('the status filter hides the other statuses and keeps unknown under all', () => {
  assert.equal(matchesStatusFilter('unknown', 'all'), true);
  const staleCss = buildStatusCss('stale');
  assert.match(staleCss, /data-yp-channel-status="active"\]\{display:none!important\}/u);
  assert.match(staleCss, /data-yp-channel-status="unknown"\]\{display:none!important\}/u);
  assert.doesNotMatch(staleCss, /data-yp-channel-status="stale"\]\{display:none/u);
  assert.equal(buildStatusCss('all'), '');
});

test('only stale entries carrying an id are unsubscribe targets', () => {
  assert.deepEqual(
    staleTargets([
      { status: 'stale', id: 'UC1' },
      { status: 'stale', id: '' },
      { status: 'unknown', id: 'UC2' },
      { status: 'active', id: 'UC3' },
    ]).map((entry) => entry.id),
    ['UC1'],
  );
  assert.deepEqual(staleTargets(undefined), []);
});

test('a check never starts while an action already owns the page', () => {
  const base = { running: false, unsubscribing: false, active: true, onPage: true };
  assert.equal(canRunStatusCheck(base), true);
  assert.equal(canRunStatusCheck({ ...base, running: true }), false);
  assert.equal(canRunStatusCheck({ ...base, unsubscribing: true }), false);
  assert.equal(canRunStatusCheck({ ...base, active: false }), false);
  assert.equal(canRunStatusCheck({ ...base, onPage: false }), false);
});

test('a mounted toolbar stays mounted while its target shares the parent', () => {
  const parent = {};
  const target = { parentElement: parent };
  assert.equal(sameMount({ isConnected: true, parentElement: parent }, target), true);
  assert.equal(sameMount({ isConnected: false, parentElement: parent }, target), false);
  assert.equal(sameMount({ isConnected: true, parentElement: {} }, target), false);
  assert.equal(sameMount(null, target), false);
});

test('the active page manager wins over stale YouTube pages', () => {
  const manager = { id: 'page-manager' };
  assert.equal(activePageRoot({ querySelector: () => manager }), manager);
  const fallback = { id: 'document', querySelector: () => null };
  assert.equal(activePageRoot(fallback), fallback);
});

test('an undo snackbar counts as unsubscribe feedback when no dialog opens', () => {
  const snackbar = { tagName: 'YT-NOTIFICATION-ACTION-RENDERER' };
  assert.equal(findUnsubscribeSnackbar({ querySelector: () => snackbar }), snackbar);
  assert.equal(findUnsubscribeSnackbar({ querySelector: () => null }), null);
  assert.equal(isFreshSnackbar(null, snackbar), true);
  assert.equal(isFreshSnackbar({ textContent: 'old' }, { textContent: 'new' }), true);
  assert.equal(isFreshSnackbar(snackbar, snackbar), false);
  assert.equal(isFreshSnackbar(null, null), false);
});

test('the native unsubscribe label is recognized across locales', () => {
  for (const label of [
    'Unsubscribe',
    'Отписаться',
    '取消订阅',
    'Cancelar suscripción',
    'Cancelar inscrição',
    'Abbestellen',
    'Se désabonner',
    '登録解除',
  ]) {
    assert.equal(isUnsubscribeLabel(label), true, label);
  }
  for (const label of ['Subscribed', 'Вы подписаны', 'Share', 'Подписаться', '', null]) {
    assert.equal(isUnsubscribeLabel(label), false, String(label));
  }
});

test('activity settings normalize to safe defaults and bounds', () => {
  const fields = channelsFields();
  const defaults = normalizeFields(fields, undefined);
  assert.equal(defaults.showStatus, false);
  assert.equal(defaults.staleDays, 180);
  assert.equal(defaults.statusFilter, 'all');
  assert.equal(defaults.exportFormat, 'csv');

  const clamped = normalizeFields(fields, { staleDays: 1, statusFilter: 'nope' });
  assert.equal(clamped.staleDays, 30);
  assert.equal(clamped.statusFilter, 'all');
  assert.equal(normalizeFields(fields, { staleDays: 9999 }).staleDays, 730);
  assert.equal(normalizeFields(fields, { statusFilter: 'stale' }).statusFilter, 'stale');

  assert.equal(defaults.notify, false);
  assert.equal(defaults.notifyScope, 'groups');
  assert.equal(defaults.notifyInterval, 30);
  assert.equal(defaults.notifyMax, 5);
  assert.equal(defaults.notifyQuietFrom, '');
  assert.equal(normalizeFields(fields, { notifyInterval: 1 }).notifyInterval, 15);
  assert.equal(normalizeFields(fields, { notifyMax: 50 }).notifyMax, 10);
  assert.equal(normalizeFields(fields, { notifyScope: 'all' }).notifyScope, 'all');
});
