import { field } from '../../core/schema.js';

export const DEFAULT_LOAD_TARGET = 1000;
export const PANEL_HEIGHT = { min: 280, max: 1200, step: 20 };

export const COMMENT_TABS = [
  { id: 'comments', labelKey: 'commentKit.searchTab' },
  { id: 'timed', labelKey: 'commentKit.timedTab' },
  { id: 'transcript', labelKey: 'commentKit.transcript' },
];

const HEIGHT_MODES = [
  { value: 'auto', labelKey: 'commentKit.heightAuto' },
  { value: 'manual', labelKey: 'commentKit.heightManual' },
];

const THEMES = [
  { value: 'auto', labelKey: 'commentKit.themeAuto' },
  { value: 'light', labelKey: 'commentKit.themeLight' },
  { value: 'dark', labelKey: 'commentKit.themeDark' },
];

const TIMED_POSITIONS = [
  { value: 'top-right', labelKey: 'commentKit.timedTopRight' },
  { value: 'top-left', labelKey: 'commentKit.timedTopLeft' },
  { value: 'bottom-right', labelKey: 'commentKit.timedBottomRight' },
  { value: 'bottom-left', labelKey: 'commentKit.timedBottomLeft' },
];
const TIMED_DURATION = { min: 2, max: 20 };
const TIMED_LIMIT = { min: 1, max: 4 };

export function timedOverlayEnabled(settings, fullscreen) {
  return settings.timedOverlay && (fullscreen ? settings.fullscreenTimedComments : settings.timedComments);
}

export function commentKitFields() {
  return {
    enabled: field.bool(false),
    openByDefault: field.bool(true),
    pinned: field.bool(false),
    theme: field.enum(THEMES.map(({ value }) => value), 'auto'),
    heightMode: field.enum(HEIGHT_MODES.map(({ value }) => value), 'auto'),
    panelHeight: field.int(560, PANEL_HEIGHT),
    defaultTab: field.enum(COMMENT_TABS.map(({ id }) => id), 'comments'),
    loadTarget: field.int(DEFAULT_LOAD_TARGET, { min: 0, max: 2000 }),
    cache: field.bool(true),
    pageSize: field.int(50, { min: 10, max: 200 }),
    includeReplies: field.bool(true),
    timedOverlay: field.bool(true),
    timedComments: field.bool(true),
    fullscreenTimedComments: field.bool(false),
    timedPosition: field.enum(TIMED_POSITIONS.map(({ value }) => value), 'top-right'),
    timedDuration: field.int(5, TIMED_DURATION),
    timedLimit: field.int(2, TIMED_LIMIT),
    timedAnimation: field.bool(true),
    hideFutureTimedComments: field.bool(true),
    heatmap: field.bool(true),
    transcripts: field.bool(true),
  };
}

export function commentKitTab() {
  const enabled = (section) => section.enabled === true;
  const overlayEnabled = (section) => section.timedOverlay === true;
  return {
    id: 'commentKit',
    titleKey: 'commentKit.title',
    icon: 'search',
    sections: [
      {
        titleKey: 'commentKit.panel',
        controls: [
          { type: 'switch', path: 'enabled', labelKey: 'commentKit.enabled', hintKey: 'commentKit.enabledHint' },
          { type: 'switch', path: 'openByDefault', labelKey: 'commentKit.openByDefault',
            hintKey: 'commentKit.openByDefaultHint', showIf: enabled },
          { type: 'switch', path: 'pinned', labelKey: 'commentKit.pinned',
            hintKey: 'commentKit.pinnedHint', showIf: enabled },
          { type: 'select', path: 'theme', labelKey: 'commentKit.theme', showIf: enabled, options: THEMES },
          { type: 'select', path: 'heightMode', labelKey: 'commentKit.heightMode',
            showIf: (section) => enabled(section) && section.pinned !== true, options: HEIGHT_MODES },
          { type: 'number', path: 'panelHeight', labelKey: 'commentKit.panelHeight',
            showIf: (section) => enabled(section) && section.pinned !== true && section.heightMode === 'manual',
            ...PANEL_HEIGHT },
          { type: 'select', path: 'defaultTab', labelKey: 'commentKit.defaultTab', showIf: enabled,
            options: COMMENT_TABS.map(({ id, labelKey }) => ({ value: id, labelKey })) },
          { type: 'number', path: 'pageSize', labelKey: 'commentKit.pageSize', showIf: enabled, min: 10, max: 200 },
        ],
      },
      {
        titleKey: 'commentKit.comments',
        showIf: enabled,
        controls: [
          { type: 'number', path: 'loadTarget', labelKey: 'commentKit.loadTarget', hintKey: 'commentKit.loadTargetHint',
            min: 0, max: 2000 },
          { type: 'switch', path: 'cache', labelKey: 'commentKit.cache', hintKey: 'commentKit.cacheHint' },
          { type: 'switch', path: 'includeReplies', labelKey: 'commentKit.includeReplies' },
          { type: 'switch', path: 'hideFutureTimedComments', labelKey: 'commentKit.hideFutureTimedComments' },
          { type: 'switch', path: 'heatmap', labelKey: 'commentKit.heatmap' },
        ],
      },
      {
        titleKey: 'commentKit.playerComments',
        showIf: enabled,
        controls: [
          { type: 'switch', path: 'timedOverlay', labelKey: 'commentKit.timedOverlay' },
          { type: 'switch', path: 'timedComments', labelKey: 'commentKit.timedNormal', showIf: overlayEnabled },
          { type: 'switch', path: 'fullscreenTimedComments', labelKey: 'commentKit.fullscreenTimedComments',
            showIf: overlayEnabled },
          { type: 'select', path: 'timedPosition', labelKey: 'commentKit.timedPosition',
            showIf: overlayEnabled, options: TIMED_POSITIONS },
          { type: 'number', path: 'timedDuration', labelKey: 'commentKit.timedDuration',
            showIf: overlayEnabled, ...TIMED_DURATION },
          { type: 'number', path: 'timedLimit', labelKey: 'commentKit.timedLimit',
            showIf: overlayEnabled, ...TIMED_LIMIT },
          { type: 'switch', path: 'timedAnimation', labelKey: 'commentKit.timedAnimation', showIf: overlayEnabled },
        ],
      },
      {
        titleKey: 'commentKit.sources',
        showIf: enabled,
        controls: [
          { type: 'switch', path: 'transcripts', labelKey: 'commentKit.transcript' },
        ],
      },
    ],
  };
}
