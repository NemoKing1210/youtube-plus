import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const gm = await import('./stubs/gm-client.mjs');
const { registerFeature } = await import('../src/core/features.js');
const { field } = await import('../src/core/schema.js');
const settings = await import('../src/core/settings.js');
const { SETTINGS_KEY } = await import('../src/core/constants.js');

registerFeature({
  id: 'previewProbe',
  order: 1000,
  tabs: [],
  fields: {
    count: field.int(0, { min: 0, max: 10 }),
    label: field.string('', { maxLength: 20 }),
  },
});
registerFeature({
  id: 'previewOther',
  order: 1001,
  tabs: [],
  fields: { flag: field.bool(false) },
});

test('a preview applies live but never reaches storage', () => {
  gm.__reset();
  settings.loadSettings();
  settings.saveSettings({ previewProbe: { count: 1, label: 'saved' } });
  const before = settings.snapshotSettings();

  settings.previewSettings({ previewProbe: { count: 2, label: 'draft' } });
  assert.equal(settings.getFeatureSettings('previewProbe').count, 2);
  assert.equal(gm.__get(SETTINGS_KEY).previewProbe.count, 1);
  assert.equal(settings.snapshotSettings().previewProbe.count, 2, 'snapshot copies the live view');

  before.previewProbe.count = 9;
  assert.equal(settings.getFeatureSettings('previewProbe').count, 2, 'snapshots are detached');
});

test('export and import use the persisted view, not a preview', () => {
  gm.__reset();
  settings.loadSettings();
  settings.saveSettings({ previewProbe: { count: 1, label: 'saved' } });
  settings.previewSettings({ previewProbe: { count: 4, label: 'draft' } });
  assert.equal(JSON.parse(settings.exportSettings()).previewProbe.count, 1);

  settings.importSettings(JSON.stringify({ previewProbe: { count: 3, label: 'imported' } }));
  assert.equal(settings.getFeatureSettings('previewProbe').count, 3);
  assert.equal(gm.__get(SETTINGS_KEY).previewProbe.count, 3);
});

test('an in-page action persists its section and keeps other previews on screen', () => {
  gm.__reset();
  settings.loadSettings();
  settings.saveSettings({ previewProbe: { count: 1, label: 'saved' } });
  settings.previewSettings({
    previewProbe: { count: 2, label: 'draft' },
    previewOther: { flag: true },
  });

  settings.updateFeatureSettings('previewProbe', { label: 'pinned' });
  assert.deepEqual(settings.getFeatureSettings('previewProbe'), { count: 1, label: 'pinned' });
  assert.equal(settings.getFeatureSettings('previewOther').flag, true, 'other preview survives');
  assert.equal(gm.__get(SETTINGS_KEY).previewProbe.label, 'pinned');
  assert.equal(gm.__get(SETTINGS_KEY).previewOther.flag, false, 'other sections stay persisted');
});
