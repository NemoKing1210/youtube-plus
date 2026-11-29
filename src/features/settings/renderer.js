import { getPath, setPath } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import {
  createButton,
  createButtonRow,
  createHint,
  createNumber,
  createRow,
  createSelect,
  createSwitch,
  createTextarea,
} from './controls.js';
import { setRevealed } from './reveal.js';
import { controlId } from './search.js';

const label = (key) => (key ? t(key) : '');

function resolveOptions(spec) {
  const options = typeof spec.options === 'function' ? spec.options() : spec.options || [];
  return options.map((option) => ({
    value: option.value,
    label: option.label ?? t(option.labelKey),
  }));
}

/**
 * Turns a declarative tab spec into DOM bound to the settings draft.
 *
 * Tab spec: { id, titleKey, badge?(draft), sections: SectionSpec[] }
 *        or { id, titleKey, badge?, render(ctx) → Node }
 *
 * Control spec (`path` is relative to the feature's section):
 *   { type: 'switch', path, labelKey, hintKey? }
 *   { type: 'select', path, labelKey, hintKey?, options | () => options }
 *   { type: 'number', path, labelKey, hintKey?, min?, max?, step? }
 *   { type: 'textarea', path, labelKey, hintKey?, placeholder?, rows?, parse? }
 *   { type: 'hint', textKey }
 *   { type: 'button', labelKey, variant?, onClick(ctx) }
 *   { type: 'group', controls: ControlSpec[] }
 *   { type: 'custom', render(ctx) → Node }
 * A section may set `collapsible` to render as a closed disclosure.
 * A control may specify `featureId` to bind to a different draft section.
 * `showIf(section, root)` uses the same draft section as the control's path.
 * A `ruleId` is sent through `ctx.onPreview` on hover/focus.
 * A `sampleId` marks the control for a visual example rendered by the tab
 * (see `ctx.watchSample`); it is sent on hover, focus and when left.
 * A tab-level sample renderer subscribes with `ctx.watchDraft(fn)` and receives
 * the whole draft after every edit, so the example stays in step with the
 * controls without polling.
 */
export function renderTab(tab, ctx) {
  if (typeof tab.render === 'function') {
    return { root: tab.render(ctx) };
  }
  const root = el('div', 'yp-tab');
  const draftWatchers = [];
  const sampleWatchers = [];
  ctx.watchDraft = (fn) => {
    draftWatchers.push(fn);
    fn(ctx.draft);
  };
  ctx.watchSample = (fn) => sampleWatchers.push(fn);
  const emitSample = (id) => {
    for (const fn of sampleWatchers) fn(id);
  };
  const markSample = (node, id) => {
    for (const other of root.querySelectorAll('.is-sample-source')) {
      if (other !== node) other.classList.remove('is-sample-source');
    }
    node.classList.toggle('is-sample-source', Boolean(id));
    emitSample(id);
  };

  const sectionFor = (spec) => ctx.draft[spec.featureId ?? ctx.featureId] ?? {};
  const visibility = [];
  const get = (spec) => getPath(sectionFor(spec), spec.path);
  const set = (spec, value) => {
    setPath(sectionFor(spec), spec.path, value);
    refresh();
    ctx.onChange?.();
  };

  function refresh() {
    for (const { node, spec } of visibility) {
      setRevealed(node, Boolean(spec.showIf(sectionFor(spec), ctx.draft)));
    }
    for (const fn of draftWatchers) fn(ctx.draft);
  }

  // Custom controls edit the draft through the same path the declarative
  // controls use, so a change refreshes visibility and every draft watcher.
  ctx.section = sectionFor({});
  ctx.setPath = (path, value) => {
    setPath(ctx.section, path, value);
    refresh();
    ctx.onChange?.();
  };
  ctx.refresh = refresh;

  function build(spec) {
    switch (spec.type) {
      case 'switch':
        return createSwitch({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          checked: get(spec),
          onChange: (value) => set(spec, value),
        }).row;
      case 'select':
        return createSelect({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          options: resolveOptions(spec),
          value: get(spec),
          onChange: (value) => set(spec, value),
        }).row;
      case 'number':
        return createNumber({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: get(spec),
          min: spec.min,
          max: spec.max,
          step: spec.step,
          onChange: (value) => set(spec, value),
        }).row;
      case 'textarea': {
        const isList = spec.parse === 'list';
        const value = get(spec);
        return createTextarea({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: isList ? (Array.isArray(value) ? value.join('\n') : '') : value,
          placeholder: spec.placeholder,
          rows: spec.rows,
          onChange: (text) => set(spec, isList ? text.split(/\r?\n/) : text),
        }).row;
      }
      case 'hint':
        return createHint(label(spec.textKey));
      case 'button':
        return createButtonRow(
          createButton({
            label: label(spec.labelKey),
            variant: spec.variant,
            onClick: () => spec.onClick?.(ctx),
          }),
        );
      case 'group': {
        const group = createRow('yp-group');
        for (const child of spec.controls) append(group, child);
        return group;
      }
      case 'custom':
        return spec.render(ctx);
      default:
        return null;
    }
  }

  function append(parent, spec) {
    const node = build(spec);
    if (!node) return;
    node.dataset.ypFind = controlId(spec);
    if (spec.showIf) visibility.push({ node, spec });
    if (spec.ruleId) {
      node.addEventListener('pointerenter', () => ctx.onPreview?.(spec.ruleId));
      node.addEventListener('pointerleave', () => ctx.onPreview?.(null));
      node.addEventListener('focusin', () => ctx.onPreview?.(spec.ruleId));
      node.addEventListener('focusout', () => ctx.onPreview?.(null));
    }
    if (spec.sampleId) {
      node.addEventListener('pointerenter', () => markSample(node, spec.sampleId));
      node.addEventListener('pointerleave', () => markSample(node, null));
      node.addEventListener('focusin', () => markSample(node, spec.sampleId));
      node.addEventListener('focusout', () => markSample(node, null));
    }
    parent.append(node);
  }

  const sections = tab.sections || [];
  sections.forEach((sectionSpec) => {
    const box = el(sectionSpec.collapsible ? 'details' : 'section', 'yp-card');
    box.dataset.ypFind = `${tab.id}:${sectionSpec.titleKey ?? ''}`;
    if (sectionSpec.collapsible) {
      const summary = el('summary', 'yp-card__summary');
      summary.append(el('span', 'yp-card__title', label(sectionSpec.titleKey)));
      summary.append(iconNode('chevronDown', 20));
      box.append(summary);
    } else if (sectionSpec.titleKey) {
      box.append(el('h4', 'yp-card__title', t(sectionSpec.titleKey)));
    }
    if (sectionSpec.descKey) box.append(el('p', 'yp-card__desc', t(sectionSpec.descKey)));
    for (const spec of sectionSpec.controls || []) append(box, spec);
    if (sectionSpec.showIf) visibility.push({ node: box, spec: sectionSpec });
    root.append(box);
  });

  refresh();
  return { root, refresh };
}

/** Build a card node for custom renderers. */
export function createSection(title) {
  const box = el('section', 'yp-card');
  if (title) box.append(el('h4', 'yp-card__title', title));
  return box;
}
