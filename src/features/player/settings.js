import { field } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
import { EXTRA_BUTTONS } from './buttons-spec.js';
import { FILTER_PRESET_IDS, FILTER_RANGES } from './filters.js';
import { ACTIONS, actionLabelKey, hotkeyFields } from './keymap.js';
import { createHotkeyConflicts, resetHotkeys } from './keymap-ui.js';
import { qualityLabel } from './labels.js';
import { createPlayerPreview } from './settings-preview.js';

export const SPEEDS = ['0.25', '0.5', '0.75', '1', '1.25', '1.5', '1.75', '2'];
export const QUALITIES = ['auto', '4320', '2160', '1440', '1080', '720', '480', '360', '240', '144'];
export const SAVE_AS = ['file', 'clipboard'];

export function playerFields() {
  return {
    enabled: field.bool(true),
    speed: field.enum(SPEEDS, '1'),
    quality: field.enum(QUALITIES, 'auto'),
    volumeEnabled: field.bool(false),
    volume: field.int(70, { min: 0, max: 100 }),
    rememberVolume: field.bool(true),
    loop: field.bool(false),
    resume: field.bool(false),
    pip: field.bool(true),
    btnSeekBack: field.bool(true),
    btnSeekForward: field.bool(true),
    btnSpeedDown: field.bool(true),
    btnSpeedUp: field.bool(true),
    btnCopyUrl: field.bool(true),
    btnCopyId: field.bool(true),
    btnTranscript: field.bool(false),
    btnStats: field.bool(false),
    screenshot: field.bool(false),
    screenshotSaveAs: field.enum(SAVE_AS, 'file'),
    filtersEnabled: field.bool(false),
    filterPreset: field.enum(FILTER_PRESET_IDS, 'normal'),
    brightness: field.int(FILTER_RANGES.brightness.default, FILTER_RANGES.brightness),
    contrast: field.int(FILTER_RANGES.contrast.default, FILTER_RANGES.contrast),
    saturation: field.int(FILTER_RANGES.saturation.default, FILTER_RANGES.saturation),
    hue: field.int(FILTER_RANGES.hue.default, FILTER_RANGES.hue),
    theater: field.bool(false),
    cinema: field.bool(false),
    cinemaAuto: field.bool(true),
    fitToWindow: field.bool(true),
    hotkeysEnabled: field.bool(true),
    hotkeys: field.record(hotkeyFields()),
  };
}

export function playerTab() {
  const showPlayer = (section) => section.enabled === true;
  const showVolume = (section) => showPlayer(section) && section.volumeEnabled === true;
  const showHotkeys = (section) => showPlayer(section) && section.hotkeysEnabled === true;
  const showScreenshot = (section) => showPlayer(section) && section.screenshot === true;
  const showFilters = (section) => showPlayer(section) && section.filtersEnabled === true;
  const showCustom = (section) => showFilters(section) && section.filterPreset === 'custom';
  const showCinema = (section) => showPlayer(section) && section.cinema === true;

  return {
    id: 'player',
    titleKey: 'player.title',
    icon: 'play',
    sections: [
      {
        titleKey: 'player.preview',
        descKey: 'player.previewDesc',
        controls: [
          { type: 'custom', render: (ctx) => createPlayerPreview(ctx).node },
        ],
      },
      {
        titleKey: 'player.section',
        descKey: 'player.sectionDesc',
        controls: [
          {
            type: 'switch',
            path: 'enabled',
            labelKey: 'player.enabled',
            hintKey: 'player.enabledHint',
            sampleId: 'enabled',
          },
          {
            type: 'select',
            path: 'speed',
            labelKey: 'player.speed',
            hintKey: 'player.speedHint',
            sampleId: 'speed',
            showIf: showPlayer,
            options: SPEEDS.map((value) => ({ value, label: `${value}×` })),
          },
          {
            type: 'select',
            path: 'quality',
            labelKey: 'player.quality',
            hintKey: 'player.qualityHint',
            sampleId: 'quality',
            showIf: showPlayer,
            options: () => QUALITIES.map((value) => ({ value, label: qualityLabel(value) })),
          },
        ],
      },
      {
        titleKey: 'player.section.sound',
        descKey: 'player.section.soundDesc',
        showIf: showPlayer,
        controls: [
          {
            type: 'switch',
            path: 'volumeEnabled',
            labelKey: 'player.volumeEnabled',
            hintKey: 'player.volumeEnabledHint',
            sampleId: 'volumeEnabled',
          },
          {
            type: 'number',
            path: 'volume',
            labelKey: 'player.volume',
            hintKey: 'player.volumeHint',
            sampleId: 'volume',
            min: 0,
            max: 100,
            step: 1,
            showIf: showVolume,
          },
          {
            type: 'switch',
            path: 'rememberVolume',
            labelKey: 'player.rememberVolume',
            hintKey: 'player.rememberVolumeHint',
            sampleId: 'rememberVolume',
            showIf: showVolume,
          },
        ],
      },
      {
        titleKey: 'player.section.behavior',
        descKey: 'player.section.behaviorDesc',
        showIf: showPlayer,
        controls: [
          {
            type: 'switch',
            path: 'loop',
            labelKey: 'player.loop',
            hintKey: 'player.loopHint',
            sampleId: 'loop',
          },
          {
            type: 'switch',
            path: 'resume',
            labelKey: 'player.resume',
            hintKey: 'player.resumeHint',
            sampleId: 'resume',
          },
          {
            type: 'switch',
            path: 'pip',
            labelKey: 'player.pip',
            hintKey: 'player.pipHint',
            sampleId: 'pip',
          },
        ],
      },
      {
        titleKey: 'player.section.capture',
        descKey: 'player.section.captureDesc',
        collapsible: true,
        showIf: showPlayer,
        controls: [
          {
            type: 'switch',
            path: 'screenshot',
            labelKey: 'player.screenshot',
            hintKey: 'player.screenshotHint',
            sampleId: 'screenshot',
          },
          {
            type: 'select',
            path: 'screenshotSaveAs',
            labelKey: 'player.screenshotSaveAs',
            hintKey: 'player.screenshotSaveAsHint',
            sampleId: 'screenshotSaveAs',
            showIf: showScreenshot,
            options: () => [
              { value: 'file', label: t('player.screenshotSaveAsFile') },
              { value: 'clipboard', label: t('player.screenshotSaveAsClipboard') },
            ],
          },
        ],
      },
      {
        titleKey: 'player.section.picture',
        descKey: 'player.section.pictureDesc',
        collapsible: true,
        showIf: showPlayer,
        controls: [
          {
            type: 'switch',
            path: 'filtersEnabled',
            labelKey: 'player.filtersEnabled',
            hintKey: 'player.filtersEnabledHint',
            sampleId: 'filtersEnabled',
          },
          {
            type: 'select',
            path: 'filterPreset',
            labelKey: 'player.filterPreset',
            hintKey: 'player.filterPresetHint',
            sampleId: 'filterPreset',
            showIf: showFilters,
            options: () => FILTER_PRESET_IDS.map((id) => ({
              value: id,
              label: t(`player.filterPreset.${id}`),
            })),
          },
          {
            type: 'range',
            path: 'brightness',
            labelKey: 'player.brightness',
            hintKey: 'player.brightnessHint',
            sampleId: 'brightness',
            min: FILTER_RANGES.brightness.min,
            max: FILTER_RANGES.brightness.max,
            step: 1,
            suffix: '%',
            showIf: showCustom,
          },
          {
            type: 'range',
            path: 'contrast',
            labelKey: 'player.contrast',
            hintKey: 'player.contrastHint',
            sampleId: 'contrast',
            min: FILTER_RANGES.contrast.min,
            max: FILTER_RANGES.contrast.max,
            step: 1,
            suffix: '%',
            showIf: showCustom,
          },
          {
            type: 'range',
            path: 'saturation',
            labelKey: 'player.saturation',
            hintKey: 'player.saturationHint',
            sampleId: 'saturation',
            min: FILTER_RANGES.saturation.min,
            max: FILTER_RANGES.saturation.max,
            step: 1,
            suffix: '%',
            showIf: showCustom,
          },
          {
            type: 'range',
            path: 'hue',
            labelKey: 'player.hue',
            hintKey: 'player.hueHint',
            sampleId: 'hue',
            min: FILTER_RANGES.hue.min,
            max: FILTER_RANGES.hue.max,
            step: 1,
            suffix: '°',
            showIf: showCustom,
          },
        ],
      },
      {
        titleKey: 'player.section.viewing',
        descKey: 'player.section.viewingDesc',
        collapsible: true,
        showIf: showPlayer,
        controls: [
          {
            type: 'switch',
            path: 'theater',
            labelKey: 'player.theater',
            hintKey: 'player.theaterHint',
            sampleId: 'theater',
          },
          {
            type: 'switch',
            path: 'cinema',
            labelKey: 'player.cinema',
            hintKey: 'player.cinemaHint',
            sampleId: 'cinema',
          },
          {
            type: 'switch',
            path: 'cinemaAuto',
            labelKey: 'player.cinemaAuto',
            hintKey: 'player.cinemaAutoHint',
            sampleId: 'cinemaAuto',
            showIf: showCinema,
          },
          {
            type: 'switch',
            path: 'fitToWindow',
            labelKey: 'player.fitToWindow',
            hintKey: 'player.fitToWindowHint',
            sampleId: 'fitToWindow',
          },
        ],
      },
      {
        titleKey: 'player.section.buttons',
        descKey: 'player.section.buttonsDesc',
        collapsible: true,
        showIf: showPlayer,
        controls: EXTRA_BUTTONS.map((button) => ({
          type: 'switch',
          path: button.field,
          labelKey: button.labelKey,
          hintKey: button.hintKey,
          sampleId: button.field,
        })),
      },
      {
        titleKey: 'player.section.keys',
        descKey: 'player.section.keysDesc',
        collapsible: true,
        showIf: showPlayer,
        controls: [
          {
            type: 'switch',
            path: 'hotkeysEnabled',
            labelKey: 'player.hotkey.enabled',
            hintKey: 'player.hotkey.enabledHint',
            sampleId: 'hotkeysEnabled',
          },
          { type: 'hint', textKey: 'player.hotkey.browserHint', showIf: showHotkeys },
          ...ACTIONS.map((action) => ({
            type: 'shortcut',
            path: `hotkeys.${action.id}`,
            labelKey: actionLabelKey(action.id),
            sampleId: `hotkeys.${action.id}`,
            showIf: showHotkeys,
          })),
          {
            type: 'custom',
            render: (ctx) => createHotkeyConflicts(ctx),
            showIf: showHotkeys,
          },
          {
            type: 'button',
            labelKey: 'player.hotkey.reset',
            variant: 'ghost',
            showIf: showHotkeys,
            onClick: resetHotkeys,
          },
        ],
      },
    ],
  };
}
