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

const flatten = (controls) =>
  (controls || []).flatMap((control) =>
    control.type === 'group' ? flatten(control.controls) : [control],
  );

const base = () => ({
  enabled: true,
  hideAvatar: false,
  fullTitles: false,
  hideMetadata: false,
  hoverPreview: false,
  watched: { style: 'off', strength: 55 },
});

const css = (overrides = {}) => buildCardsCss({ ...base(), ...overrides });

test('cards defaults and normalization', () => {
  assert.deepEqual(normalizeFields(cardsFields(), {}), {
    enabled: true,
    hideAvatar: false,
    fullTitles: false,
    hideMetadata: false,
    hoverPreview: false,
    watched: { style: 'off', strength: 55 },
  });

  const next = normalizeFields(cardsFields(), {
    watched: { style: 'fade', strength: 500 },
    hoverPreview: true,
  });
  assert.equal(next.watched.style, 'fade');
  assert.equal(next.watched.strength, 90);
  assert.equal(next.hoverPreview, true);
  assert.equal(normalizeFields(cardsFields(), { watched: { style: 'nope' } }).watched.style, 'off');
  assert.equal(normalizeFields(cardsFields(), { watched: { strength: 1 } }).watched.strength, 15);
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

  const preview = css({ hoverPreview: true });
  assert.match(preview, /ytd-video-preview/);
  assert.match(preview, /yt-video-preview/);
  assert.match(preview, /ytd-thumbnail-overlay-loading-preview-renderer/);
  assert.match(preview, /ytd-video-preview[^{]*\{opacity:0!important\}/,
    'the preview wrapper stays clickable instead of leaving the layout');
  assert.doesNotMatch(preview, /ytd-video-preview[^{]*\{display:none/);
  assert.doesNotMatch(preview, /ytd-rich-item-renderer\{display:none/);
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

test('watched off adds no mark', () => {
  const sheet = css();
  assert.doesNotMatch(sheet, /brightness\(/);
  assert.doesNotMatch(sheet, /grayscale\(/);
  assert.doesNotMatch(sheet, /::after/);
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
  for (const path of ['enabled', 'hideAvatar', 'fullTitles', 'hideMetadata', 'hoverPreview', 'watched.style', 'watched.strength']) {
    const control = controls.find((item) => item.path === path);
    assert.ok(control, path);
    assert.equal(control.featureId, 'cards', path);
    assert.equal(control.sampleId, path, path);
    assert.ok(en[control.labelKey], control.labelKey);
    assert.ok(en[control.hintKey], control.hintKey);
  }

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
  assert.equal(strength.showIf({ enabled: false, watched: { style: 'dim' } }), false);
});
