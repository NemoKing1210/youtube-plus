import { field } from '../../core/schema.js';
import { PREVIEW_MODES } from './preview.js';
import { createCardPreview } from './settings-preview.js';

/**
 * Video card appearance: one feature owns every style that changes how a video
 * card looks — avatar, title wrapping, metadata, the hover preview and the
 * "watched" mark. Almost everything is CSS only (cards/css.js) and follows the
 * page through `:has()`; the one exception is the opt-in local watched history
 * (cards/watched-scan.js), which needs storage and therefore a bounded scan.
 *
 * The card options used to live in layout.compact; core/settings.js migrates
 * a stored blob or an imported backup into this section once.
 */

export const WATCHED_STYLES = ['off', 'badge', 'dim', 'fade', 'grayscale', 'blur', 'collapse', 'hide'];

/** Literal keys keep `check:i18n` able to see every option. */
export const WATCHED_STYLE_OPTIONS = [
  { value: 'off', labelKey: 'cards.watched.style.off' },
  { value: 'badge', labelKey: 'cards.watched.style.badge' },
  { value: 'dim', labelKey: 'cards.watched.style.dim' },
  { value: 'fade', labelKey: 'cards.watched.style.fade' },
  { value: 'grayscale', labelKey: 'cards.watched.style.grayscale' },
  { value: 'blur', labelKey: 'cards.watched.style.blur' },
  { value: 'collapse', labelKey: 'cards.watched.style.collapse' },
  { value: 'hide', labelKey: 'cards.watched.style.hide' },
];

export const WATCHED_STRENGTH = Object.freeze({ min: 15, max: 90, default: 55 });

/**
 * Blur is a radius in px, not a percentage: 15–90 % of an opaque effect would
 * make the low end indistinguishable from no effect at all.
 */
export const WATCHED_BLUR = Object.freeze({ min: 1, max: 24, default: 8 });

/** Literal keys keep `check:i18n` able to see every option. */
export const PREVIEW_MODE_OPTIONS = [
  { value: 'off', labelKey: 'cards.hoverPreviewOff' },
  { value: 'mute', labelKey: 'cards.hoverPreviewMute' },
  { value: 'hide', labelKey: 'cards.hoverPreviewHide' },
];

export const ANIMATED_OPTIONS = [
  { value: 'allow', labelKey: 'cards.animatedAllow' },
  { value: 'disable', labelKey: 'cards.animatedDisable' },
];

/** The global thumbnail blur, 0–20 px, 0 = off. */
export const THUMB_BLUR = Object.freeze({ min: 0, max: 20, step: 1 });

export function cardsFields() {
  return {
    enabled: field.bool(true),
    hideAvatar: field.bool(false),
    fullTitles: field.bool(false),
    hideMetadata: field.bool(false),
    hoverPreview: field.enum(PREVIEW_MODES, 'off'),
    animatedThumbnails: field.enum(['allow', 'disable'], 'allow'),
    hideThumbnailDots: field.bool(false),
    hideThumbnailOverlay: field.bool(false),
    squareThumbnails: field.bool(false),
    blurThumbnails: field.int(0, { min: THUMB_BLUR.min, max: THUMB_BLUR.max }),
    // Device-local watched history (see core/watched.js). Off by default: it
    // needs a scan pass, and the mark already follows YouTube's resume marker.
    trackWatched: field.bool(false),
    // Hand-set marks use the same device-local history but never need the
    // automatic tracking, so this is a separate switch.
    manualWatched: field.bool(false),
    lastWatched: field.bool(false),
    watched: field.record({
      style: field.enum(WATCHED_STYLES, 'off'),
      // Effect strength: darken/fade amount. The schema clamps it, and the CSS
      // builder clamps again so a stale imported value can never escape.
      strength: field.int(WATCHED_STRENGTH.default, {
        min: WATCHED_STRENGTH.min,
        max: WATCHED_STRENGTH.max,
      }),
      // Blur radius in px for the `blur` style, clamped the same way.
      blur: field.int(WATCHED_BLUR.default, {
        min: WATCHED_BLUR.min,
        max: WATCHED_BLUR.max,
      }),
    }),
  };
}

const showCards = (section) => section.enabled === true;
const showTracked = (section) => showCards(section) && section.trackWatched === true;
const showStrength = (section) =>
  showCards(section) && (section.watched?.style === 'dim' || section.watched?.style === 'fade');
const showBlur = (section) => showCards(section) && section.watched?.style === 'blur';

const styleOptions = () => WATCHED_STYLE_OPTIONS;

/** One control bound to the cards draft section. Paths are also sample ids. */
function control(spec) {
  return {
    ...spec,
    featureId: 'cards',
    ...(spec.path ? { sampleId: spec.path } : {}),
  };
}

/** The Video card card on the Interface tab. */
export function videoCardSection() {
  return {
    titleKey: 'cards.title',
    descKey: 'cards.sectionDesc',
    collapsible: true,
    controls: [
      // The miniature comes first, exactly like the rule groups: the result is
      // visible before the switches.
      { type: 'custom', render: (ctx) => createCardPreview(ctx).node },
      control({
        type: 'switch',
        path: 'enabled',
        labelKey: 'cards.enabled',
        hintKey: 'cards.enabledHint',
      }),
      control({
        type: 'switch',
        path: 'hideAvatar',
        labelKey: 'cards.hideAvatar',
        hintKey: 'cards.hideAvatarHint',
        showIf: showCards,
      }),
      control({
        type: 'switch',
        path: 'fullTitles',
        labelKey: 'cards.fullTitles',
        hintKey: 'cards.fullTitlesHint',
        showIf: showCards,
      }),
      control({
        type: 'switch',
        path: 'hideMetadata',
        labelKey: 'cards.hideMetadata',
        hintKey: 'cards.hideMetadataHint',
        showIf: showCards,
      }),
      control({
        type: 'select',
        path: 'hoverPreview',
        labelKey: 'cards.hoverPreview',
        hintKey: 'cards.hoverPreviewHint',
        options: () => PREVIEW_MODE_OPTIONS,
        showIf: showCards,
      }),
      control({
        type: 'group',
        titleKey: 'cards.watched.title',
        descKey: 'cards.watched.desc',
        controls: [
          control({
            type: 'switch',
            path: 'trackWatched',
            labelKey: 'cards.watched.track',
            hintKey: 'cards.watched.trackHint',
            showIf: showCards,
          }),
          control({
            type: 'switch',
            path: 'manualWatched',
            labelKey: 'cards.manualWatched',
            hintKey: 'cards.manualWatchedHint',
            showIf: showCards,
          }),
          control({
            type: 'switch',
            path: 'lastWatched',
            labelKey: 'cards.watched.lastWatched',
            hintKey: 'cards.watched.lastWatchedHint',
            showIf: showTracked,
          }),
          control({
            type: 'select',
            path: 'watched.style',
            labelKey: 'cards.watched.style',
            hintKey: 'cards.watched.styleHint',
            options: styleOptions,
            showIf: showCards,
          }),
          control({
            type: 'number',
            path: 'watched.strength',
            labelKey: 'cards.watched.strength',
            hintKey: 'cards.watched.strengthHint',
            min: WATCHED_STRENGTH.min,
            max: WATCHED_STRENGTH.max,
            step: 5,
            showIf: showStrength,
          }),
          control({
            type: 'number',
            path: 'watched.blur',
            labelKey: 'cards.watched.blur',
            hintKey: 'cards.watched.blurHint',
            min: WATCHED_BLUR.min,
            max: WATCHED_BLUR.max,
            step: 1,
            showIf: showBlur,
          }),
        ],
      }),
      control({
        type: 'group',
        titleKey: 'cards.thumbnails.title',
        descKey: 'cards.thumbnails.desc',
        controls: [
          control({
            type: 'switch',
            path: 'hideThumbnailDots',
            labelKey: 'cards.hideDots',
            hintKey: 'cards.hideDotsHint',
            showIf: showCards,
          }),
          control({
            type: 'switch',
            path: 'hideThumbnailOverlay',
            labelKey: 'cards.hideOverlay',
            hintKey: 'cards.hideOverlayHint',
            showIf: showCards,
          }),
          control({
            type: 'switch',
            path: 'squareThumbnails',
            labelKey: 'cards.square',
            hintKey: 'cards.squareHint',
            showIf: showCards,
          }),
          control({
            type: 'range',
            path: 'blurThumbnails',
            labelKey: 'cards.thumbBlur',
            hintKey: 'cards.thumbBlurHint',
            min: THUMB_BLUR.min,
            max: THUMB_BLUR.max,
            step: THUMB_BLUR.step,
            suffix: 'px',
            showIf: showCards,
          }),
          control({
            type: 'select',
            path: 'animatedThumbnails',
            labelKey: 'cards.animated',
            hintKey: 'cards.animatedHint',
            options: () => ANIMATED_OPTIONS,
            showIf: showCards,
          }),
        ],
      }),
    ],
  };
}
