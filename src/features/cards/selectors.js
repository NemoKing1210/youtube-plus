/**
 * Selectors shared by the card stylesheet and the card scans. They live in
 * their own module so the preview code can use them without pulling in the
 * settings-dependent stylesheet.
 */

/** One selector list for every element that renders a video card. */
export const CARD_ROOTS = [
  'ytd-rich-item-renderer',
  'ytd-video-renderer',
  'ytd-grid-video-renderer',
  'ytd-compact-video-renderer',
  'ytd-playlist-video-renderer',
  'yt-lockup-view-model',
];

/** The thumbnail surface in both the old and the new card markup. */
export const THUMB_SELECTOR = ':is(ytd-thumbnail, yt-thumbnail-view-model)';

/** YouTube shows one of these when it remembers a playback position. */
export const WATCHED_MARKERS =
  ':has(ytd-thumbnail-overlay-resume-playback-renderer, yt-thumbnail-overlay-progress-bar-view-model)';

/** Card roots that carry a resume marker or a tracked-history mark. */
export const WATCHED_SELECTOR = [
  ...CARD_ROOTS.map((root) => `${root}${WATCHED_MARKERS}`),
  ...CARD_ROOTS.map((root) => `${root}[data-yp-watched]`),
].join(', ');
