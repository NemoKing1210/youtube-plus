import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import { installFakeDom } from './stubs/fake-dom.mjs';

installFakeDom();
register('./stubs/gm-loader.mjs', import.meta.url);

const { registerFeature } = await import('../src/core/features.js');
const { field } = await import('../src/core/schema.js');

// A minimal registry, so the backup has real sections and defaults to compare
// against without pulling in the settings UI.
registerFeature({
  id: 'general',
  order: 0,
  fields: { dim: field.bool(false), size: field.int(12, { min: 1, max: 20 }) },
  tabs: [],
});
registerFeature({
  id: 'player',
  order: 10,
  fields: { speed: field.enum(['1', '2'], '1') },
  tabs: [],
});

const { backupTab } = await import('../src/features/settings/tabs/backup.js');
const { exportSettings, getSettings } = await import('../src/core/settings.js');
const { t } = await import('../src/i18n/index.js');

const walk = (node, out = []) => {
  for (const child of node.children || []) {
    if (child.nodeType === 1) {
      out.push(child);
      walk(child, out);
    }
  }
  return out;
};
const hasClass = (node, name) => node.classList.contains(name);
const textOf = (node) => [node.textContent || '', ...(node.children || []).map(textOf)].join('');

function renderTab(draft = getSettings()) {
  const reloads = [];
  const root = backupTab.render({
    draft,
    isDialogOpen: () => true,
    reloadDraft: () => reloads.push(true),
  });
  return { root, all: walk(root), reloads };
}

test('the summary counts sections, defaults and bytes of the saved JSON', () => {
  const { all } = renderTab();
  const stats = all.filter((node) => hasClass(node, 'yp-backup__stat'));
  assert.equal(stats.length, 3);
  assert.match(textOf(stats[0]), /2/);
  assert.match(textOf(stats[1]), /0/);
  assert.match(textOf(stats[2]), /B|KB/);
  assert.equal(all.filter((node) => hasClass(node, 'yp-backup__draft')).length, 0);
});

test('an unsaved draft is called out next to the saved summary', () => {
  // The panel previews edits on a clone, so mutate a copy rather than the
  // stored object itself.
  const draft = JSON.parse(JSON.stringify(getSettings()));
  draft.general.size = 18;
  const { all } = renderTab(draft);
  const notice = all.find((node) => hasClass(node, 'yp-backup__draft'));
  assert.ok(notice, 'draft notice');
  assert.ok(textOf(notice).trim());
});

test('the export box holds the saved JSON and stays read-only', () => {
  const { all } = renderTab();
  const exported = all.find((node) => hasClass(node, 'yp-textarea--nowrap'));
  assert.ok(exported.readOnly);
  assert.equal(exported.wrap, 'off');
  assert.deepEqual(JSON.parse(exported.value), JSON.parse(exportSettings()));
});

test('import validation gates the Apply button before anything is written', () => {
  const { all } = renderTab();
  const incoming = all.find(
    (node) => hasClass(node, 'yp-textarea') && !hasClass(node, 'yp-textarea--nowrap'),
  );
  const status = all.find((node) => hasClass(node, 'yp-backup__status'));
  const apply = all.find(
    (node) => node.localName === 'button' && textOf(node) === t('backup.importButton'),
  );
  assert.ok(incoming && status && apply);
  assert.equal(apply.disabled, true);
  assert.equal(status.hidden, true);

  incoming.value = '{ not json';
  incoming.dispatchEvent({ type: 'input' });
  assert.equal(status.hidden, false);
  assert.ok(hasClass(status, 'is-json'));
  assert.equal(apply.disabled, true);

  incoming.value = JSON.stringify({ general: { dim: true }, player: { speed: '2' } });
  incoming.dispatchEvent({ type: 'input' });
  assert.ok(hasClass(status, 'is-valid'));
  assert.match(textOf(status), /2/);
  assert.equal(apply.disabled, false);
});

test('the reset button arms first and only then becomes destructive', () => {
  const { all } = renderTab();
  const button = all.find(
    (node) => node.localName === 'button' && hasClass(node, 'yp-btn-ui--danger'),
  );
  assert.ok(button, 'reset button');
  assert.equal(textOf(button), t('backup.resetButton'));
  button.dispatchEvent({ type: 'click' });
  assert.ok(button.classList.contains('is-armed'));
  assert.equal(textOf(button), t('backup.resetConfirm'));
});
