import { WATCHED_STRENGTH } from './settings.js';

/**
 * Build the video-card stylesheet. Everything here is CSS-only: YouTube's
 * cards are re-rendered constantly, and `:has()` keeps up with them without a
 * scan pass. The selectors cover the rich grid, search results, related
 * lockups (watch page and sidebar) and compact rows.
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

/** Card roots that carry a resume marker. */
export const WATCHED_SELECTOR = CARD_ROOTS.map((root) => `${root}${WATCHED_MARKERS}`).join(', ');

/**
 * The base selectors are wrapped in `:is()` on purpose: `A, B .child` would
 * attach the descendant only to `B`. The wrapper keeps every root equivalent
 * when the list is used as a prefix.
 */
const CARD = `:is(${CARD_ROOTS.join(', ')})`;
const WATCHED = `:is(${WATCHED_SELECTOR})`;

/** The white check on the dark round badge. */
const BADGE_GLYPH =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4.4 12.6l4.8 4.8L19.6 7'/%3E%3C/svg%3E\")";

const AVATAR = `${CARD} :is(#avatar-link, yt-avatar-shape, #channel-thumbnail)`;

const TITLE = [
  `${CARD} #video-title`,
  `${CARD} .yt-lockup-metadata-view-model__title`,
  `${CARD} .yt-lockup-metadata-view-model__heading-reset`,
  `${CARD} yt-lockup-metadata-view-model`,
  `${CARD} yt-lockup-metadata-view-model__title`,
].join(', ');

const METADATA = [
  `${CARD} #metadata-line`,
  `${CARD} yt-content-metadata-view-model`,
  `${CARD} #metadata`,
].join(', ');

/**
 * Surfaces that may also carry the thumbnail's click target while a preview is
 * up. They are made invisible with `opacity`, never `display: none`: YouTube
 * can route the click through the preview surface, and removing it from layout
 * leaves the click with nowhere to go.
 */
const HOVER_PREVIEW = [
  'ytd-video-preview',
  'yt-video-preview',
  '#inline-preview-player',
  '.ytp-inline-preview-scrim',
  `${CARD} #video-preview-container`,
].join(', ');

/** Purely decorative preview chrome that cannot be the click target. */
const HOVER_PREVIEW_CHROME = [
  'ytd-thumbnail-overlay-loading-preview-renderer',
  '.ytp-inline-preview-ui',
].join(', ');

function clampStrength(value) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return WATCHED_STRENGTH.default;
  return Math.min(WATCHED_STRENGTH.max, Math.max(WATCHED_STRENGTH.min, number));
}

/**
 * The watched mark for one style. `badge` draws a check, `dim` darkens only
 * the image (so the resume bar and duration stay readable), `fade` lowers the
 * whole card and restores it on hover, `grayscale` removes colour the same
 * way. `off` adds nothing.
 */
function watchedCss(watched) {
  const style = watched?.style;
  if (!style || style === 'off') return '';
  const strength = clampStrength(watched.strength);

  if (style === 'badge') {
    return [
      `${WATCHED} ${THUMB_SELECTOR}{position:relative!important}`,
      `${WATCHED} ${THUMB_SELECTOR}::after{` +
        "content:'';position:absolute;inset-block-start:8px;inset-inline-start:8px;" +
        'inline-size:22px;block-size:22px;border-radius:50%;z-index:3;pointer-events:none;' +
        'background-color:rgb(15 15 15 / 86%);' +
        `background-image:${BADGE_GLYPH};background-position:center;background-repeat:no-repeat;` +
        'background-size:13px 13px;box-shadow:0 1px 4px rgb(0 0 0 / 45%),inset 0 0 0 1px rgb(255 255 255 / 18%);' +
        '}',
    ].join('\n');
  }

  if (style === 'dim') {
    // Dim the picture itself. An overlay would sit over YouTube's duration
    // chip and resume bar; a filter keeps both crisp.
    const brightness = Math.max(25, 100 - strength);
    return `${WATCHED} ${THUMB_SELECTOR} img{filter:brightness(${brightness}%)!important}`;
  }

  if (style === 'fade') {
    const opacity = Math.max(10, 100 - strength);
    return [
      `${WATCHED}{opacity:${opacity}%!important;transition:opacity .18s ease}`,
      `${WATCHED}:hover,${WATCHED}:focus-within{opacity:1!important}`,
    ].join('\n');
  }

  // grayscale
  return [
    `${WATCHED}{filter:grayscale(1)!important;transition:filter .18s ease}`,
    `${WATCHED}:hover,${WATCHED}:focus-within{filter:none!important}`,
  ].join('\n');
}

/**
 * @param {object|null} cfg - the `cards` settings section
 * @returns {string} the full stylesheet, or '' when the feature is off
 */
export function buildCardsCss(cfg) {
  if (cfg?.enabled !== true) return '';

  const chunks = [];
  if (cfg.hideAvatar) chunks.push(`${AVATAR}{display:none!important}`);
  if (cfg.hideMetadata) chunks.push(`${METADATA}{display:none!important}`);
  if (cfg.fullTitles) {
    chunks.push(
      `${TITLE}{display:block!important;overflow:visible!important;max-height:none!important;` +
        '-webkit-line-clamp:unset!important;white-space:normal!important;}',
    );
  }
  if (cfg.hoverPreview) {
    chunks.push(`${HOVER_PREVIEW}{opacity:0!important}`);
    chunks.push(`${HOVER_PREVIEW_CHROME}{display:none!important}`);
  }

  const watched = watchedCss(cfg.watched);
  if (watched) chunks.push(watched);
  return chunks.join('\n');
}
