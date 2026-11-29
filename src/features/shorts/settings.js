import { field } from '../../core/schema.js';

export function shortsFields() {
  return {
    enabled: field.bool(false),
    autoScroll: field.bool(true),
    scrollDelay: field.int(5, { min: 0, max: 10 }),
    skipLong: field.bool(true),
    maxDuration: field.int(60, { min: 5, max: 600 }),
  };
}

export function shortsSection() {
  const showShorts = (section) => section.enabled === true;
  const showDelay = (section) => showShorts(section) && (section.autoScroll || section.skipLong);
  const showLimit = (section) => showShorts(section) && section.skipLong === true;
  const { scrollDelay, maxDuration } = shortsFields();

  return {
    titleKey: 'shorts.title',
    collapsible: true,
    controls: [
      {
        type: 'switch',
        path: 'enabled',
        labelKey: 'shorts.enabled',
        hintKey: 'shorts.enabledHint',
      },
      {
        type: 'switch',
        path: 'autoScroll',
        labelKey: 'shorts.autoScroll',
        hintKey: 'shorts.autoScrollHint',
        showIf: showShorts,
      },
      {
        type: 'switch',
        path: 'skipLong',
        labelKey: 'shorts.skipLong',
        hintKey: 'shorts.skipLongHint',
        showIf: showShorts,
      },
      {
        type: 'number',
        path: 'scrollDelay',
        labelKey: 'shorts.scrollDelay',
        hintKey: 'shorts.scrollDelayHint',
        min: scrollDelay.min,
        max: scrollDelay.max,
        step: 1,
        showIf: showDelay,
      },
      {
        type: 'number',
        path: 'maxDuration',
        labelKey: 'shorts.maxDuration',
        hintKey: 'shorts.maxDurationHint',
        min: maxDuration.min,
        max: maxDuration.max,
        step: 1,
        showIf: showLimit,
      },
    ].map((control) => ({ ...control, featureId: 'shorts' })),
  };
}
