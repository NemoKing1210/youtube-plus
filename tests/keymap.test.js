import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const { normalizeChord, formatChord } = await import('../src/utils/keys.js');
const {
  ACTIONS,
  DEFAULT_BINDINGS,
  resolveAction,
  conflicts,
  hotkeyFields,
} = await import('../src/features/player/keymap.js');
const { normalizeFields } = await import('../src/core/schema.js');
const { migrateSettings } = await import('../src/core/settings.js');

test('normalizeChord records the physical key plus modifiers in a stable order', () => {
  assert.equal(normalizeChord({ code: 'KeyP' }), 'KeyP');
  assert.equal(normalizeChord({ code: 'KeyP', altKey: true }), 'Alt+KeyP');
  assert.equal(normalizeChord({ code: 'BracketLeft', shiftKey: true }), 'Shift+BracketLeft');
  assert.equal(
    normalizeChord({ code: 'KeyQ', ctrlKey: true, altKey: true, shiftKey: true }),
    'Control+Alt+Shift+KeyQ',
  );
  assert.equal(normalizeChord({ code: 'ArrowLeft', metaKey: true }), 'Meta+ArrowLeft');
});

test('a modifier-only or missing key is never a chord', () => {
  assert.equal(normalizeChord({ code: 'ShiftLeft', shiftKey: true }), '');
  assert.equal(normalizeChord({ code: 'ControlRight', ctrlKey: true }), '');
  assert.equal(normalizeChord({ code: 'MetaLeft', metaKey: true }), '');
  assert.equal(normalizeChord({ code: '' }), '');
  assert.equal(normalizeChord(null), '');
});

test('formatChord renders a readable shortcut', () => {
  assert.equal(formatChord('Alt+KeyP'), 'Alt+P');
  assert.equal(formatChord('BracketRight'), ']');
  assert.equal(formatChord('Shift+ArrowLeft'), 'Shift+←');
  assert.equal(formatChord('Digit1'), '1');
  assert.equal(formatChord('Control+KeyX'), 'Ctrl+X');
  assert.equal(formatChord('Meta+KeyK'), '⌘+K');
  assert.equal(formatChord(''), '');
});

test('defaults keep today’s three shortcuts and bind nothing else', () => {
  assert.equal(ACTIONS.length, 19);
  assert.equal(new Set(ACTIONS.map((action) => action.id)).size, ACTIONS.length);
  assert.equal(DEFAULT_BINDINGS.pip, 'Alt+KeyP');
  assert.equal(DEFAULT_BINDINGS.speedDown, 'BracketLeft');
  assert.equal(DEFAULT_BINDINGS.speedUp, 'BracketRight');
  const bound = Object.entries(DEFAULT_BINDINGS).filter(([, chord]) => chord);
  assert.equal(bound.length, 3);
  for (const [id, chord] of Object.entries(DEFAULT_BINDINGS)) {
    assert.ok(ACTIONS.some((action) => action.id === id), id);
    assert.equal(normalizeChord(chord && { code: chord.split('+').at(-1) }), chord.split('+').at(-1), id);
  }
});

test('resolveAction finds the bound action and ignores unbound chords', () => {
  assert.equal(resolveAction(DEFAULT_BINDINGS, { code: 'KeyP', altKey: true }), 'pip');
  assert.equal(resolveAction(DEFAULT_BINDINGS, { code: 'BracketLeft' }), 'speedDown');
  assert.equal(resolveAction(DEFAULT_BINDINGS, { code: 'BracketRight' }), 'speedUp');
  assert.equal(resolveAction(DEFAULT_BINDINGS, { code: 'KeyP' }), null);
  assert.equal(resolveAction(DEFAULT_BINDINGS, { code: 'KeyL', altKey: true }), null);
  assert.equal(resolveAction({}, { code: 'BracketLeft' }), null);
  assert.equal(resolveAction(DEFAULT_BINDINGS, { code: 'ShiftLeft' }), null);
});

test('conflicts reports only chords shared by two or more actions', () => {
  assert.deepEqual(conflicts(DEFAULT_BINDINGS), []);
  const shared = conflicts({ ...DEFAULT_BINDINGS, playPause: 'Alt+KeyP' });
  assert.deepEqual(shared, [{ chord: 'Alt+KeyP', actions: ['playPause', 'pip'] }]);
  const empty = conflicts({ ...DEFAULT_BINDINGS, playPause: '', like: '', dislike: '' });
  assert.deepEqual(empty, []);
});

test('the hotkey schema covers every action and normalizes stored strings', () => {
  const fields = hotkeyFields();
  assert.deepEqual(Object.keys(fields).sort(), ACTIONS.map((action) => action.id).sort());
  const defaults = normalizeFields(fields, {});
  assert.deepEqual(defaults, DEFAULT_BINDINGS);
  const normalized = normalizeFields(fields, {
    pip: '  Alt+KeyP  ',
    playPause: 'x'.repeat(80),
  });
  assert.equal(normalized.pip, 'Alt+KeyP');
  assert.equal(normalized.playPause.length, 40);
});

test('the legacy boolean hotkeys setting migrates to the record', () => {
  const on = migrateSettings({ player: { hotkeys: true, pip: false } });
  assert.equal(on.player.hotkeysEnabled, true);
  assert.equal(on.player.hotkeys.pip, 'Alt+KeyP');
  assert.equal(on.player.hotkeys.playPause, '');
  assert.equal(on.player.pip, false, 'unrelated player settings are kept');

  const off = migrateSettings({ player: { hotkeys: false } });
  assert.equal(off.player.hotkeysEnabled, false);
  assert.ok(Object.values(off.player.hotkeys).every((chord) => chord === ''));
  assert.deepEqual(normalizeFields(hotkeyFields(), off.player.hotkeys),
    Object.fromEntries(ACTIONS.map((action) => [action.id, ''])));
});

test('an already migrated keymap is not touched', () => {
  const raw = { player: { hotkeys: { pip: 'Alt+KeyQ' }, hotkeysEnabled: true } };
  assert.deepEqual(migrateSettings(raw), raw);
});

test('the defaults pass through the schema unchanged', () => {
  assert.deepEqual(normalizeFields(hotkeyFields(), DEFAULT_BINDINGS), DEFAULT_BINDINGS);
});
