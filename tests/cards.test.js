import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import en from '../src/i18n/locales/en.js';

register('./stubs/gm-loader.mjs', import.meta.url);

const { migrateSettings } = await import('../src/core/settings.js');
const { normalizeFields } = await import('../src/core/schema.js');
const { WATCHED_STYLES, cardsFields, videoCardSection } = await import(
  '../src/features/cards/settings.js'
);
const { CARD_ROOTS, buildCardsCss } = await import('../src/features/cards/css.js');
const { PREVIEW_MODES, mutePreviewVideo, staticThumbnailUrl } = await import(
  '../src/features/cards/preview.js'
);
const { disableAnimatedThumbnails, restoreAnimatedThumbnails, shouldSwapAnimated } = await import(
  '../src/features/cards/preview.js'
);

const flatten = (controls) =>
  (controls || []).flatMap((control) =>
    control.type === 'group' ? flatten(control.controls) : [control],
  );

const base = () => ({
  enabled: true,
  hideAvatar: false,
  fullTitles: false,
  hideMetadata: false,
  hoverPreview: 'off',
  animatedThumbnails: 'allow',
  hideThumbnailDots: false,
  hideThumbnailOverlay: false,
  squareThumbnails: false,
  blurThumbnails: 0,
  trackWatched: false,
  lastWatched: false,
  watched: { style: 'off', strength: 55, blur: 8 },
});

const css = (overrides = {}) => buildCardsCss({ ...base(), ...overrides });

test('cards defaults and normalization', () => {
  assert.deepEqual(normalizeFields(cardsFields(), {}), {
    enabled: true,
    hideAvatar: false,
    fullTitles: false,
    hideMetadata: false,
    hoverPreview: 'off',
    animatedThumbnails: 'allow',
    hideThumbnailDots: false,
    hideThumbnailOverlay: false,
    squareThumbnails: false,
    blurThumbnails: 0,
    trackWatched: false,
    lastWatched: false,
    watched: { style: 'off', strength: 55, blur: 8 },
  });

  const next = normalizeFields(cardsFields(), {
    watched: { style: 'fade', strength: 500 },
    hoverPreview: 'mute',
  });
  assert.equal(next.watched.style, 'fade');
  assert.equal(next.watched.strength, 90);
  assert.equal(next.hoverPreview, 'mute');
  assert.equal(normalizeFields(cardsFields(), { hoverPreview: 'loud' }).hoverPreview, 'off');
  assert.equal(normalizeFields(cardsFields(), { animatedThumbnails: 'nope' }).animatedThumbnails, 'allow');
  assert.equal(normalizeFields(cardsFields(), { blurThumbnails: 99 }).blurThumbnails, 20);
  assert.equal(normalizeFields(cardsFields(), { blurThumbnails: -4 }).blurThumbnails, 0);
  assert.equal(normalizeFields(cardsFields(), { watched: { style: 'nope' } }).watched.style, 'off');
  assert.equal(normalizeFields(cardsFields(), { watched: { strength: 1 } }).watched.strength, 15);
  assert.equal(normalizeFields(cardsFields(), { watched: { style: 'collapse' } }).watched.style, 'collapse');
  assert.equal(normalizeFields(cardsFields(), { watched: { style: 'hide' } }).watched.style, 'hide');
  assert.equal(normalizeFields(cardsFields(), { watched: { style: 'blur' } }).watched.style, 'blur');
});

test('the old hover-preview boolean migrates to the mode enum', () => {
  assert.equal(migrateSettings({ cards: { hoverPreview: true } }).cards.hoverPreview, 'hide');
  assert.equal(migrateSettings({ cards: { hoverPreview: false } }).cards.hoverPreview, 'off');
  assert.equal(migrateSettings({ cards: { hoverPreview: 'mute' } }).cards.hoverPreview, 'mute');
  assert.equal('hoverPreview' in migrateSettings({ cards: { hideAvatar: true } }).cards, false);
  // Idempotent: a migrated blob fed back through the migration is unchanged.
  const once = migrateSettings({ cards: { hoverPreview: true } });
  assert.deepEqual(migrateSettings(once), once);
});

test('the blur radius has its own default and clamps to 1–24 px', () => {
  assert.equal(normalizeFields(cardsFields(), {}).watched.blur, 8);
  assert.equal(normalizeFields(cardsFields(), { watched: { blur: 0 } }).watched.blur, 1);
  assert.equal(normalizeFields(cardsFields(), { watched: { blur: 500 } }).watched.blur, 24);
  assert.equal(normalizeFields(cardsFields(), { watched: { blur: '8' } }).watched.blur, 8);
});

test('the stylesheet is empty while the feature is off', () => {
  assert.equal(css({ enabled: false }), '');
});

test('each card option produces its own rule and never hides the whole card', () => {
  const avatar = css({ hideAvatar: true });
  assert.match(avatar, /#avatar-link/);
  assert.match(avatar, /yt-avatar-shape/);
  assert.match(avatar, /display:none!important/);

  const metadata = css({ hideMetadata: true });
  assert.match(metadata, /#metadata-line/);
  assert.match(metadata, /yt-content-metadata-view-model/);

  const titles = css({ fullTitles: true });
  assert.match(titles, /#video-title/);
  assert.match(titles, /-webkit-line-clamp:unset!important/);
  assert.match(titles, /white-space:normal!important/);

  const preview = css({ hoverPreview: 'hide' });
  assert.match(preview, /ytd-video-preview/);
  assert.match(preview, /yt-video-preview/);
  assert.match(preview, /ytd-thumbnail-overlay-loading-preview-renderer/);
  assert.match(preview, /ytd-video-preview[^{]*\{opacity:0!important\}/,
    'the preview wrapper stays clickable instead of leaving the layout');
  assert.doesNotMatch(preview, /ytd-video-preview[^{]*\{display:none/);
  assert.doesNotMatch(preview, /ytd-rich-item-renderer\{display:none/);

  // Mute keeps the preview on screen; the muting is done in preview.js, not CSS.
  assert.equal(css({ hoverPreview: 'mute' }), '');
  assert.equal(css({ hoverPreview: 'off' }), '');
});

test('thumbnail chrome options each produce their own rule', () => {
  const dots = css({ hideThumbnailDots: true });
  assert.match(dots, /ytd-thumbnail-overlay-more-button-renderer/);
  assert.match(dots, /yt-thumbnail-overlay-more-button-view-model/);
  assert.match(dots, /display:none!important/);

  const overlay = css({ hideThumbnailOverlay: true });
  assert.match(overlay, /ytd-thumbnail-overlay-toggle-button-renderer/);
  assert.match(overlay, /yt-thumbnail-overlay-toggle-button-view-model/);
  assert.match(overlay, /#hover-overlays button/);

  const square = css({ squareThumbnails: true });
  assert.match(square, /:is\(ytd-thumbnail, yt-thumbnail-view-model\)[^{]*\{border-radius:0!important\}/);
  assert.match(square, /:is\(ytd-thumbnail, yt-thumbnail-view-model\) img/);

  const blur = css({ blurThumbnails: 12 });
  assert.match(blur, /:is\(ytd-thumbnail, yt-thumbnail-view-model\) img\{filter:blur\(12px\)!important/);
  assert.equal(css({ blurThumbnails: 0 }), '');
});

test('the thumbnail blur composes with the watched dim and blur', () => {
  const dim = css({ blurThumbnails: 6, watched: { style: 'dim', strength: 55 } });
  assert.match(dim, /img\{filter:blur\(6px\) brightness\(45%\)!important\}/);

  const watchedBlur = css({ blurThumbnails: 6, watched: { style: 'blur', blur: 8 } });
  assert.match(watchedBlur, /img\{filter:blur\(6px\) blur\(8px\)!important/);
  // Hover restores the watched blur but keeps the global thumbnail blur.
  assert.match(watchedBlur, /:hover .*img,.*:focus-within .*img\{filter:blur\(6px\)!important\}/);

  // With the global blur off, the watched filter is exactly what it was.
  assert.match(
    css({ watched: { style: 'dim', strength: 55 } }),
    /img\{filter:brightness\(45%\)!important\}/,
  );
});

test('the card prefixes cover every renderer through :is()', () => {
  const sheet = css({ hideAvatar: true });
  for (const root of CARD_ROOTS) assert.ok(sheet.includes(root), root);
  assert.match(sheet, /^:is\(/);
  assert.doesNotMatch(sheet, /^ytd-rich-item-renderer,/);
});

test('watched badge draws a check above every card thumbnail', () => {
  const sheet = css({ watched: { style: 'badge', strength: 55 } });
  for (const root of CARD_ROOTS) assert.ok(sheet.includes(`${root}:has(`), root);
  assert.match(sheet, /:is\(ytd-thumbnail, yt-thumbnail-view-model\)::after/);
  assert.match(sheet, /background-image:url\("data:image\/svg\+xml/);
  assert.match(sheet, /z-index:3/);
  assert.doesNotMatch(sheet, /brightness\(/);
});

test('watched dim darkens only the image and follows the strength', () => {
  assert.match(css({ watched: { style: 'dim', strength: 55 } }), /img\{filter:brightness\(45%\)!important\}/);
  assert.match(css({ watched: { style: 'dim', strength: 15 } }), /brightness\(85%\)/);
  assert.match(css({ watched: { style: 'dim', strength: 90 } }), /brightness\(25%\)/);
});

test('watched fade lowers the card and restores it on hover and focus', () => {
  const sheet = css({ watched: { style: 'fade', strength: 55 } });
  assert.match(sheet, /opacity:45%!important/);
  assert.match(sheet, /:hover,[^}]*:focus-within\{opacity:1!important\}/);
  assert.match(css({ watched: { style: 'fade', strength: 90 } }), /opacity:10%!important/);
  assert.match(css({ watched: { style: 'fade', strength: 15 } }), /opacity:85%!important/);
});

test('watched grayscale removes colour and restores it on hover and focus', () => {
  const sheet = css({ watched: { style: 'grayscale', strength: 55 } });
  assert.match(sheet, /filter:grayscale\(1\)!important/);
  assert.match(sheet, /:hover,[^}]*:focus-within\{filter:none!important\}/);
});

test('watched blur filters the thumbnail image and follows the radius', () => {
  const sheet = css({ watched: { style: 'blur', strength: 55, blur: 12 } });
  // Only the picture is blurred, never the card: the chip and resume bar stay
  // readable, and the thumbnail clips the overgrown edge.
  assert.match(sheet, /:is\(ytd-thumbnail, yt-thumbnail-view-model\)\{overflow:hidden!important\}/);
  assert.match(sheet, /ytd-thumbnail, yt-thumbnail-view-model\) img\{filter:blur\(12px\)!important/);
  assert.match(sheet, /:hover .*img,.*:focus-within .*img\{filter:none!important\}/);
  assert.doesNotMatch(
    sheet,
    /yt-thumbnail-view-model\)\{filter:blur/,
    'the thumbnail root is not blurred',
  );
  assert.match(css({ watched: { style: 'blur', blur: 99 } }), /filter:blur\(24px\)/);
  assert.match(css({ watched: { style: 'blur', blur: 0 } }), /filter:blur\(1px\)/);
  assert.match(css({ watched: { style: 'blur' } }), /filter:blur\(8px\)/);
});

test('watched hide removes the card from the page', () => {
  const sheet = css({ watched: { style: 'hide', strength: 55 } });
  assert.match(sheet, /display:none!important/);
  assert.doesNotMatch(sheet, /brightness\(|grayscale\(|::after/);
});

test('watched collapse clips the card to a labelled strip and restores it', () => {
  const sheet = buildCardsCss(
    { ...base(), watched: { style: 'collapse', strength: 55 } },
    { label: 'Просмотрено' },
  );
  // The strip is the card itself, so every root gets the rule.
  for (const root of CARD_ROOTS) assert.ok(sheet.includes(`${root}:has(`), root);
  assert.match(sheet, /block-size:54px!important/);
  assert.match(sheet, /overflow:hidden!important/);
  // The card's content is hidden until hover/focus reveals it again.
  assert.match(sheet, /> \*\{opacity:0!important\}/);
  assert.match(sheet, /:hover > \*,.*:focus-within > \*\{opacity:1!important\}/);
  // The localized label is a quoted CSS string on the strip's ::after.
  assert.match(sheet, /::after\{content:"Просмотрено";/);
  // No strength effect: collapse does not read the slider.
  assert.doesNotMatch(sheet, /brightness\(|opacity:\d+%!important;transition/);
});

test('a localized label cannot break out of the CSS string', () => {
  const sheet = buildCardsCss(
    { ...base(), watched: { style: 'collapse', strength: 55 } },
    { label: 'Watched "videos"\nnow' },
  );
  assert.match(sheet, /content:"Watched \\"videos\\" now"/);
});

test('watched off adds no mark', () => {
  const sheet = css();
  assert.doesNotMatch(sheet, /brightness\(/);
  assert.doesNotMatch(sheet, /grayscale\(/);
  assert.doesNotMatch(sheet, /::after/);
});

test('the tracked-history mark reuses the watched styles', () => {
  const sheet = css({ watched: { style: 'badge', strength: 55 } });
  for (const root of CARD_ROOTS) {
    assert.ok(sheet.includes(`${root}[data-yp-watched]`), root);
  }
  assert.match(css({ watched: { style: 'hide' } }), /\[data-yp-watched\][^{]*\{display:none!important\}/);
});

test('the last-watched chip is styled but never eats the click', () => {
  const sheet = css({ lastWatched: true });
  assert.match(sheet, /\.yp-watched-date\{/);
  assert.match(sheet, /pointer-events:none/);
  assert.match(sheet, /inset-block-end:8px/);
  assert.doesNotMatch(css({ lastWatched: false }), /yp-watched-date/);
  assert.doesNotMatch(css({ enabled: false, lastWatched: true }), /yp-watched-date/);
});

test('the tracked switches default to off and gate the date overlay', () => {
  assert.equal(normalizeFields(cardsFields(), {}).trackWatched, false);
  assert.equal(normalizeFields(cardsFields(), {}).lastWatched, false);
  assert.equal(normalizeFields(cardsFields(), { trackWatched: 'yes' }).trackWatched, false);
  const controls = flatten(videoCardSection().controls).filter((control) => control.path);
  const track = controls.find((control) => control.path === 'trackWatched');
  const last = controls.find((control) => control.path === 'lastWatched');
  assert.equal(track.type, 'switch');
  assert.equal(last.showIf({ enabled: true, trackWatched: true }), true);
  assert.equal(last.showIf({ enabled: true, trackWatched: false }), false);
  assert.equal(last.showIf({ enabled: false, trackWatched: true }), false);
});

test('the history row is a custom control in the watched group', () => {
  const group = videoCardSection().controls.find((control) => control.type === 'group');
  const history = group.controls.find((control) => control.type === 'custom' && !control.path);
  assert.ok(history, 'the group needs the history row');
  assert.equal(typeof history.render, 'function');
  assert.equal(history.showIf({ enabled: true, trackWatched: true }), true);
  assert.equal(history.showIf({ enabled: true, trackWatched: false }), false);
});

test('old layout card choices migrate into the cards section', () => {
  const migrated = migrateSettings({
    layout: { compact: { hideAvatars: true, fullTitles: true, hideMetadata: false } },
  });
  assert.deepEqual(migrated.cards, { hideAvatar: true, fullTitles: true });

  const emptyCards = migrateSettings({ layout: { compact: { hideMetadata: true } }, cards: {} });
  assert.deepEqual(emptyCards.cards, { hideMetadata: true });

  const allFalse = migrateSettings({ layout: { compact: { hideAvatars: false } } });
  assert.equal('cards' in allFalse, false);
  assert.equal(migrateSettings(null), null);
});

test('a saved cards section is never overwritten by the legacy one', () => {
  const kept = migrateSettings({
    cards: { hideAvatar: false, watched: { style: 'badge' } },
    layout: { compact: { hideAvatars: true } },
  });
  assert.equal(kept.cards.hideAvatar, false);
  assert.equal(kept.cards.watched.style, 'badge');
});

test('the Video card section exposes the miniature, switches and watched group', () => {
  const section = videoCardSection();
  assert.equal(section.titleKey, 'cards.title');
  assert.equal(section.descKey, 'cards.sectionDesc');
  assert.equal(section.collapsible, true);
  assert.equal(section.controls[0].type, 'custom');
  assert.equal(typeof section.controls[0].render, 'function');
  assert.ok(en[section.titleKey] && en[section.descKey]);

  const controls = flatten(section.controls).filter((control) => control.path);
  for (const path of ['enabled', 'hideAvatar', 'fullTitles', 'hideMetadata', 'hoverPreview', 'animatedThumbnails', 'hideThumbnailDots', 'hideThumbnailOverlay', 'squareThumbnails', 'blurThumbnails', 'trackWatched', 'lastWatched', 'watched.style', 'watched.strength', 'watched.blur']) {
    const control = controls.find((item) => item.path === path);
    assert.ok(control, path);
    assert.equal(control.featureId, 'cards', path);
    assert.equal(control.sampleId, path, path);
    assert.ok(en[control.labelKey], control.labelKey);
    assert.ok(en[control.hintKey], control.hintKey);
  }

  const previewMode = controls.find((item) => item.path === 'hoverPreview');
  assert.equal(previewMode.type, 'select');
  const previewOptions = typeof previewMode.options === 'function' ? previewMode.options() : previewMode.options;
  assert.deepEqual(previewOptions.map((option) => option.value), PREVIEW_MODES);
  for (const option of previewOptions) assert.ok(en[option.labelKey], option.labelKey);

  const animated = controls.find((item) => item.path === 'animatedThumbnails');
  assert.equal(animated.type, 'select');
  const animatedOptions = typeof animated.options === 'function' ? animated.options() : animated.options;
  assert.deepEqual(animatedOptions.map((option) => option.value), ['allow', 'disable']);
  for (const option of animatedOptions) assert.ok(en[option.labelKey], option.labelKey);

  const thumbBlur = controls.find((item) => item.path === 'blurThumbnails');
  assert.equal(thumbBlur.type, 'range');
  assert.equal(thumbBlur.min, 0);
  assert.equal(thumbBlur.max, 20);
  assert.equal(thumbBlur.suffix, 'px');

  const style = controls.find((item) => item.path === 'watched.style');
  const options = typeof style.options === 'function' ? style.options() : style.options;
  assert.deepEqual(options.map((option) => option.value), WATCHED_STYLES);
  for (const option of options) assert.ok(en[option.labelKey], option.labelKey);

  const strength = controls.find((item) => item.path === 'watched.strength');
  assert.equal(strength.min, 15);
  assert.equal(strength.max, 90);
  assert.equal(strength.showIf({ enabled: true, watched: { style: 'dim' } }), true);
  assert.equal(strength.showIf({ enabled: true, watched: { style: 'fade' } }), true);
  assert.equal(strength.showIf({ enabled: true, watched: { style: 'badge' } }), false);
  assert.equal(strength.showIf({ enabled: true, watched: { style: 'collapse' } }), false);
  assert.equal(strength.showIf({ enabled: true, watched: { style: 'hide' } }), false);
  assert.equal(strength.showIf({ enabled: false, watched: { style: 'dim' } }), false);

  const blur = controls.find((item) => item.path === 'watched.blur');
  assert.equal(blur.min, 1);
  assert.equal(blur.max, 24);
  assert.equal(blur.step, 1);
  assert.equal(blur.showIf({ enabled: true, watched: { style: 'blur' } }), true);
  assert.equal(blur.showIf({ enabled: true, watched: { style: 'dim' } }), false);
  assert.equal(blur.showIf({ enabled: true, watched: { style: 'collapse' } }), false);
  assert.equal(blur.showIf({ enabled: false, watched: { style: 'blur' } }), false);
});

test('preview modes and the thumbnail media helpers', () => {
  assert.deepEqual(PREVIEW_MODES, ['off', 'mute', 'hide']);
  assert.equal(
    staticThumbnailUrl('https://i.ytimg.com/an_webp/dQw4w9WgXcQ/mqdefault_6s.webp?du=3000'),
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg',
  );
  assert.equal(
    staticThumbnailUrl('https://i.ytimg.com/an_webp/dQw4w9WgXcQ/hqdefault_6s.webp'),
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
  );
  assert.equal(staticThumbnailUrl('https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg'), '');
  assert.equal(staticThumbnailUrl(''), '');
  assert.equal(staticThumbnailUrl(null), '');

  const video = { muted: false, volume: 1 };
  mutePreviewVideo(video);
  assert.equal(video.muted, true);
  assert.equal(video.volume, 0);
  assert.doesNotThrow(() => mutePreviewVideo(null));
});

test('static thumbnails are only swapped while the cards feature is on', () => {
  // The master switch must win over the option: a disabled feature never
  // rewrites a thumbnail, including through the shared scan pass.
  assert.equal(shouldSwapAnimated(null), false);
  assert.equal(shouldSwapAnimated({}), false);
  assert.equal(shouldSwapAnimated({ animatedThumbnails: 'disable' }), false);
  assert.equal(shouldSwapAnimated({ enabled: false, animatedThumbnails: 'disable' }), false);
  assert.equal(shouldSwapAnimated({ enabled: true, animatedThumbnails: 'allow' }), false);
  assert.equal(shouldSwapAnimated({ enabled: true, animatedThumbnails: 'disable' }), true);
});

test('animated thumbnails swap in place and restore their source', () => {
  // A minimal element: `src` lives in the attribute map, as on the page.
  const img = (src) => {
    const attrs = new Map([['src', src]]);
    return {
      nodeType: 1,
      attrs,
      getAttribute: (name) => attrs.get(name) ?? null,
      setAttribute: (name, value) => attrs.set(name, value),
      removeAttribute: (name) => attrs.delete(name),
    };
  };
  // An element handed in directly (YouTube swaps `src` on an existing card
  // image) is swapped, and the original source is kept for the restore.
  const live = img('https://i.ytimg.com/an_webp/abc123def45/hqdefault_6s.webp');
  assert.equal(disableAnimatedThumbnails(live), true);
  assert.equal(live.attrs.get('src'), 'https://i.ytimg.com/vi/abc123def45/hqdefault.jpg');
  assert.equal(live.attrs.get('data-yp-animated-src'), 'https://i.ytimg.com/an_webp/abc123def45/hqdefault_6s.webp');
  assert.equal(disableAnimatedThumbnails(live), false, 'a static image is left alone');

  const still = img('https://i.ytimg.com/vi/abc123def45/hqdefault.jpg');
  const root = {
    nodeType: 1,
    querySelectorAll: (selector) => (selector === 'img[data-yp-animated-src]' ? [live] : [still]),
  };
  assert.equal(restoreAnimatedThumbnails(root), true);
  assert.equal(live.attrs.get('src'), 'https://i.ytimg.com/an_webp/abc123def45/hqdefault_6s.webp');
  assert.equal(live.attrs.has('data-yp-animated-src'), false);
  assert.equal(still.attrs.get('src'), 'https://i.ytimg.com/vi/abc123def45/hqdefault.jpg', 'static images stay');
});
