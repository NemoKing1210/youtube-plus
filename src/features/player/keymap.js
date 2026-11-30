import { field } from '../../core/schema.js';
import { formatChord, normalizeChord } from '../../utils/keys.js';

/**
 * Player keymap.
 *
 * A binding is a canonical chord produced by `normalizeChord` (`Alt+KeyP`,
 * `BracketLeft`). Bindings are keyed by a stable action id and stored in the
 * player hotkeys record. Every action is unbound by default except the three
 * shortcuts the player shipped before this keymap, so no native YouTube
 * shortcut is shadowed on an untouched install.
 */

export { formatChord, normalizeChord };

/** Actions in the order the settings UI lists them. */
export const ACTIONS = Object.freeze([
  { id: 'playPause', default: '' },
  { id: 'seekBack', default: '' },
  { id: 'seekForward', default: '' },
  { id: 'speedDown', default: 'BracketLeft' },
  { id: 'speedUp', default: 'BracketRight' },
  { id: 'volumeDown', default: '' },
  { id: 'volumeUp', default: '' },
  { id: 'previousVideo', default: '' },
  { id: 'nextVideo', default: '' },
  { id: 'fullscreen', default: '' },
  { id: 'theater', default: '' },
  { id: 'pip', default: 'Alt+KeyP' },
  { id: 'loop', default: '' },
  { id: 'captions', default: '' },
  { id: 'like', default: '' },
  { id: 'dislike', default: '' },
  { id: 'copyUrl', default: '' },
  { id: 'copyId', default: '' },
  { id: 'screenshot', default: '' },
]);

export const DEFAULT_BINDINGS = Object.freeze(
  Object.fromEntries(ACTIONS.map((action) => [action.id, action.default])),
);

/** Locale key of one action's label. */
export function actionLabelKey(id) {
  return `player.hotkey.${id}`;
}

/** Settings record: one chord string per action. */
export function hotkeyFields() {
  return Object.fromEntries(ACTIONS.map((action) => [
    action.id,
    field.string(DEFAULT_BINDINGS[action.id], { maxLength: 40 }),
  ]));
}

/**
 * The action bound to this keydown, or null. Empty bindings never match.
 * When two actions share a chord the first one in `ACTIONS` wins; settings
 * surfaces that as a conflict hint so the user can fix it.
 */
export function resolveAction(bindings, event) {
  const chord = normalizeChord(event);
  if (!chord || !bindings) return null;
  for (const action of ACTIONS) {
    if (bindings[action.id] === chord) return action.id;
  }
  return null;
}

/**
 * Chords bound to more than one action, in action order.
 * @returns {{chord: string, actions: string[]}[]}
 */
export function conflicts(bindings) {
  const byChord = new Map();
  for (const action of ACTIONS) {
    const chord = bindings?.[action.id];
    if (!chord) continue;
    if (!byChord.has(chord)) byChord.set(chord, []);
    byChord.get(chord).push(action.id);
  }
  return [...byChord]
    .filter(([, actions]) => actions.length > 1)
    .map(([chord, actions]) => ({ chord, actions }));
}

/** True for a field where a shortcut must not fire: typing or a textbox. */
export function isTypingTarget(target) {
  return (
    target instanceof Element &&
    (target.closest('input, textarea, select, [contenteditable="true"]') !== null ||
      target.getAttribute('role') === 'textbox')
  );
}
