import { t } from '../../i18n/index.js';
import { el, debounce } from '../../utils/dom.js';
import { createButton } from '../settings/controls.js';
import { compileCustomRule } from './detector.js';
import { DEFAULT_CUSTOM_WEIGHT } from './fields.js';
import { previewClassification } from './filter.js';

const TEST_DEBOUNCE_MS = 120;
const MAX_CUSTOM_RULES = 50;
const MAX_CUSTOM_PATTERN = 200;
const MAX_CUSTOM_LABEL = 60;

const ERROR_KEYS = {
  empty: 'commentFilter.customIncomplete',
  invalid: 'commentFilter.customInvalid',
  unsafe: 'commentFilter.customUnsafe',
};

/* Literal labelKeys keep every option visible to scripts/check-i18n.mjs. */
const FIELD_OPTIONS = [
  { value: 'author', labelKey: 'commentFilter.customFieldAuthor' },
  { value: 'text', labelKey: 'commentFilter.customFieldText' },
  { value: 'both', labelKey: 'commentFilter.customFieldBoth' },
];

const MATCH_OPTIONS = [
  { value: 'contains', labelKey: 'commentFilter.customMatchContains' },
  { value: 'word', labelKey: 'commentFilter.customMatchWord' },
  { value: 'exact', labelKey: 'commentFilter.customMatchExact' },
  { value: 'regex', labelKey: 'commentFilter.customMatchRegex' },
];

/**
 * A live classifier for typed author/text. It is an ordinary custom control:
 * the draft is read through `ctx.section`, so every rule switch, threshold and
 * custom-rule edit re-runs the preview through `ctx.watchDraft`.
 */
export function createFilterTest(ctx) {
  const root = el('div', 'yp-cf-test');

  const author = el('input', 'yp-cf-input yp-cf-test__author');
  author.type = 'text';
  author.autocomplete = 'off';
  author.spellcheck = false;
  const authorRow = labeledRow('commentFilter.testAuthor', author);

  const text = el('textarea', 'yp-cf-input yp-cf-test__text');
  text.rows = 2;
  text.spellcheck = false;
  const textRow = labeledRow('commentFilter.testText', text);

  const schedule = debounce(render, TEST_DEBOUNCE_MS);
  const privileged = checkboxRow('commentFilter.testPrivileged', schedule);
  const resultBox = el('div', 'yp-cf-test__result');

  root.append(authorRow, textRow, privileged.row, resultBox);

  author.addEventListener('input', schedule);
  text.addEventListener('input', schedule);

  function render() {
    const authorValue = author.value.trim();
    const textValue = text.value.trim();
    if (!authorValue && !textValue) {
      resultBox.replaceChildren(el('p', 'yp-cf-test__note', t('commentFilter.testEmpty')));
      return;
    }

    const { result = {}, customErrors } = previewClassification(ctx.section, {
      author: authorValue,
      text: textValue,
      privileged: privileged.input.checked,
    }, { allowMissingAuthor: true });
    const threshold = Number(ctx.section?.threshold) || 0;
    const score = Number(result.score) || 0;
    const filtered = result.filtered === true;
    const nodes = [];

    const verdict = el('p', `yp-cf-test__verdict${filtered ? ' is-filtered' : ''}`,
      t(filtered ? 'commentFilter.testFiltered' : 'commentFilter.testNotFiltered', { score, threshold }));
    verdict.setAttribute('role', 'status');
    nodes.push(verdict);

    if (result.exempt === 'allowed') nodes.push(note('commentFilter.testExemptAllowed'));
    else if (result.exempt === 'privileged') nodes.push(note('commentFilter.testExemptPrivileged'));
    if (ctx.section?.enabled !== true) nodes.push(note('commentFilter.testOff'));

    const matches = Array.isArray(result.matches) ? result.matches : [];
    if (matches.length) {
      nodes.push(el('p', 'yp-cf-test__heading', t('commentFilter.testMatches')));
      const list = el('ul', 'yp-cf-test__list');
      for (const match of matches) {
        const label = match.label || (match.labelKey ? t(match.labelKey) : '');
        list.append(el('li', 'yp-cf-test__match', label ? `${label} ×${match.weight}` : `×${match.weight}`));
      }
      nodes.push(list);
    } else {
      nodes.push(note('commentFilter.testNoMatches'));
    }

    const skipped = customErrors?.size || 0;
    if (skipped) nodes.push(note('commentFilter.testSkipped', { count: skipped }));

    resultBox.replaceChildren(...nodes);
  }

  ctx.watchDraft(() => render());
  return { node: root };
}

/**
 * The custom-rule editor. Adds and deletes rebuild every row; edits only
 * replace the one row in the draft and refresh that row's validation, so the
 * focused input is never thrown away while typing.
 */
export function createRulesEditor(ctx) {
  const root = el('div', 'yp-cf-editor');

  const head = el('div', 'yp-cf-editor__head');
  const addButton = createButton({
    label: t('commentFilter.customAdd'),
    variant: 'tonal',
    onClick: addRule,
  });
  const limit = el('p', 'yp-cf-editor__limit',
    t('commentFilter.customLimit', { count: MAX_CUSTOM_RULES }));
  limit.hidden = true;
  head.append(addButton, limit);

  const rows = el('div', 'yp-cf-rules');
  root.append(head, rows);

  renderRows();
  return { node: root };

  function currentList() {
    return Array.isArray(ctx.section?.custom) ? ctx.section.custom : [];
  }

  function renderRows() {
    const list = currentList();
    addButton.disabled = list.length >= MAX_CUSTOM_RULES;
    limit.hidden = list.length < MAX_CUSTOM_RULES;
    if (!list.length) {
      rows.replaceChildren(el('p', 'yp-cf-editor__empty', t('commentFilter.customEmpty')));
      return;
    }
    rows.replaceChildren(...list.map((rule, index) => ruleRow(rule, index)));
  }

  function update(index, patch) {
    const list = currentList();
    if (!list[index]) return;
    ctx.setPath('custom', list.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)));
  }

  function addRule() {
    const list = currentList();
    if (list.length >= MAX_CUSTOM_RULES) return;
    ctx.setPath('custom', [...list, {
      on: true,
      label: '',
      field: 'author',
      match: 'contains',
      pattern: '',
      weight: DEFAULT_CUSTOM_WEIGHT,
    }]);
    renderRows();
  }

  function removeRule(index) {
    const list = currentList();
    ctx.setPath('custom', list.filter((entry, at) => at !== index));
    renderRows();
  }

  function ruleRow(rule, index) {
    const row = el('div', 'yp-cf-rule');
    row.setAttribute('role', 'group');
    row.dataset.ypCfRule = String(index);

    const fallbackName = `${t('commentFilter.custom')} ${index + 1}`;
    const rowName = () => currentList()[index] || rule;

    const toggle = switchControl({
      label: rule.label || fallbackName,
      checked: rule.on !== false,
      onChange: (value) => {
        update(index, { on: value });
        validate();
      },
    });

    const label = el('input', 'yp-cf-input yp-cf-rule__name');
    label.type = 'text';
    label.value = rule.label || '';
    label.maxLength = MAX_CUSTOM_LABEL;
    label.placeholder = t('commentFilter.customLabel');
    label.setAttribute('aria-label', t('commentFilter.customLabel'));
    label.addEventListener('input', () => {
      update(index, { label: label.value });
      row.setAttribute('aria-label', label.value.trim() || fallbackName);
      toggle.input.setAttribute('aria-label', label.value.trim() || fallbackName);
    });

    const remove = createButton({
      label: t('commentFilter.customDelete'),
      variant: 'ghost',
      onClick: () => removeRule(index),
    });
    remove.setAttribute('aria-label', `${t('commentFilter.customDelete')} ${index + 1}`);

    const top = el('div', 'yp-cf-rule__top');
    top.append(toggle.node, label, remove);

    const grid = el('div', 'yp-cf-rule__grid');
    grid.append(
      fieldCell('commentFilter.customField', selectControl(
        FIELD_OPTIONS,
        rule.field || 'author',
        (value) => {
          update(index, { field: value });
          validate();
        },
      )),
      fieldCell('commentFilter.customMatch', selectControl(
        MATCH_OPTIONS,
        rule.match || 'contains',
        (value) => {
          update(index, { match: value });
          validate();
        },
      )),
      fieldCell('commentFilter.customPattern', patternInput()),
      fieldCell('commentFilter.customWeight', weightInput()),
    );

    const error = el('p', 'yp-cf-rule__error');
    error.hidden = true;

    row.setAttribute('aria-label', rule.label || fallbackName);
    row.append(top, grid, error);
    validate();
    return row;

    function patternInput() {
      const input = el('input', 'yp-cf-input yp-cf-rule__pattern');
      input.type = 'text';
      input.value = rule.pattern || '';
      input.maxLength = MAX_CUSTOM_PATTERN;
      input.placeholder = t('commentFilter.customPatternPlaceholder');
      input.addEventListener('input', () => {
        update(index, { pattern: input.value });
        validate();
      });
      return input;
    }

    function weightInput() {
      const input = el('input', 'yp-cf-input yp-cf-rule__weight');
      input.type = 'number';
      input.inputMode = 'numeric';
      input.min = '1';
      input.max = '100';
      input.step = '1';
      input.value = String(rule.weight ?? DEFAULT_CUSTOM_WEIGHT);
      input.addEventListener('change', () => {
        const parsed = Math.round(Number(input.value));
        const value = Number.isFinite(parsed)
          ? Math.min(100, Math.max(1, parsed))
          : DEFAULT_CUSTOM_WEIGHT;
        input.value = String(value);
        update(index, { weight: value });
      });
      return input;
    }

    function validate() {
      const entry = rowName();
      const compiled = compileCustomRule(entry);
      const key = compiled.ok ? '' : ERROR_KEYS[compiled.error];
      error.textContent = key ? t(key) : '';
      error.hidden = !key;
    }
  }
}

function note(key, vars) {
  return el('p', 'yp-cf-test__note', t(key, vars));
}

function labeledRow(labelKey, control) {
  const row = el('label', 'yp-row yp-row--textarea yp-cf-field');
  const text = el('span', 'yp-row__text');
  text.append(el('span', 'yp-row__label', t(labelKey)));
  row.append(text, control);
  return row;
}

function fieldCell(labelKey, control) {
  const cell = el('label', 'yp-cf-field');
  cell.append(el('span', 'yp-cf-field__label', t(labelKey)), control);
  return cell;
}

function switchControl({ label, checked, onChange }) {
  const wrap = el('span', 'yp-switch');
  const input = el('input', 'yp-switch__input yp-cf-switch');
  input.type = 'checkbox';
  input.checked = Boolean(checked);
  input.setAttribute('role', 'switch');
  input.setAttribute('aria-label', label);
  input.addEventListener('change', () => onChange(input.checked));
  const track = el('span', 'yp-switch__track');
  track.setAttribute('aria-hidden', 'true');
  wrap.append(input, track);
  return { node: wrap, input };
}

function checkboxRow(labelKey, onChange) {
  const row = el('label', 'yp-row yp-row--switch yp-cf-checkbox');
  const text = el('span', 'yp-row__text');
  text.append(el('span', 'yp-row__label', t(labelKey)));
  const control = switchControl({ label: t(labelKey), checked: false, onChange });
  row.append(text, control.node);
  return { row, input: control.input };
}

function selectControl(options, value, onChange) {
  const select = el('select', 'yp-cf-input yp-cf-select');
  for (const option of options) {
    const node = el('option', '', t(option.labelKey));
    node.value = option.value;
    node.selected = option.value === value;
    select.append(node);
  }
  select.addEventListener('change', () => onChange(select.value));
  return select;
}
