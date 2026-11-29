import { field } from '../../core/schema.js';
import { createCommentsPreview } from './settings-preview.js';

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

/**
 * Timed comment cards follow the same switches in windowed and fullscreen
 * playback; there is no separate fullscreen preference.
 */
export function timedOverlayEnabled(settings) {
  return settings.timedOverlay === true;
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
        titleKey: 'commentKit.preview',
        descKey: 'commentKit.previewDesc',
        controls: [
          { type: 'custom', render: (ctx) => createCommentsPreview(ctx).node },
        ],
      },
      {
        titleKey: 'commentKit.panel',
        descKey: 'commentKit.panelDesc',
        controls: [
          { type: 'switch', path: 'enabled', labelKey: 'commentKit.enabled',
            hintKey: 'commentKit.enabledHint', sampleId: 'enabled' },
          { type: 'switch', path: 'openByDefault', labelKey: 'commentKit.openByDefault',
            hintKey: 'commentKit.openByDefaultHint', sampleId: 'openByDefault', showIf: enabled },
          { type: 'switch', path: 'pinned', labelKey: 'commentKit.pinned',
            hintKey: 'commentKit.pinnedHint', sampleId: 'pinned', showIf: enabled },
          { type: 'select', path: 'theme', labelKey: 'commentKit.theme',
            hintKey: 'commentKit.themeHint', sampleId: 'theme', showIf: enabled, options: THEMES },
          { type: 'select', path: 'heightMode', labelKey: 'commentKit.heightMode',
            hintKey: 'commentKit.heightModeHint', sampleId: 'heightMode',
            showIf: (section) => enabled(section) && section.pinned !== true, options: HEIGHT_MODES },
          { type: 'number', path: 'panelHeight', labelKey: 'commentKit.panelHeight',
            hintKey: 'commentKit.panelHeightHint', sampleId: 'panelHeight',
            showIf: (section) => enabled(section) && section.pinned !== true && section.heightMode === 'manual',
            ...PANEL_HEIGHT },
          { type: 'select', path: 'defaultTab', labelKey: 'commentKit.defaultTab',
            hintKey: 'commentKit.defaultTabHint', sampleId: 'defaultTab', showIf: enabled,
            options: COMMENT_TABS.map(({ id, labelKey }) => ({ value: id, labelKey })) },
          { type: 'number', path: 'pageSize', labelKey: 'commentKit.pageSize',
            hintKey: 'commentKit.pageSizeHint', sampleId: 'pageSize', showIf: enabled, min: 10, max: 200 },
        ],
      },
      {
        titleKey: 'commentKit.comments',
        descKey: 'commentKit.commentsDesc',
        showIf: enabled,
        controls: [
          { type: 'number', path: 'loadTarget', labelKey: 'commentKit.loadTarget',
            hintKey: 'commentKit.loadTargetHint', sampleId: 'loadTarget', min: 0, max: 2000 },
          { type: 'switch', path: 'cache', labelKey: 'commentKit.cache',
            hintKey: 'commentKit.cacheHint', sampleId: 'cache' },
          { type: 'switch', path: 'includeReplies', labelKey: 'commentKit.includeReplies',
            hintKey: 'commentKit.includeRepliesHint', sampleId: 'includeReplies' },
          { type: 'switch', path: 'hideFutureTimedComments', labelKey: 'commentKit.hideFutureTimedComments',
            hintKey: 'commentKit.hideFutureTimedCommentsHint', sampleId: 'hideFutureTimedComments' },
          { type: 'switch', path: 'heatmap', labelKey: 'commentKit.heatmap',
            hintKey: 'commentKit.heatmapHint', sampleId: 'heatmap' },
        ],
      },
      {
        titleKey: 'commentKit.playerComments',
        descKey: 'commentKit.playerCommentsDesc',
        showIf: enabled,
        controls: [
          { type: 'switch', path: 'timedOverlay', labelKey: 'commentKit.timedOverlay',
            hintKey: 'commentKit.timedOverlayHint', sampleId: 'timedOverlay' },
          { type: 'select', path: 'timedPosition', labelKey: 'commentKit.timedPosition',
            hintKey: 'commentKit.timedPositionHint', sampleId: 'timedPosition',
            showIf: overlayEnabled, options: TIMED_POSITIONS },
          { type: 'number', path: 'timedDuration', labelKey: 'commentKit.timedDuration',
            hintKey: 'commentKit.timedDurationHint', sampleId: 'timedDuration',
            showIf: overlayEnabled, ...TIMED_DURATION },
          { type: 'number', path: 'timedLimit', labelKey: 'commentKit.timedLimit',
            hintKey: 'commentKit.timedLimitHint', sampleId: 'timedLimit',
            showIf: overlayEnabled, ...TIMED_LIMIT },
          { type: 'switch', path: 'timedAnimation', labelKey: 'commentKit.timedAnimation',
            hintKey: 'commentKit.timedAnimationHint', sampleId: 'timedAnimation', showIf: overlayEnabled },
        ],
      },
      {
        titleKey: 'commentKit.sources',
        descKey: 'commentKit.sourcesDesc',
        showIf: enabled,
        controls: [
          { type: 'switch', path: 'transcripts', labelKey: 'commentKit.transcript',
            hintKey: 'commentKit.transcriptHint', sampleId: 'transcripts' },
        ],
      },
    ],
  };
}
