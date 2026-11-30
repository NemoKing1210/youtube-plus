import { TOAST_POSITIONS } from '../../core/constants.js';
import {
  LOCALE_FLAGS,
  LOCALE_FLAG_AUTO,
  LOCALE_NATIVE_NAMES,
  SUPPORTED_LOCALES,
  t,
} from '../../i18n/index.js';
import { CHANNEL_TABS } from './channel.js';
import { createGeneralPreview } from './settings-preview.js';

function languageOptions() {
  return [
    { value: 'auto', label: `${LOCALE_FLAG_AUTO} ${t('general.languageAuto')}` },
    ...SUPPORTED_LOCALES.map((code) => ({
      value: code,
      label: `${LOCALE_FLAGS[code]} ${LOCALE_NATIVE_NAMES[code]}`,
    })),
  ];
}

/** Literal keys keep `check:i18n` able to see every option. */
function channelTabOptions() {
  return [
    { value: 'default', labelKey: 'general.channelTab.default' },
    { value: 'videos', labelKey: 'general.channelTab.videos' },
    { value: 'shorts', labelKey: 'general.channelTab.shorts' },
    { value: 'playlists', labelKey: 'general.channelTab.playlists' },
    { value: 'streams', labelKey: 'general.channelTab.streams' },
    { value: 'community', labelKey: 'general.channelTab.community' },
    { value: 'about', labelKey: 'general.channelTab.about' },
  ];
}

/** General tab: language, shortcuts, notifications. */
export function generalTab() {
  return {
    id: 'general',
    titleKey: 'general.title',
    icon: 'settings',
    sections: [
      {
        titleKey: 'general.preview',
        descKey: 'general.previewDesc',
        controls: [
          { type: 'custom', render: (ctx) => createGeneralPreview(ctx).node },
        ],
      },
      {
        titleKey: 'general.section',
        descKey: 'general.sectionDesc',
        controls: [
          {
            type: 'select',
            path: 'language',
            labelKey: 'general.language',
            hintKey: 'general.languageHint',
            sampleId: 'language',
            options: () => languageOptions(),
          },
        ],
      },
      {
        titleKey: 'general.sectionChannels',
        descKey: 'general.sectionChannelsDesc',
        controls: [
          {
            type: 'select',
            path: 'channelTab',
            labelKey: 'general.channelTab',
            hintKey: 'general.channelTabHint',
            sampleId: 'channelTab',
            options: channelTabOptions,
          },
        ],
      },
      {
        titleKey: 'general.section.keys',
        descKey: 'general.section.keysDesc',
        controls: [
          {
            type: 'switch',
            path: 'hotkey',
            labelKey: 'general.hotkey',
            hintKey: 'general.hotkeyHint',
            sampleId: 'hotkey',
          },
          {
            type: 'switch',
            path: 'hotkeyHint',
            labelKey: 'general.guideTooltip',
            hintKey: 'general.guideTooltipHint',
            sampleId: 'hotkeyHint',
          },
        ],
      },
      {
        titleKey: 'general.section.toasts',
        descKey: 'general.section.toastsDesc',
        controls: [
          {
            type: 'switch',
            path: 'toastsEnabled',
            labelKey: 'general.toastsEnabled',
            hintKey: 'general.toastsEnabledHint',
            sampleId: 'toastsEnabled',
          },
          {
            type: 'select',
            path: 'toastPosition',
            labelKey: 'general.toastPosition',
            hintKey: 'general.toastPositionHint',
            sampleId: 'toastPosition',
            showIf: (section) => section.toastsEnabled === true,
            options: TOAST_POSITIONS.map((position) => ({
              value: position,
              labelKey: `general.toastPosition.${position}`,
            })),
          },
          {
            type: 'number',
            path: 'toastDuration',
            labelKey: 'general.toastDuration',
            hintKey: 'general.toastDurationHint',
            sampleId: 'toastDuration',
            min: 0,
            max: 120,
            step: 1,
            showIf: (section) => section.toastsEnabled === true,
          },
        ],
      },
    ],
  };
}
