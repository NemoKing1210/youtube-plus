import { on } from '../../core/bus.js';
import { getPath, setPath } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { normalizeClock } from '../../utils/format.js';
import {
  createButton,
  createButtonRow,
  createColorInput,
  createHint,
  createNumber,
  createSelect,
  createShortcut,
  createSlider,
  createSwitch,
  createTextInput,
  createTextarea,
} from './controls.js';
import { setRevealed } from './reveal.js';
import { controlId } from './search.js';

const label = (key) => (key ? t(key) : '');

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Animate a native `<details>` disclosure. Native toggling is instant, so the
 * summary click is intercepted and the body's height is animated with the Web
 * Animations API; keeping `<details>` means keyboard, focus and the `open`
 * attribute still behave exactly as browsers expect. Programmatic `open = true`
 * (search) is left alone and simply appears.
 *
 * Returns a controller so the tab can act as an accordion: `close()` runs the
 * same animation the summary click does, and `isOpen()` reports the state.
 * `onOpen` fires for every expansion — including a programmatic one — so the
 * siblings can be closed however the section was opened.
 */
function animateDisclosure(box, body, summary, { onOpen } = {}) {
  let animation = null;
  // Set when this controller expands the box itself. A later `toggle` event
  // then knows the expansion was handled here; without it, the expansion came
  // from outside (search jumping to a control) and must settle the layout at
  // once, before the caller scrolls to its target.
  let selfOpen = false;

  function setOpen(open, { instant = false } = {}) {
    if (animation) {
      animation.cancel();
      animation = null;
    }
    if (box.open === open) return;
    if (open) {
      selfOpen = true;
      box.open = true;
      const still = instant || prefersReducedMotion();
      onOpen?.({ instant: still });
      if (still) {
        body.style.height = '';
        body.style.overflow = '';
        return;
      }
      const target = body.scrollHeight;
      body.style.overflow = 'hidden';
      body.style.height = '0px';
      animation = body.animate(
        [
          { height: '0px', opacity: 0 },
          { height: `${target}px`, opacity: 1 },
        ],
        { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
      animation.onfinish = () => {
        animation = null;
        body.style.height = '';
        body.style.overflow = '';
      };
    } else if (instant || prefersReducedMotion()) {
      body.style.height = '';
      body.style.overflow = '';
      box.open = false;
    } else {
      const current = body.offsetHeight;
      body.style.overflow = 'hidden';
      body.style.height = `${current}px`;
      animation = body.animate(
        [
          { height: `${current}px`, opacity: 1 },
          { height: '0px', opacity: 0 },
        ],
        { duration: 160, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
      animation.onfinish = () => {
        animation = null;
        body.style.height = '';
        body.style.overflow = '';
        box.open = false;
      };
    }
  }

  summary.addEventListener('click', (event) => {
    event.preventDefault();
    setOpen(!box.open);
  });

  box.addEventListener('toggle', () => {
    const handled = selfOpen;
    selfOpen = false;
    if (box.open && !handled) onOpen?.({ instant: true });
  });

  return {
    box,
    close: (options) => setOpen(false, options),
    isOpen: () => box.open,
  };
}

/**
 * Accordion rule: when `box` expands, every other open disclosure beside it —
 * same parent element — closes through its own controller. Sections in another
 * parent (or another tab) are left alone. A programmatic expansion (`instant`)
 * closes them without animation so the caller can scroll right away.
 */
export function closeOpenSiblings(disclosures, box, { instant = false } = {}) {
  for (const other of disclosures) {
    if (other.box === box) continue;
    if (other.box.parentElement !== box.parentElement) continue;
    if (other.isOpen()) other.close({ instant });
  }
}

/** Build the master switch of a group: on when every path is on, mixed when some are. */
function buildMaster(spec, { get, sectionFor, refresh, onChange }) {
  const paths = spec.master?.paths || [];
  const isOn = (path) => Boolean(getPath(sectionFor(spec), path));
  const all = paths.every(isOn);
  const any = paths.some(isOn);
  const { row, input } = createSwitch({
    label: label(spec.titleKey ?? spec.master?.labelKey),
    hint: label(spec.descKey ?? spec.master?.hintKey),
    checked: all,
    role: 'checkbox',
    onChange: (value) => {
      for (const path of paths) setPath(sectionFor(spec), path, value);
      refresh();
      onChange?.();
    },
  });
  row.classList.add('yp-subgroup__master');
  input.indeterminate = any && !all;
  return { row, input, refresh: () => {
    const on = paths.every(isOn);
    const some = paths.some(isOn);
    input.checked = on;
    input.indeterminate = some && !on;
  } };
}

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
 *   { type: 'text', path, labelKey, hintKey?, placeholder?, maxLength? }
 *   { type: 'shortcut', path, labelKey, hintKey? }
 *   { type: 'color', path, labelKey, hintKey?, presets?: [{ value, labelKey }] }
 *   { type: 'textarea', path, labelKey, hintKey?, placeholder?, rows?, parse? }
 *   { type: 'hint', textKey }
 *   { type: 'button', labelKey, variant?, onClick(ctx) }
 *   { type: 'group', titleKey?, descKey?, master?, controls: ControlSpec[] }
 *   { type: 'custom', render(ctx) → Node }
 * A group with `master: { paths }` renders its title and hint as a checkbox
 * that turns every listed path on or off together and shows a mixed state when
 * only some are on. A section may set `collapsible` to render as a closed
 * disclosure, and `open: true` to start expanded.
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
    const view = tab.render(ctx);
    return view && view.root ? view : { root: view };
  }
  const root = el('div', 'yp-tab');
  const draftWatchers = [];
  const sampleWatchers = [];
  const themeWatchers = [];
  let disposed = false;
  ctx.watchDraft = (fn) => {
    draftWatchers.push(fn);
    fn(ctx.draft);
    return () => {
      const at = draftWatchers.indexOf(fn);
      if (at >= 0) draftWatchers.splice(at, 1);
    };
  };
  ctx.watchSample = (fn) => sampleWatchers.push(fn);
  // A preview that follows YouTube's own theme ("Match YouTube") subscribes
  // here instead of polling `<html data-yp-theme>`.
  ctx.watchTheme = (fn) => {
    themeWatchers.push(fn);
    return () => {
      const at = themeWatchers.indexOf(fn);
      if (at >= 0) themeWatchers.splice(at, 1);
    };
  };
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
  const refreshers = [];
  const bindings = [];
  const get = (spec) => getPath(sectionFor(spec), spec.path);
  const set = (spec, value) => {
    setPath(sectionFor(spec), spec.path, value);
    refresh();
    ctx.onChange?.();
  };

  function refresh() {
    if (disposed) return;
    for (const { node, spec } of visibility) {
      setRevealed(node, Boolean(spec.showIf(sectionFor(spec), ctx.draft)));
    }
    // A group master writes several paths at once, so every bound control is
    // re-read from the draft rather than only the one the user touched.
    for (const sync of bindings) sync();
    for (const fn of refreshers) fn();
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
  const offTheme = on('theme', () => {
    if (disposed) return;
    for (const fn of themeWatchers) fn();
  });

  function build(spec) {
    switch (spec.type) {
      case 'switch': {
        const { row, input } = createSwitch({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          checked: get(spec),
          onChange: (value) => set(spec, value),
        });
        bindings.push(() => {
          input.checked = Boolean(get(spec));
        });
        return row;
      }
      case 'select': {
        const { row, control } = createSelect({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          options: resolveOptions(spec),
          value: get(spec),
          onChange: (value) => set(spec, value),
        });
        bindings.push(() => {
          control.value = get(spec) ?? '';
        });
        return row;
      }
      case 'number': {
        const { row, control } = createNumber({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: get(spec),
          min: spec.min,
          max: spec.max,
          step: spec.step,
          onChange: (value) => set(spec, value),
        });
        bindings.push(() => {
          control.value = String(get(spec) ?? '');
        });
        return row;
      }
      case 'range': {
        const { row, setValue } = createSlider({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: get(spec),
          min: spec.min,
          max: spec.max,
          step: spec.step,
          suffix: spec.suffix,
          onChange: (value) => set(spec, value),
        });
        bindings.push(() => setValue(get(spec)));
        return row;
      }
      case 'textarea': {
        const isList = spec.parse === 'list';
        const display = () => {
          const value = get(spec);
          return isList ? (Array.isArray(value) ? value.join('\n') : '') : value;
        };
        const { row, control } = createTextarea({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: display(),
          placeholder: spec.placeholder,
          rows: spec.rows,
          onChange: (text) => set(spec, isList ? text.split(/\r?\n/) : text),
        });
        bindings.push(() => {
          if (control !== document.activeElement) control.value = String(display() ?? '');
        });
        return row;
      }
      case 'text': {
        const { row, control } = createTextInput({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: get(spec),
          placeholder: spec.placeholder,
          maxLength: spec.maxLength,
          onChange: (value) => set(spec, value),
        });
        bindings.push(() => {
          if (control !== document.activeElement) control.value = String(get(spec) ?? '');
        });
        return row;
      }
      case 'time': {
        const { row, control } = createTextInput({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: get(spec),
          type: 'time',
          // A cleared or malformed native value reverts to the current draft
          // value instead of writing an empty clock into the draft.
          onChange: (value) => {
            const next = normalizeClock(value, get(spec) || '00:00');
            control.value = next;
            set(spec, next);
          },
        });
        control.classList.add('yp-time');
        bindings.push(() => {
          control.value = String(get(spec) ?? '');
        });
        return row;
      }
      case 'shortcut': {
        const { row, setValue } = createShortcut({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: get(spec),
          onChange: (value) => set(spec, value),
        });
        bindings.push(() => setValue(get(spec)));
        return row;
      }
      case 'color': {
        const { row, hex, setValue } = createColorInput({
          label: label(spec.labelKey),
          hint: label(spec.hintKey),
          value: get(spec),
          presets: (spec.presets ?? []).map((preset) => ({
            value: preset.value,
            label: preset.label ?? t(preset.labelKey),
          })),
          onChange: (value) => set(spec, value),
        });
        bindings.push(() => {
          if (document.activeElement !== hex) setValue(get(spec));
        });
        return row;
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
        const group = el('div', 'yp-subgroup');
        if (spec.master && (spec.master.paths || []).length) {
          const master = buildMaster(spec, {
            get,
            sectionFor,
            refresh,
            onChange: ctx.onChange,
          });
          group.append(master.row);
          refreshers.push(master.refresh);
        } else {
          const head = el('div', 'yp-subgroup__head');
          if (spec.titleKey) head.append(el('h5', 'yp-subgroup__title', label(spec.titleKey)));
          if (spec.descKey) head.append(el('p', 'yp-subgroup__desc', label(spec.descKey)));
          if (head.childNodes.length) group.append(head);
        }
        const items = el('div', 'yp-subgroup__items');
        for (const child of spec.controls || []) append(items, child);
        group.append(items);
        return group;
      }
      case 'custom': {
        // A custom control may edit another feature's section, the same way a
        // declarative control uses `featureId`. Without this, a tab could only
        // edit its own feature from a render() callback.
        if (!spec.featureId || spec.featureId === ctx.featureId) return spec.render(ctx);
        const sectionOf = () => {
          if (!ctx.draft[spec.featureId]) ctx.draft[spec.featureId] = {};
          return ctx.draft[spec.featureId];
        };
        return spec.render({
          ...ctx,
          section: sectionOf(),
          setPath: (path, value) => {
            setPath(sectionOf(), path, value);
            refresh();
            ctx.onChange?.();
          },
        });
      }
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
  const disclosures = [];

  sections.forEach((sectionSpec) => {
    const box = el(sectionSpec.collapsible ? 'details' : 'section', 'yp-card');
    box.dataset.ypFind = `${tab.id}:${sectionSpec.titleKey ?? ''}`;
    let target = box;
    if (sectionSpec.collapsible) {
      box.classList.add('yp-card--collapsible');
      const summary = el('summary', 'yp-card__summary');
      summary.append(el('span', 'yp-card__title', label(sectionSpec.titleKey)));
      const chevron = el('span', 'yp-card__chevron');
      chevron.append(iconNode('chevronDown', 20));
      summary.append(chevron);
      target = el('div', 'yp-card__body');
      box.append(summary, target);
      box.open = sectionSpec.open === true;
      const disclosure = animateDisclosure(box, target, summary, {
        onOpen: ({ instant }) => closeOpenSiblings(disclosures, box, { instant }),
      });
      // Search closes the siblings synchronously before it scrolls to a hit.
      box.ypDisclosure = disclosure;
      disclosures.push(disclosure);
    } else if (sectionSpec.titleKey) {
      box.append(el('h4', 'yp-card__title', label(sectionSpec.titleKey)));
    }
    if (sectionSpec.descKey) target.append(el('p', 'yp-card__desc', label(sectionSpec.descKey)));
    for (const spec of sectionSpec.controls || []) append(target, spec);
    if (sectionSpec.showIf) visibility.push({ node: box, spec: sectionSpec });
    root.append(box);
  });

  refresh();
  return {
    root,
    refresh,
    // A pane can be replaced (a custom tab has no refresh hook, so the panel
    // rebuilds it). Detach its draft watchers with it, or every watcher of a
    // discarded pane keeps running on every later edit.
    dispose() {
      disposed = true;
      draftWatchers.length = 0;
      sampleWatchers.length = 0;
      themeWatchers.length = 0;
      offTheme();
    },
  };
}

/** Build a card node for custom renderers. */
export function createSection(title) {
  const box = el('section', 'yp-card');
  if (title) box.append(el('h4', 'yp-card__title', title));
  return box;
}
