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
const TIMED_MIN_LIKES = { min: 0, max: 100000 };
const HEATMAP_LIMIT = { min: 0, max: 100 };
export const TIMESTAMP_LIMIT = { min: 0, max: 20 };
export const TIMESTAMP_SORTS = ['likes', 'newest', 'oldest', 'replies', 'author'];
const TIMESTAMP_SORT_OPTIONS = [
  { value: 'likes', labelKey: 'commentKit.likes' },
  { value: 'newest', labelKey: 'commentKit.newest' },
  { value: 'oldest', labelKey: 'commentKit.oldest' },
  { value: 'replies', labelKey: 'commentKit.replies' },
  { value: 'author', labelKey: 'commentKit.author' },
];
export const TIMED_OPACITY = { min: 20, max: 100, step: 5 };

/** How comment records are fetched: the page's own list or YouTube's API. */
export const SOURCE_MODES = [
  { value: 'auto', labelKey: 'commentKit.sourceAuto' },
  { value: 'native', labelKey: 'commentKit.sourceNative' },
  { value: 'api', labelKey: 'commentKit.sourceApi' },
];

/**
 * Timed comment cards follow the same switches in windowed and fullscreen
 * playback; there is no separate fullscreen preference.
 */
export function timedOverlayEnabled(settings) {
  return settings.timedOverlay === true;
}

/** Rest opacity of a player card as a 0–1 number; hover/focus raises it to 1. */
export function timedOpacityFor(settings) {
  const value = Number(settings?.timedOpacity);
  if (!Number.isFinite(value)) return 1;
  return Math.min(TIMED_OPACITY.max, Math.max(TIMED_OPACITY.min, value)) / 100;
}

/** Whether a hovered or focused card should stay instead of following playback. */
export function timedCardHeld(settings) {
  return timedOverlayEnabled(settings) && settings.timedKeepOnHover === true;
}

/** Whether the player cards should render in the current fullscreen state. */
export function timedCardsVisible(settings, fullscreen = false) {
  return timedOverlayEnabled(settings)
    && !(fullscreen && settings.timedHideFullscreen === true);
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
    source: field.enum(SOURCE_MODES.map(({ value }) => value), 'auto'),
    cache: field.bool(true),
    pageSize: field.int(50, { min: 10, max: 200 }),
    includeReplies: field.bool(true),
    likeAccent: field.bool(false),
    timedOverlay: field.bool(true),
    timedPosition: field.enum(TIMED_POSITIONS.map(({ value }) => value), 'top-right'),
    timedDuration: field.int(5, TIMED_DURATION),
    timedLimit: field.int(2, TIMED_LIMIT),
    timedMinLikes: field.int(0, TIMED_MIN_LIKES),
    timedOpacity: field.int(100, { min: TIMED_OPACITY.min, max: TIMED_OPACITY.max }),
    timedKeepOnHover: field.bool(true),
    timedHideFullscreen: field.bool(false),
    timedAnimation: field.bool(true),
    hideFutureTimedComments: field.bool(true),
    timestampLimit: field.int(2, TIMESTAMP_LIMIT),
    timestampSort: field.enum(TIMESTAMP_SORTS, 'likes'),
    heatmap: field.bool(true),
    heatmapLimit: field.int(0, HEATMAP_LIMIT),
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
          { type: 'select', path: 'source', labelKey: 'commentKit.source',
            hintKey: 'commentKit.sourceHint', sampleId: 'source', options: SOURCE_MODES },
          { type: 'switch', path: 'cache', labelKey: 'commentKit.cache',
            hintKey: 'commentKit.cacheHint', sampleId: 'cache' },
          { type: 'switch', path: 'includeReplies', labelKey: 'commentKit.includeReplies',
            hintKey: 'commentKit.includeRepliesHint', sampleId: 'includeReplies' },
          { type: 'switch', path: 'likeAccent', labelKey: 'commentKit.likeAccent',
            hintKey: 'commentKit.likeAccentHint', sampleId: 'likeAccent' },
          { type: 'switch', path: 'hideFutureTimedComments', labelKey: 'commentKit.hideFutureTimedComments',
            hintKey: 'commentKit.hideFutureTimedCommentsHint', sampleId: 'hideFutureTimedComments' },
          { type: 'number', path: 'timestampLimit', labelKey: 'commentKit.timestampLimit',
            hintKey: 'commentKit.timestampLimitHint', sampleId: 'timestampLimit', ...TIMESTAMP_LIMIT },
          { type: 'select', path: 'timestampSort', labelKey: 'commentKit.timestampSort',
            hintKey: 'commentKit.timestampSortHint', sampleId: 'timestampSort', options: TIMESTAMP_SORT_OPTIONS },
          { type: 'switch', path: 'heatmap', labelKey: 'commentKit.heatmap',
            hintKey: 'commentKit.heatmapHint', sampleId: 'heatmap' },
          { type: 'number', path: 'heatmapLimit', labelKey: 'commentKit.heatmapLimit',
            hintKey: 'commentKit.heatmapLimitHint', sampleId: 'heatmapLimit',
            showIf: (section) => section.heatmap === true, ...HEATMAP_LIMIT },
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
          { type: 'number', path: 'timedMinLikes', labelKey: 'commentKit.timedMinLikes',
            hintKey: 'commentKit.timedMinLikesHint', sampleId: 'timedMinLikes',
            showIf: overlayEnabled, ...TIMED_MIN_LIKES },
          { type: 'number', path: 'timedOpacity', labelKey: 'commentKit.timedOpacity',
            hintKey: 'commentKit.timedOpacityHint', sampleId: 'timedOpacity',
            showIf: overlayEnabled, min: TIMED_OPACITY.min, max: TIMED_OPACITY.max, step: TIMED_OPACITY.step },
          { type: 'switch', path: 'timedKeepOnHover', labelKey: 'commentKit.timedKeepOnHover',
            hintKey: 'commentKit.timedKeepOnHoverHint', sampleId: 'timedKeepOnHover', showIf: overlayEnabled },
          { type: 'switch', path: 'timedAnimation', labelKey: 'commentKit.timedAnimation',
            hintKey: 'commentKit.timedAnimationHint', sampleId: 'timedAnimation', showIf: overlayEnabled },
          { type: 'switch', path: 'timedHideFullscreen', labelKey: 'commentKit.timedHideFullscreen',
            hintKey: 'commentKit.timedHideFullscreenHint', sampleId: 'timedHideFullscreen', showIf: overlayEnabled },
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
