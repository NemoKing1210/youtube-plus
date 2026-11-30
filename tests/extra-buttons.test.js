import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const { timestampedUrl } = await import('../src/features/player/actions.js');
const { EXTRA_BUTTONS } = await import('../src/features/player/buttons-spec.js');
const { findStatsItem, isStatsLabel, transcriptText } = await import(
  '../src/features/player/extra-buttons.js'
);
const { toTXT } = await import('../src/features/commentKit/export.js');
const { playerFields, playerTab } = await import('../src/features/player/settings.js');

test('the copied link starts at the current second', () => {
  assert.equal(
    timestampedUrl('dQw4w9WgXcQ', 95),
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=95s',
  );
  assert.equal(
    timestampedUrl('dQw4w9WgXcQ', 95.9),
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=95s',
  );
  assert.equal(
    timestampedUrl('dQw4w9WgXcQ', -3),
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=0s',
  );
  assert.equal(
    timestampedUrl('dQw4w9WgXcQ', Number.NaN),
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=0s',
  );
  assert.equal(
    timestampedUrl('dQw4w9WgXcQ', 1, 'https://m.youtube.com'),
    'https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=1s',
  );
});

test('a missing or malformed video id yields no link', () => {
  assert.equal(timestampedUrl('', 10), '');
  assert.equal(timestampedUrl(null, 10), '');
  assert.equal(timestampedUrl('has space', 10), '');
  assert.equal(timestampedUrl('../evil', 10), '');
});

test('the transcript text is exactly the Comment Kit TXT export', () => {
  const segments = [
    { start: 0, text: 'Hello there' },
    { start: 65, text: 'General Kenobi' },
    { start: 3725, text: 'Long video' },
  ];
  assert.equal(transcriptText(segments), toTXT(segments, 'transcript'));
  assert.equal(transcriptText(segments), '0:00 Hello there\n1:05 General Kenobi\n1:02:05 Long video');
  assert.equal(transcriptText([]), '');
  assert.equal(transcriptText(null), '');
});

test('the stats matcher recognises the menu item across locales', () => {
  assert.equal(isStatsLabel('Stats for nerds'), true);
  assert.equal(isStatsLabel('  STATS FOR NERDS  '), true);
  assert.equal(isStatsLabel('Статистика для специалистов'), true);
  assert.equal(isStatsLabel('Statistiken für Nerds'), true);
  assert.equal(isStatsLabel('Estadísticas para expertos'), true);
  assert.equal(isStatsLabel('Statistiques pour les spécialistes'), true);
  assert.equal(isStatsLabel('Estatísticas para entusiastas'), true);
  assert.equal(isStatsLabel('統計情報'), true);
  assert.equal(isStatsLabel('详细统计信息'), true);
  assert.equal(isStatsLabel('Playback speed'), false);
  assert.equal(isStatsLabel('Quality'), false);
  assert.equal(isStatsLabel(''), false);
  assert.equal(isStatsLabel(null), false);
});

test('the stats matcher returns the matching menu item', () => {
  const item = (label) => ({
    label,
    textContent: label,
    querySelector: (selector) => (selector.includes('label') ? { textContent: label } : null),
  });
  const speed = item('Playback speed');
  const stats = item('Stats for nerds');
  const menu = { querySelectorAll: () => [speed, stats] };
  assert.equal(findStatsItem(menu), stats);
  assert.equal(findStatsItem({ querySelectorAll: () => [speed] }), null);
  assert.equal(findStatsItem(null), null);
});

test('every extra button owns a switch with the documented default', () => {
  const fields = playerFields();
  const defaults = {};
  for (const button of EXTRA_BUTTONS) {
    assert.ok(button.id && button.field && button.className, 'a descriptor needs id, field and class');
    assert.ok(button.icon, `${button.id} needs an icon`);
    assert.ok(button.labelKey?.startsWith('player.btn.'), `${button.id} needs a label key`);
    assert.equal(typeof fields[button.field]?.default, 'boolean', `${button.field} is a switch`);
    defaults[button.id] = fields[button.field].default;
  }
  // Opt-in actions: the transcript button and the experimental stats button.
  assert.deepEqual(
    EXTRA_BUTTONS.filter((button) => defaults[button.id] === false).map((button) => button.id),
    ['transcript', 'stats'],
  );
  assert.equal(new Set(EXTRA_BUTTONS.map((button) => button.field)).size, EXTRA_BUTTONS.length);
  assert.equal(new Set(EXTRA_BUTTONS.map((button) => button.className)).size, EXTRA_BUTTONS.length);
});

test('the settings group lists exactly one switch per extra button', () => {
  const section = playerTab().sections.find((item) => item.titleKey === 'player.section.buttons');
  assert.ok(section, 'the Player tab needs an extra-buttons section');
  assert.equal(section.descKey, 'player.section.buttonsDesc');
  const paths = section.controls.filter((control) => control.type === 'switch').map((control) => control.path);
  assert.deepEqual(paths, EXTRA_BUTTONS.map((button) => button.field));
  for (const control of section.controls) {
    assert.ok(control.hintKey, `${control.path} needs a hint`);
    assert.equal(control.sampleId, control.path);
  }
});
