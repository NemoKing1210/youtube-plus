import { field } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
import {
  ACCENT_PRESETS,
  BACKGROUND_MODES,
  DEFAULT_ACCENT,
  FONT_MODES,
  THEMES,
} from './config.js';
import { NIGHT_MAX, NIGHT_SCHEDULES } from './night.js';
import { createAppearancePreview } from './settings-preview.js';

/** Settings schema of the Appearance section. */
export function appearanceFields() {
  return {
    enabled: field.bool(true),
    theme: field.enum(THEMES, 'auto'),
    accent: field.color(DEFAULT_ACCENT),
    background: field.enum(BACKGROUND_MODES, 'theme'),
    backgroundCustom: field.color('#181818'),
    font: field.enum(FONT_MODES, 'default'),
    fontCustom: field.string('', { maxLength: 120 }),
    siteFont: field.bool(false),
    siteSkin: field.bool(false),
    glass: field.bool(false),
    reduceMotion: field.bool(false),
    // Night mode is a display-level overlay: a black dim and a warm filter,
    // optionally limited to a schedule.
    dim: field.int(0, { min: 0, max: NIGHT_MAX }),
    blueLight: field.int(0, { min: 0, max: NIGHT_MAX }),
    nightSchedule: field.enum(NIGHT_SCHEDULES, 'off'),
    nightFrom: field.time('22:00'),
    nightTo: field.time('07:00'),
  };
}

/** Number of choices that differ from the neutral defaults. */
export function appearanceBadge(draft) {
  const cfg = draft?.appearance;
  if (!cfg) return '';
  if (!cfg.enabled) return t('common.off');
  const active = [
    cfg.theme !== 'auto',
    cfg.accent !== DEFAULT_ACCENT,
    cfg.background !== 'theme',
    cfg.font !== 'default',
    cfg.siteSkin,
    cfg.glass,
    cfg.reduceMotion,
    cfg.dim > 0,
    cfg.blueLight > 0,
    cfg.nightSchedule !== 'off',
  ].filter(Boolean).length;
  return active ? String(active) : '';
}

const accentPresets = ACCENT_PRESETS.map((preset) => ({
  value: preset.color,
  labelKey: `appearance.preset.${preset.id}`,
}));

const whenEnabled = (section) => section.enabled === true;
const whenCustomBackground = (section) => section.enabled && section.background === 'custom';
const whenCustomFont = (section) => section.enabled && section.font === 'custom';
const whenSiteSkin = (section) => section.enabled && section.siteSkin;
const whenNightWindow = (section) => section.enabled && section.nightSchedule === 'fixed';

/** Literal keys keep `check:i18n` able to see every option. */
const scheduleOptions = () => [
  { value: 'off', labelKey: 'appearance.nightSchedule.off' },
  { value: 'system', labelKey: 'appearance.nightSchedule.system' },
  { value: 'fixed', labelKey: 'appearance.nightSchedule.fixed' },
];

/** Appearance tab: preview, theme, colours, typography and effects. */
export function appearanceTab() {
  return {
    id: 'appearance',
    titleKey: 'appearance.title',
    icon: 'palette',
    badge: appearanceBadge,
    // The rail is narrow: a dot plus the tooltip, and the count in the tab head.
    railBadge: false,
    navBadge: appearanceBadge,
    sections: [
      {
        titleKey: 'appearance.preview',
        descKey: 'appearance.previewDesc',
        controls: [{ type: 'custom', render: (ctx) => createAppearancePreview(ctx).node }],
      },
      {
        titleKey: 'appearance.sectionTheme',
        descKey: 'appearance.sectionThemeDesc',
        controls: [
          {
            type: 'switch',
            path: 'enabled',
            labelKey: 'appearance.enabled',
            hintKey: 'appearance.enabledHint',
            sampleId: 'enabled',
          },
          {
            type: 'select',
            path: 'theme',
            labelKey: 'appearance.theme',
            hintKey: 'appearance.themeHint',
            sampleId: 'theme',
            options: THEMES.map((value) => ({ value, labelKey: `appearance.theme.${value}` })),
            showIf: whenEnabled,
          },
          {
            type: 'switch',
            path: 'siteSkin',
            labelKey: 'appearance.siteSkin',
            hintKey: 'appearance.siteSkinHint',
            sampleId: 'siteSkin',
            showIf: whenEnabled,
          },
        ],
      },
      {
        titleKey: 'appearance.sectionColors',
        descKey: 'appearance.sectionColorsDesc',
        controls: [
          {
            type: 'color',
            path: 'accent',
            labelKey: 'appearance.accent',
            hintKey: 'appearance.accentHint',
            sampleId: 'accent',
            presets: accentPresets,
            showIf: whenEnabled,
          },
          {
            type: 'select',
            path: 'background',
            labelKey: 'appearance.background',
            hintKey: 'appearance.backgroundHint',
            sampleId: 'background',
            options: BACKGROUND_MODES.map((value) => ({
              value,
              labelKey: `appearance.background.${value}`,
            })),
            showIf: whenEnabled,
          },
          {
            type: 'color',
            path: 'backgroundCustom',
            labelKey: 'appearance.backgroundCustom',
            hintKey: 'appearance.backgroundCustomHint',
            sampleId: 'backgroundCustom',
            showIf: whenCustomBackground,
          },
          {
            type: 'hint',
            textKey: 'appearance.skinHint',
            showIf: (section) =>
              section.enabled &&
              !section.siteSkin &&
              (section.accent !== DEFAULT_ACCENT || section.background !== 'theme'),
          },
        ],
      },
      {
        titleKey: 'appearance.sectionType',
        descKey: 'appearance.sectionTypeDesc',
        controls: [
          {
            type: 'select',
            path: 'font',
            labelKey: 'appearance.font',
            hintKey: 'appearance.fontHint',
            sampleId: 'font',
            options: FONT_MODES.map((value) => ({ value, labelKey: `appearance.font.${value}` })),
            showIf: whenEnabled,
          },
          {
            type: 'text',
            path: 'fontCustom',
            labelKey: 'appearance.fontCustom',
            hintKey: 'appearance.fontCustomHint',
            sampleId: 'fontCustom',
            placeholder: "'Noto Sans', Arial, sans-serif",
            showIf: whenCustomFont,
          },
          {
            type: 'switch',
            path: 'siteFont',
            labelKey: 'appearance.siteFont',
            hintKey: 'appearance.siteFontHint',
            sampleId: 'siteFont',
            showIf: whenSiteSkin,
          },
        ],
      },
      {
        titleKey: 'appearance.sectionEffects',
        descKey: 'appearance.sectionEffectsDesc',
        controls: [
          {
            type: 'switch',
            path: 'glass',
            labelKey: 'appearance.glass',
            hintKey: 'appearance.glassHint',
            sampleId: 'glass',
            showIf: whenEnabled,
          },
          {
            type: 'switch',
            path: 'reduceMotion',
            labelKey: 'appearance.reduceMotion',
            hintKey: 'appearance.reduceMotionHint',
            sampleId: 'reduceMotion',
            showIf: whenEnabled,
          },
        ],
      },
      {
        titleKey: 'appearance.sectionNight',
        descKey: 'appearance.sectionNightDesc',
        controls: [
          {
            type: 'range',
            path: 'dim',
            labelKey: 'appearance.dim',
            hintKey: 'appearance.dimHint',
            sampleId: 'dim',
            min: 0,
            max: NIGHT_MAX,
            step: 5,
            suffix: '%',
            showIf: whenEnabled,
          },
          {
            type: 'range',
            path: 'blueLight',
            labelKey: 'appearance.blueLight',
            hintKey: 'appearance.blueLightHint',
            sampleId: 'blueLight',
            min: 0,
            max: NIGHT_MAX,
            step: 5,
            suffix: '%',
            showIf: whenEnabled,
          },
          {
            type: 'select',
            path: 'nightSchedule',
            labelKey: 'appearance.nightSchedule',
            hintKey: 'appearance.nightScheduleHint',
            sampleId: 'nightSchedule',
            options: scheduleOptions,
            showIf: whenEnabled,
          },
          {
            type: 'time',
            path: 'nightFrom',
            labelKey: 'appearance.nightFrom',
            hintKey: 'appearance.nightFromHint',
            sampleId: 'nightFrom',
            showIf: whenNightWindow,
          },
          {
            type: 'time',
            path: 'nightTo',
            labelKey: 'appearance.nightTo',
            hintKey: 'appearance.nightToHint',
            sampleId: 'nightTo',
            showIf: whenNightWindow,
          },
          {
            type: 'hint',
            textKey: 'appearance.nightWindowHint',
            showIf: whenNightWindow,
          },
        ],
      },
    ],
  };
}
