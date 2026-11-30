import { WATCHED_BLUR, WATCHED_STRENGTH } from './settings.js';
import { CARD_ROOTS, THUMB_SELECTOR, WATCHED_SELECTOR } from './selectors.js';

export { CARD_ROOTS, THUMB_SELECTOR, WATCHED_MARKERS, WATCHED_SELECTOR } from './selectors.js';

/**
 * Build the video-card stylesheet. Everything here is CSS-only: YouTube's
 * cards are re-rendered constantly, and `:has()` keeps up with them without a
 * scan pass. The selectors cover the rich grid, search results, related
 * lockups (watch page and sidebar) and compact rows.
 */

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

/** The "…" action button, in both the renderer and the view-model markup. */
const THUMB_DOTS = [
  'ytd-thumbnail-overlay-more-button-renderer',
  'yt-thumbnail-overlay-more-button-view-model',
  ':is(#hover-overlays, ytd-thumbnail-overlay-hover-text-renderer) [aria-haspopup]',
].join(', ');

/** Watch later / Add to queue style buttons over the thumbnail. */
const THUMB_OVERLAY_BUTTONS = [
  'ytd-thumbnail-overlay-toggle-button-renderer',
  'yt-thumbnail-overlay-toggle-button-view-model',
  '#hover-overlays button',
  '#hover-overlays ytd-button-renderer',
].join(', ');

function clampStrength(value) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return WATCHED_STRENGTH.default;
  return Math.min(WATCHED_STRENGTH.max, Math.max(WATCHED_STRENGTH.min, number));
}

function clampBlur(value) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return WATCHED_BLUR.default;
  return Math.min(WATCHED_BLUR.max, Math.max(WATCHED_BLUR.min, number));
}

/** The global thumbnail blur, 0–20 px; 0 means "leave them sharp". */
export function thumbBlurRadius(value) {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number) || number <= 0) return 0;
  return Math.min(20, number);
}

/** Join the filter functions that apply to the same thumbnail image. */
function filterChain(...parts) {
  return parts.filter(Boolean).join(' ');
}

/**
 * The watched mark for one style. `badge` draws a check, `dim` darkens only
 * the image (so the resume bar and duration stay readable), `fade` lowers the
 * whole card and restores it on hover, `grayscale` removes colour the same
 * way, `blur` blurs the picture and `collapse` clips the card to a labelled
 * strip and `hide` removes it. The last two use only the auto-generated
 * content of the card, so an empty one has nothing to clip; `off` adds
 * nothing.
 */
function watchedCss(watched, label, thumbFilter = '') {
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
    // chip and resume bar; a filter keeps both crisp. A global thumbnail blur
    // is part of the same filter chain, never a second rule that would win.
    const brightness = Math.max(25, 100 - strength);
    return `${WATCHED} ${THUMB_SELECTOR} img{filter:${filterChain(thumbFilter, `brightness(${brightness}%)`)}!important}`;
  }

  if (style === 'blur') {
    // Blur the picture only, for the same reason dim does: the duration chip
    // and resume bar are siblings of the image, not part of it. Every image in
    // the thumbnail is blurred (the placeholder is a second `<img>`), and the
    // card restores on hover or focus like the other low-contrast marks; a
    // global thumbnail blur stays applied through that restore.
    const radius = clampBlur(watched.blur);
    const combined = filterChain(thumbFilter, `blur(${radius}px)`);
    const restored = thumbFilter || 'none';
    return `${WATCHED} ${THUMB_SELECTOR}{overflow:hidden!important}` +
      `${WATCHED} ${THUMB_SELECTOR} img{` +
      `filter:${combined}!important;transition:filter .18s ease}` +
      `${WATCHED}:hover ${THUMB_SELECTOR} img,` +
      `${WATCHED}:focus-within ${THUMB_SELECTOR} img{filter:${restored}!important}`;
  }

  if (style === 'fade') {
    const opacity = Math.max(10, 100 - strength);
    return [
      `${WATCHED}{opacity:${opacity}%!important;transition:opacity .18s ease}`,
      `${WATCHED}:hover,${WATCHED}:focus-within{opacity:1!important}`,
    ].join('\n');
  }

  if (style === 'grayscale') {
    return [
      `${WATCHED}{filter:grayscale(1)!important;transition:filter .18s ease}`,
      `${WATCHED}:hover,${WATCHED}:focus-within{filter:none!important}`,
    ].join('\n');
  }

  if (style === 'hide') {
    // The card leaves the flow; its grid slot stays empty because collapsing
    // the grid would need a scan and would fight YouTube's renderer.
    return `${WATCHED}{display:none!important}`;
  }

  // collapse: clip the card to a labelled strip. The card's own children stay
  // in the DOM and keep their tab order, so keyboard focus can reveal them
  // again, and a click on the strip still reaches the thumbnail's link (the
  // children are invisible, not inert). The strip is drawn by the root's
  // pseudo-elements, which never capture the pointer.
  return [
    `${WATCHED}{` +
      // The strip is the card's own box, so its geometry must not depend on
      // the renderer YouTube chose that day (inline, contents, grid).
      'display:block!important;box-sizing:border-box!important;' +
      'position:relative!important;block-size:54px!important;min-block-size:0!important;' +
      'overflow:hidden!important;border-radius:var(--yp-radius-sm,6px)!important;' +
      'background:var(--yt-spec-badge-chip-background,rgb(255 255 255 / 10%))!important;' +
      'box-shadow:inset 0 0 0 1px var(--yt-spec-10-percent-layer,rgb(255 255 255 / 12%))!important;' +
      '}',
    `${WATCHED} > *{opacity:0!important}`,
    `${WATCHED}::before{` +
      "content:'';position:absolute;inset-block-start:50%;inset-inline-start:14px;translate:0 -50%;" +
      'inline-size:24px;block-size:24px;border-radius:50%;z-index:2;pointer-events:none;' +
      'background-color:rgb(15 15 15 / 86%);' +
      `background-image:${BADGE_GLYPH};background-position:center;background-repeat:no-repeat;background-size:14px 14px;` +
      'box-shadow:inset 0 0 0 1px rgb(255 255 255 / 18%);' +
      '}',
    `${WATCHED}::after{` +
      `content:${cssString(label)};position:absolute;inset-block-start:50%;inset-inline-start:48px;` +
      'translate:0 -50%;z-index:2;pointer-events:none;' +
      "font-family:'Roboto','Arial',sans-serif;font-size:13px;font-weight:500;line-height:1;" +
      'color:var(--yt-spec-text-primary,#f1f1f1);white-space:nowrap;overflow:hidden;' +
      'text-overflow:ellipsis;max-inline-size:calc(100% - 62px);' +
      '}',
    // Hover and keyboard focus restore the full card (and with it, its
    // interactive content).
    `${WATCHED}:hover,${WATCHED}:focus-within{` +
      'block-size:auto!important;overflow:visible!important;' +
      'background:transparent!important;box-shadow:none!important}' +
      // Undo the forced block so the restored card keeps the renderer's own
      // display instead of changing the page flow.
      `${WATCHED}:hover,${WATCHED}:focus-within{display:revert!important}` +
      `${WATCHED}:hover > *,${WATCHED}:focus-within > *{opacity:1!important}`,
    `${WATCHED}:hover::before,${WATCHED}:hover::after,` +
      `${WATCHED}:focus-within::before,${WATCHED}:focus-within::after{display:none!important}`,
  ].join('\n');
}

/** Quote a localized string for a CSS `content` value. */
function cssString(value) {
  return `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ')}"`;
}

/**
 * @param {object|null} cfg - the `cards` settings section
 * @param {{ label?: string }} [texts] - localized strings used by the CSS
 * @returns {string} the full stylesheet, or '' when the feature is off
 */
export function buildCardsCss(cfg, { label = '' } = {}) {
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
  if (cfg.hoverPreview === 'hide') {
    chunks.push(`${HOVER_PREVIEW}{opacity:0!important}`);
    chunks.push(`${HOVER_PREVIEW_CHROME}{display:none!important}`);
  }

  if (cfg.hideThumbnailDots) chunks.push(`${CARD} :is(${THUMB_DOTS}){display:none!important}`);
  if (cfg.hideThumbnailOverlay) {
    chunks.push(`${CARD} :is(${THUMB_OVERLAY_BUTTONS}){display:none!important}`);
  }
  if (cfg.squareThumbnails) {
    chunks.push(
      `${CARD} ${THUMB_SELECTOR},${CARD} ${THUMB_SELECTOR} img{border-radius:0!important}`,
    );
  }
  const thumbBlur = thumbBlurRadius(cfg.blurThumbnails);
  const thumbFilter = thumbBlur > 0 ? `blur(${thumbBlur}px)` : '';
  if (thumbFilter) {
    chunks.push(
      `${CARD} ${THUMB_SELECTOR} img{filter:${thumbFilter}!important;transition:filter .18s ease}`,
    );
  }

  const watched = watchedCss(cfg.watched, label, thumbFilter);
  if (watched) chunks.push(watched);
  if (cfg.lastWatched) chunks.push(LAST_WATCHED_CSS);
  return chunks.join('\n');
}

/**
 * The optional "watched on" chip. `cards/watched-scan.js` creates the element
 * inside the thumbnail; this only styles it. It never takes the pointer, so
 * the thumbnail link stays clickable underneath.
 */
const LAST_WATCHED_CSS = [
  `${CARD} ${THUMB_SELECTOR} > .yp-watched-date{` +
    'position:absolute;inset-block-end:8px;inset-inline-start:8px;z-index:3;' +
    'padding:2px 7px;border-radius:999px;pointer-events:none;' +
    'background:rgb(15 15 15 / 82%);color:#f1f1f1;' +
    "font-family:'Roboto','Arial',sans-serif;font-size:11px;font-weight:500;line-height:16px;" +
    'white-space:nowrap;box-shadow:inset 0 0 0 1px rgb(255 255 255 / 14%)}',
].join('\n');
