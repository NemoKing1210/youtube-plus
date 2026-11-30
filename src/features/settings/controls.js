import { t } from '../../i18n/index.js';
import { normalizeHex } from '../../utils/color.js';
import { el } from '../../utils/dom.js';
import { formatChord, normalizeChord } from '../../utils/keys.js';
import { iconNode } from '../../ui/icons.js';
import { attachRipple } from '../../ui/ripple.js';

export function createRow(className = '') {
  return el('div', `yp-row${className ? ` ${className}` : ''}`);
}

let nextControlId = 0;

function textBlock(control, label, hint, wrapped = false) {
  control.id = `yp-settings-control-${++nextControlId}`;
  const text = el('span', 'yp-row__text');
  const name = el(wrapped ? 'span' : 'label', 'yp-row__label', label);
  if (wrapped) {
    name.id = `${control.id}-label`;
    control.setAttribute('aria-labelledby', name.id);
  } else name.htmlFor = control.id;
  text.append(name);
  if (hint) {
    const description = el('span', 'yp-row__hint', hint);
    description.id = `${control.id}-hint`;
    control.setAttribute('aria-describedby', description.id);
    text.append(description);
  }
  return text;
}

export function createSwitch({ label, hint, checked, onChange, role = 'switch' }) {
  const row = el('label', 'yp-row yp-row--switch');
  const control = el('span', 'yp-switch');
  const input = el('input', 'yp-switch__input');
  input.type = 'checkbox';
  input.checked = Boolean(checked);
  // A group master is a checkbox: `indeterminate` is meaningful there, while
  // `role="switch"` only allows the on/off states.
  if (role) input.setAttribute('role', role);
  input.addEventListener('change', () => onChange(input.checked));
  const track = el('span', 'yp-switch__track');
  track.setAttribute('aria-hidden', 'true');
  control.append(input, track);
  row.append(textBlock(input, label, hint, true), control);
  return { row, input };
}

export function createSelect({ label, hint, options, value, onChange }) {
  const row = createRow('yp-row--select');
  const wrapper = el('span', 'yp-select');
  const control = el('select', 'yp-select__input');
  for (const option of options) {
    const node = el('option');
    node.value = option.value;
    node.textContent = option.label;
    node.selected = option.value === value;
    control.append(node);
  }
  control.addEventListener('change', () => onChange(control.value));
  const chevron = el('span', 'yp-select__chevron');
  chevron.append(iconNode('chevronDown', 18));
  wrapper.append(control, chevron);
  row.append(textBlock(control, label, hint), wrapper);
  return { row, control };
}

export function createNumber({ label, hint, value, min, max, step, onChange }) {
  const row = createRow('yp-row--number');
  const control = el('input', 'yp-number');
  control.type = 'number';
  control.inputMode = 'numeric';
  if (Number.isFinite(min)) control.min = String(min);
  if (Number.isFinite(max)) control.max = String(max);
  if (Number.isFinite(step)) control.step = String(step);
  control.value = String(value ?? '');
  const commit = () => {
    const next = Number(control.value);
    if (!Number.isFinite(next)) {
      control.value = String(value ?? '');
      return;
    }
    // Clamp in the field so the shown value and the preview agree; the schema
    // would otherwise normalize a typed 999 while the box still shows 999.
    const clamped = Math.min(
      Number.isFinite(max) ? max : Number.POSITIVE_INFINITY,
      Math.max(Number.isFinite(min) ? min : Number.NEGATIVE_INFINITY, next),
    );
    if (control.value !== String(clamped)) control.value = String(clamped);
    onChange(clamped);
  };
  control.addEventListener('change', commit);
  row.append(textBlock(control, label, hint), control);
  return { row, control };
}

/**
 * A range slider with the value spelled out next to it. `onChange` fires on
 * every `input`, so the live previews follow the drag instead of waiting for
 * the pointer to be released.
 */
export function createSlider({
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  suffix = '',
  onChange,
}) {
  const row = createRow('yp-row--slider');
  const wrapper = el('span', 'yp-slider__wrap');
  const control = el('input', 'yp-slider');
  control.type = 'range';
  control.min = String(min);
  control.max = String(max);
  control.step = String(step);
  const output = el('output', 'yp-slider__value');

  const snap = (number) => {
    const clamped = Math.min(max, Math.max(min, number));
    const stepped = Math.round((clamped - min) / step) * step + min;
    return Number(stepped.toFixed(4));
  };
  const paint = () => {
    const number = Number(control.value);
    output.textContent = `${number}${suffix}`;
  };
  const setValue = (next) => {
    const number = Number(next);
    control.value = String(snap(Number.isFinite(number) ? number : min));
    paint();
  };

  control.addEventListener('input', () => {
    paint();
    onChange(snap(Number(control.value)));
  });
  setValue(value);

  wrapper.append(control, output);
  row.append(textBlock(control, label, hint), wrapper);
  return { row, control, setValue };
}

export function createTextarea({ label, hint, value, placeholder, rows = 4, onChange }) {
  const row = createRow('yp-row--textarea');
  const control = el('textarea', 'yp-textarea');
  control.rows = rows;
  control.value = String(value ?? '');
  if (placeholder) control.placeholder = placeholder;
  control.spellcheck = false;
  control.addEventListener('change', () => onChange(control.value));
  row.append(textBlock(control, label, hint), control);
  return { row, control };
}

export function createTextInput({
  label,
  hint,
  value,
  placeholder,
  maxLength,
  type = 'text',
  onChange,
}) {
  const row = createRow('yp-row--text');
  const control = el('input', 'yp-text-input');
  control.type = type;
  control.value = String(value ?? '');
  control.autocomplete = 'off';
  control.spellcheck = false;
  if (placeholder) control.placeholder = placeholder;
  if (Number.isFinite(maxLength)) control.maxLength = maxLength;
  control.addEventListener('change', () => onChange(control.value));
  row.append(textBlock(control, label, hint), control);
  return { row, control };
}

/**
 * Colour picker: a native swatch, a hex field and optional preset swatches.
 * `presets` is [{ value, label }]; a preset reads as selected when its hex
 * equals the current value, so there is no separate preset field to sync.
 */
export function createColorInput({ label, hint, value, presets = [], onChange }) {
  const row = createRow('yp-row--color');
  const wrap = el('div', 'yp-color');

  const native = el('input', 'yp-color__native');
  native.type = 'color';
  if (label) native.setAttribute('aria-label', label);

  const hex = el('input', 'yp-color__hex');
  hex.type = 'text';
  hex.autocomplete = 'off';
  hex.spellcheck = false;
  hex.placeholder = '#000000';
  hex.maxLength = 7;
  hex.setAttribute('aria-label', t('common.hexColor'));
  hex.setAttribute('aria-invalid', 'false');

  const pick = el('div', 'yp-color__pick');
  pick.append(native, hex);

  const swatches = el('div', 'yp-swatches');
  if (presets.length) {
    swatches.setAttribute('role', 'group');
    swatches.setAttribute('aria-label', t('common.presets'));
  }

  let current = normalizeHex(value, '#000000');
  const buttons = presets.map((preset) => {
    const presetHex = normalizeHex(preset.value, '');
    const button = el('button', 'yp-swatch');
    button.type = 'button';
    button.style.setProperty('--yp-swatch', presetHex);
    button.title = preset.label;
    button.setAttribute('aria-label', preset.label);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => commit(presetHex, true));
    swatches.append(button);
    return { button, value: presetHex };
  });

  function paint() {
    native.value = current;
    for (const { button, value: presetHex } of buttons) {
      const active = presetHex === current;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function commit(next, syncText) {
    current = normalizeHex(next, current);
    if (syncText) hex.value = current;
    hex.setAttribute('aria-invalid', 'false');
    paint();
    onChange(current);
  }

  native.addEventListener('input', () => commit(native.value, true));
  hex.addEventListener('input', () => {
    const next = normalizeHex(hex.value, '');
    const typed = hex.value.trim();
    // Half-typed hex (`#ffd`) is not an error yet; a complete bad one is.
    const complete = typed.length === 4 || typed.length === 6 || typed.length === 7;
    hex.setAttribute('aria-invalid', !next && typed && complete ? 'true' : 'false');
    if (next) commit(next, false);
  });
  hex.addEventListener('blur', () => {
    hex.value = current;
    hex.setAttribute('aria-invalid', 'false');
  });

  /** Repaint from outside (Reset, import, a master switch) without notifying. */
  function setValue(next) {
    current = normalizeHex(next, current);
    if (document.activeElement !== hex) hex.value = current;
    paint();
  }

  hex.value = current;
  paint();

  wrap.append(textBlock(hex, label, hint), pick);
  if (buttons.length) wrap.append(swatches);
  row.append(wrap);
  return { row, input: native, hex, swatches, setValue };
}

/**
 * Shortcut recorder. The control is a button that captures exactly one keydown:
 * Escape leaves it, Tab moves focus, Backspace/Delete unbinds, modifier-only
 * presses are ignored, and Ctrl/⌘ combinations are rejected because the
 * browser reserves them and a preventDefault cannot reliably win. Focus shows
 * a "press a key" placeholder instead of the current chord.
 */
export function createShortcut({ label, hint, value, onChange }) {
  const row = createRow('yp-row--shortcut');
  const control = el('button', 'yp-shortcut');
  control.type = 'button';
  let current = String(value ?? '');
  let rejectTimer = 0;

  function paint() {
    const chord = formatChord(current);
    control.textContent = chord || t('player.hotkey.unbound');
    control.classList.toggle('is-unbound', !chord);
    const name = label || t('player.section.keys');
    control.setAttribute(
      'aria-label',
      chord ? t('player.hotkey.current', { action: name, chord }) : t('player.hotkey.unbound'),
    );
    control.title = chord ? formatChord(current) : t('player.hotkey.unbound');
  }

  function commit(next) {
    current = next;
    paint();
    onChange(current);
  }

  control.addEventListener('focus', () => {
    control.textContent = t('player.hotkey.press');
    control.classList.remove('is-unbound');
  });
  control.addEventListener('blur', () => {
    clearTimeout(rejectTimer);
    control.classList.remove('is-rejected');
    paint();
  });
  control.addEventListener('keydown', (event) => {
    // Tab must keep its native focus move; Escape drops out without changes.
    if (event.key === 'Tab') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') {
      control.blur();
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      commit('');
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      control.classList.add('is-rejected');
      clearTimeout(rejectTimer);
      rejectTimer = setTimeout(() => control.classList.remove('is-rejected'), 900);
      return;
    }
    const chord = normalizeChord(event);
    if (!chord) return;
    commit(chord);
  });

  /** Repaint from outside (Reset, import) without notifying. */
  function setValue(next) {
    current = String(next ?? '');
    if (document.activeElement !== control) paint();
  }

  paint();
  row.append(textBlock(control, label, hint), control);
  return { row, control, setValue };
}

export function createHint(text) {
  const hint = el('p', 'yp-hint');
  const glyph = el('span', 'yp-hint__icon');
  glyph.append(iconNode('info', 16));
  hint.append(glyph, text);
  return hint;
}

export function createButton({ label, variant = 'ghost', onClick }) {
  const button = el('button', `yp-btn-ui yp-btn-ui--${variant}`, label);
  button.type = 'button';
  attachRipple(button);
  button.addEventListener('click', onClick);
  return button;
}

export function createButtonRow(...buttons) {
  const row = createRow('yp-row--button');
  row.append(...buttons);
  return row;
}
