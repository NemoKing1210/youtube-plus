/** Readable name of a `KeyboardEvent.code` (`KeyP` → `P`, `Digit1` → `1`). */
const NAMES = {
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Space: 'Space',
  Escape: 'Esc',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
};

export function keyLabel(code) {
  if (!code) return '';
  if (NAMES[code]) return NAMES[code];
  const letter = /^(?:Key|Digit)(.+)$/.exec(code);
  if (letter) return letter[1];
  return code.replace(/^Numpad/, 'Num ');
}

/** Physical codes that only express a modifier while it is held down. */
const MODIFIER_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'MetaLeft',
  'MetaRight',
  'OSLeft',
  'OSRight',
]);

/** Modifiers in the fixed order they are stored and shown. */
const MODIFIERS = [
  ['ctrlKey', 'Control'],
  ['altKey', 'Alt'],
  ['shiftKey', 'Shift'],
  ['metaKey', 'Meta'],
];

/**
 * Canonical chord for a keydown: the physical `code` plus its modifiers.
 * Using `code` keeps the binding on the same key on every keyboard layout.
 *
 * @param {{code?: string, ctrlKey?: boolean, altKey?: boolean, shiftKey?: boolean, metaKey?: boolean}} event
 * @returns {string} `Alt+KeyP`, `Shift+ArrowLeft`, or '' for a modifier-only press
 */
export function normalizeChord(event) {
  if (!event || typeof event.code !== 'string' || !event.code) return '';
  if (MODIFIER_CODES.has(event.code)) return '';
  const parts = [];
  for (const [property, name] of MODIFIERS) if (event[property] === true) parts.push(name);
  parts.push(event.code);
  return parts.join('+');
}

/**
 * Readable form of a stored chord. `formatChord('Alt+KeyP')` → `Alt+P`.
 * Empty/invalid chords return '' so callers can show their own placeholder.
 */
export function formatChord(chord) {
  if (typeof chord !== 'string' || !chord) return '';
  return chord
    .split('+')
    .map((part) => {
      if (part === 'Control') return 'Ctrl';
      if (part === 'Meta') return '⌘';
      return keyLabel(part) || part;
    })
    .join('+');
}
