import pkg from '../../package.json' with { type: 'json' };

/* ------------------------------------------------------------------ */
/* Identity                                                            */
/* ------------------------------------------------------------------ */

export const SCRIPT_NAME = 'YouTube Plus';
export const SCRIPT_VERSION = pkg.version;
export const REPO_URL = 'https://github.com/NemoKing1210/youtube-plus';
export const AUTHOR_HANDLE = 'NemoKing1210';
export const AUTHOR_URL = 'https://github.com/NemoKing1210';

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

export const SETTINGS_KEY = 'yp_settings_v1';
export const SETTINGS_DOCK_KEY = 'yp_settings_dock_v1';
export const SETTINGS_TAB_KEY = 'yp_settings_tab_v1';
export const UPDATES_SEEN_KEY = 'yp_updates_seen_v1';
export const POSITIONS_KEY = 'yp_positions_v1';
export const WATCHED_KEY = 'yp_watched_v1';
export const VOLUME_KEY = 'yp_volume_v1';
export const TRANSLATION_CACHE_KEY = 'yp_translate_cache_v1';

export const TOAST_POSITIONS = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
export const DEFAULT_TOAST_POSITION = 'bottom-center';

/* ------------------------------------------------------------------ */
/* DOM conventions                                                     */
/* ------------------------------------------------------------------ */

/** Marks the root of every element we inject (excluded from DOM scans). */
export const UI_ATTR = 'data-yp-ui';
/** Elements that are ours (never rescanned). */
export const OWN_SELECTOR = `[${UI_ATTR}]`;
/** Set on <html> once the script booted (guards double injection). */
export const ROOT_ATTR = 'data-yp-root';
/** Set on <html> with the detected YouTube theme (light | dark). */
export const THEME_ATTR = 'data-yp-theme';

/* ------------------------------------------------------------------ */
/* Timing / limits                                                     */
/* ------------------------------------------------------------------ */

/** Debounce for DOM mutation rescans. */
export const SCAN_DEBOUNCE_MS = 350;
/** Poll interval for SPA URL changes that bypass the History API hooks. */
export const NAVIGATION_POLL_MS = 500;

/* ------------------------------------------------------------------ */
/* YouTube selectors                                                   */
/*                                                                     */
/* YouTube's DOM changes often. Prefer element names and stable        */
/* attributes; keep every selector used by more than one module here.  */
/* ------------------------------------------------------------------ */

export const SEL = Object.freeze({
  app: 'ytd-app',
  pageManager: '#page-manager',
  masthead: 'ytd-masthead',
  guide: 'ytd-guide-renderer',
  watchMeta: 'ytd-watch-metadata',
  secondaryInner: '#secondary-inner',
  related: '#secondary-inner #related',
  comments: 'ytd-comments#comments',
  commentItem: 'ytd-comment-view-model, ytd-comment-renderer',
  commentAuthor: '#author-text, #author-text a, #author-endpoint',
  commentText: '#content-text, #comment-content',
  commentAuthorBadge: 'ytd-author-comment-badge-renderer',
  player: '#movie_player',
  video: '#movie_player video',
  rightControls: '.ytp-right-controls',
  playerSizeButton: '.ytp-size-button',
  watchFlexy: 'ytd-watch-flexy',
  shortsRoot: 'ytd-shorts',
  shortsActive: 'ytd-reel-video-renderer[is-active], :is(ytd-reel-video-renderer, ytd-reel-video-renderer-cow):has(#shorts-player video)',
  shortsVideo: 'video',
  shortsNext: '#navigation-button-down button',
  shortsActionBar: 'reel-action-bar-view-model',
  watchLike: 'ytd-watch-metadata #actions like-button-view-model',
  watchDislike: 'ytd-watch-metadata #actions dislike-button-view-model',
  feedRichGrid: 'ytd-rich-grid-renderer',
  feedSectionList: 'ytd-section-list-renderer',
  feedContents: '#contents',
  feedCard: 'ytd-rich-item-renderer, ytd-video-renderer, ytd-grid-video-renderer',
  feedAd: 'ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer, ad-slot-renderer',
  feedContinuation: 'ytd-continuation-item-renderer',
});
