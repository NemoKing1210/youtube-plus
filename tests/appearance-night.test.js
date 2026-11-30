import test from 'node:test';
import assert from 'node:assert/strict';
import { field, normalizeField } from '../src/core/schema.js';
import en from '../src/i18n/locales/en.js';
import {
  NIGHT_MAX,
  NIGHT_SCHEDULES,
  nightActive,
  nightLayers,
  parseTime,
} from '../src/features/appearance/night.js';
import { appearanceFields, appearanceTab } from '../src/features/appearance/settings.js';

const at = (hours, minutes = 0) => new Date(2026, 10, 30, hours, minutes);

const flatten = (controls) =>
  (controls || []).flatMap((control) =>
    control.type === 'group' ? flatten(control.controls) : [control],
  );

/* Clock ----------------------------------------------------------------- */

test('parseTime reads a 24-hour clock and rejects everything else', () => {
  assert.equal(parseTime('00:00'), 0);
  assert.equal(parseTime('09:05'), 545);
  assert.equal(parseTime('9:05'), 545, 'a missing leading zero is accepted');
  assert.equal(parseTime('23:59'), 1439);
  for (const invalid of ['24:00', '12:60', '12', '12:5', '-1:00', 'noon', '', null, undefined]) {
    assert.equal(parseTime(invalid), null, String(invalid));
  }
});

test('the time field canonicalizes and falls back to its default', () => {
  const spec = field.time('22:00');
  assert.equal(normalizeField(spec, '9:05'), '09:05');
  assert.equal(normalizeField(spec, '07:30'), '07:30');
  assert.equal(normalizeField(spec, 'oops'), '22:00');
  assert.equal(normalizeField(spec, 930), '22:00');
  assert.equal(normalizeField(spec, null), '22:00');
});

/* Schedules ------------------------------------------------------------- */

test('a fixed window turns on and off at its boundaries', () => {
  const window = { schedule: 'fixed', from: '09:00', to: '17:00' };
  assert.equal(nightActive({ ...window, now: at(8, 59) }), false);
  assert.equal(nightActive({ ...window, now: at(9, 0) }), true);
  assert.equal(nightActive({ ...window, now: at(16, 59) }), true);
  assert.equal(nightActive({ ...window, now: at(17, 0) }), false);
});

test('a fixed window that crosses midnight wraps around', () => {
  const night = { schedule: 'fixed', from: '22:00', to: '07:00' };
  assert.equal(nightActive({ ...night, now: at(21, 59) }), false);
  assert.equal(nightActive({ ...night, now: at(22, 0) }), true);
  assert.equal(nightActive({ ...night, now: at(0, 0) }), true);
  assert.equal(nightActive({ ...night, now: at(6, 59) }), true);
  assert.equal(nightActive({ ...night, now: at(7, 0) }), false);
  assert.equal(nightActive({ ...night, now: at(12, 0) }), false);
});

test('invalid and empty windows stay off instead of throwing', () => {
  assert.equal(nightActive({ schedule: 'fixed', from: 'oops', to: '07:00', now: at(23) }), false);
  assert.equal(nightActive({ schedule: 'fixed', from: '22:00', to: '', now: at(23) }), false);
  assert.equal(nightActive({ schedule: 'fixed', from: '22:00', to: '22:00', now: at(22) }), false);
  assert.equal(nightActive({ now: at(23) }), false);
  assert.equal(nightActive({ schedule: 'sometimes', now: at(23) }), false);
  assert.equal(nightActive({ schedule: 'fixed', from: '22:00', to: '07:00', now: new Date('nope') }), false);
});

test('the system schedule follows the page theme', () => {
  assert.equal(nightActive({ schedule: 'system', systemDark: true, now: at(12) }), true);
  assert.equal(nightActive({ schedule: 'system', systemDark: false, now: at(23) }), false);
  assert.equal(nightActive({ schedule: 'system', now: at(23) }), false);
  assert.equal(nightActive({ schedule: 'off', systemDark: true, now: at(23) }), false);
});

/* Layers ---------------------------------------------------------------- */

test('night layers carry a colour and an opacity, and 0 is a no-op', () => {
  assert.equal(NIGHT_MAX, 80);
  assert.deepEqual(nightLayers({}), { dim: null, blueLight: null });
  assert.deepEqual(nightLayers({ dim: 0, blueLight: 0 }), { dim: null, blueLight: null });

  const layers = nightLayers({ dim: 30, blueLight: 40 });
  assert.deepEqual(layers.dim, { color: '#000000', opacity: 0.3 });
  assert.match(layers.blueLight.color, /^#[0-9a-f]{6}$/u);
  assert.equal(layers.blueLight.opacity, 0.2);

  // Values are clamped to the schema's range and rounded.
  assert.equal(nightLayers({ dim: 500 }).dim.opacity, 0.8);
  assert.equal(nightLayers({ blueLight: 500 }).blueLight.opacity, 0.4);
  assert.deepEqual(nightLayers({ dim: -10 }), { dim: null, blueLight: null });
  assert.equal(nightLayers({ dim: 30.6 }).dim.opacity, 0.31);
});

/* Settings -------------------------------------------------------------- */

test('the appearance section owns the night fields with safe defaults', () => {
  const fields = appearanceFields();
  assert.deepEqual(NIGHT_SCHEDULES, ['off', 'system', 'fixed']);
  assert.equal(fields.dim.min, 0);
  assert.equal(fields.dim.max, 80);
  assert.equal(fields.dim.default, 0);
  assert.equal(fields.blueLight.max, 80);
  assert.equal(fields.nightSchedule.default, 'off');
  assert.equal(fields.nightFrom.default, '22:00');
  assert.equal(fields.nightTo.default, '07:00');
});

test('the Appearance tab has a Night section with sliders, a schedule and two times', () => {
  const tab = appearanceTab();
  const section = tab.sections.find((entry) => entry.titleKey === 'appearance.sectionNight');
  assert.ok(section, 'Night section');
  assert.ok(en[section.descKey], section.descKey);
  const controls = flatten(section.controls);
  const byPath = Object.fromEntries(controls.filter((control) => control.path).map((control) => [control.path, control]));

  for (const path of ['dim', 'blueLight']) {
    assert.equal(byPath[path].type, 'range', path);
    assert.equal(byPath[path].min, 0, path);
    assert.equal(byPath[path].max, 80, path);
    assert.equal(byPath[path].suffix, '%', path);
  }
  const schedule = byPath.nightSchedule;
  assert.equal(schedule.type, 'select');
  assert.deepEqual(schedule.options().map((option) => option.value), NIGHT_SCHEDULES);
  assert.equal(byPath.nightFrom.type, 'time');
  assert.equal(byPath.nightTo.type, 'time');

  const labels = controls.filter((control) => control.labelKey);
  for (const control of labels) {
    assert.ok(en[control.labelKey], control.labelKey);
    if (control.hintKey) assert.ok(en[control.hintKey], control.hintKey);
  }
  for (const option of schedule.options()) assert.ok(en[option.labelKey], option.labelKey);
});
