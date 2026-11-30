import { field } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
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
    screenshot: field.bool(false),
    screenshotSaveAs: field.enum(SAVE_AS, 'file'),
    hotkeysEnabled: field.bool(true),
    hotkeys: field.record(hotkeyFields()),
  };
}

export function playerTab() {
  const showPlayer = (section) => section.enabled === true;
  const showVolume = (section) => showPlayer(section) && section.volumeEnabled === true;
  const showHotkeys = (section) => showPlayer(section) && section.hotkeysEnabled === true;
  const showScreenshot = (section) => showPlayer(section) && section.screenshot === true;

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
