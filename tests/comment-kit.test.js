import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { defaultsOf, normalizeFields } from '../src/core/schema.js';
import { commentKitFields, commentKitTab, timedCardHeld, timedCardsVisible, timedOpacityFor, timedOverlayEnabled } from '../src/features/commentKit/settings.js';
import { createCommentLoader, loadTargetFor } from '../src/features/commentKit/load-comments.js';
import { createNativeSource, fallbackTarget, holdTarget, preferredSource, recordResult, selectSource } from '../src/features/commentKit/sources.js';
import { likeAccentLevel, maxLikeCount } from '../src/features/commentKit/like-accent.js';
import { createPanelState } from '../src/features/commentKit/panel-state.js';
import { panelHeightFor } from '../src/features/commentKit/panel-height.js';
import { parseCount, parseReplyCount, parseTimestamp } from '../src/core/parse.js';
import { normalizeComment, dedupeComments, extractComments, commentTotal, nativeTranslate, youtubeCommentImageUrl } from '../src/features/commentKit/extract.js';
import { createCommentCache } from '../src/features/commentKit/cache.js';
import { filterComments, randomComment, sortComments, tallyOptions } from '../src/features/commentKit/search.js';
import { highlightSegments } from '../src/features/commentKit/highlight.js';
import {
  actionsFor, indexReplies, paginate, replySkeletonCount, replyTotal, threadResults,
} from '../src/features/commentKit/results.js';
import {
  buildTimedIndex, findTimedComments, groupTimedComments, heatmapBuckets, heatmapSlots, limitTimedIndex,
  parseTimestamps, timedGroupAt, timedIndexFor, timestampSegments,
} from '../src/features/commentKit/timestamps.js';
import { createTranscriptCache, normalizeSegment } from '../src/core/transcript.js';
import { exportFilename, toCSV, toJSON, toTXT } from '../src/features/commentKit/export.js';
import {
  capturePlayback, HOLD_PREVIEW_MS, isTimecodePreviewActive, seekPlayer, settlePlayback,
  timecodePreviewAnchor, timecodePreviewTarget,
} from '../src/features/commentKit/timecode-preview.js';

const fresh = { author: '林', text: 'Sunrise at 0:05', order: 0 };
const reply = { author: 'Jo', text: 'Sunrise', order: 1, isReply: true, parentId: 'abc', likeText: '12', hasGif: true };
const popular = { author: 'Amina', text: 'SUNSET', order: 2, likeText: '2.4K', replyCount: 6, hasLink: true };
const comments = [fresh, reply, popular].map(normalizeComment);

test('thread results group replies under matching parents and keep standalone reply matches', () => {
  const parent = { id: 'parent', isReply: false };
  const nested = { id: 'nested', isReply: true, parentId: 'parent' };
  const standalone = { id: 'standalone', isReply: true, parentId: 'other' };
  const items = [nested, standalone, parent];
  assert.deepEqual(threadResults(items), [standalone, parent]);
  assert.deepEqual(indexReplies(items).get('parent'), [nested]);
});

test('the reply toggle count matches the thread once nothing is left to load', () => {
  // YouTube can report three replies where only two still exist: once the
  // thread is fully open, the loaded replies are the honest number.
  assert.equal(replyTotal({ reported: 3, loaded: 2, complete: true }), 2);
  assert.equal(replyTotal({ reported: 3, loaded: 2 }), 3);
  assert.equal(replyTotal({ reported: 3, loaded: 1 }), 3);
  assert.equal(replyTotal({ reported: 3, loaded: 0 }), 3);
  assert.equal(replyTotal({ reported: 0, loaded: 2, complete: true }), 2);
  assert.equal(replyTotal({ reported: 1, loaded: 4, complete: true }), 4);
});

test('reply skeletons follow the replies still on their way', () => {
  assert.equal(replySkeletonCount(3, 0), 3);
  assert.equal(replySkeletonCount(3, 1), 2);
  assert.equal(replySkeletonCount(1, 0), 1);
  // An active request always keeps one placeholder visible, even when the
  // native label undercounts what is already loaded.
  assert.equal(replySkeletonCount(3, 3), 1);
  assert.equal(replySkeletonCount(50, 0), 8, 'long threads cap the placeholder wall');
  assert.equal(replySkeletonCount(50, 45), 5);
  assert.equal(replySkeletonCount(50, 60), 1);
});

test('the timeline groups comments at the same timestamp and excludes out-of-range mentions', () => {
  const groups = groupTimedComments(buildTimedIndex([
    { id: 'first', text: '0:20, 0:05, 0:05' },
    { id: 'second', text: '0:05 and 2:30' },
  ], 60));
  assert.deepEqual(groups.map(({ seconds, comments }) => [seconds, comments.map(({ id }) => id)]), [
    [5, ['first', 'second']], [20, ['first']],
  ]);
});

test('the timeline can paginate a long run of comments at one timestamp without losing that timestamp', () => {
  const index = buildTimedIndex([
    { id: 'a', text: '0:05' }, { id: 'b', text: '0:05' }, { id: 'c', text: '0:05' }, { id: 'd', text: '0:07' },
  ], 60);
  const groups = groupTimedComments(index, 2, 4);
  assert.deepEqual(groups.map(({ seconds, offset, comments }) => [seconds, offset, comments.map(({ id }) => id)]), [
    [5, 2, ['c']], [7, 3, ['d']],
  ]);
});

test('playback follows the latest reached group across gaps and backwards seeks', () => {
  const groups = [{ seconds: 5 }, { seconds: 20 }, { seconds: 45 }];
  assert.deepEqual([4.9, 5, 19, 20, 59, 7, 0, NaN].map((at) => timedGroupAt(groups, at)),
    [-1, 0, 0, 1, 2, 0, -1, -1]);
});

test('old settings opt out of Comment Kit and valid preferences survive normalization', () => {
  assert.equal(defaultsOf(commentKitFields()).enabled, false);
  assert.equal(defaultsOf(commentKitFields()).openByDefault, true);
  assert.equal(normalizeFields(commentKitFields(), { openByDefault: false }).openByDefault, false);
  const sections = commentKitTab().sections;
  const panelSection = sections.find(({ titleKey }) => titleKey === 'commentKit.panel');
  const openControl = panelSection.controls
    .find(({ path }) => path === 'openByDefault');
  assert.ok(openControl, 'Panel section exposes the open-by-default switch');
  assert.equal(openControl.showIf({ enabled: false }), false);
  assert.equal(openControl.showIf({ enabled: true }), true);
  assert.equal(defaultsOf(commentKitFields()).pinned, false);
  assert.equal(normalizeFields(commentKitFields(), { pinned: true }).pinned, true);
  const panelControls = panelSection.controls;
  const pinnedControl = panelControls.find(({ path }) => path === 'pinned');
  assert.ok(pinnedControl, 'Panel section exposes the pin switch');
  assert.equal(pinnedControl.showIf({ enabled: false }), false);
  assert.equal(pinnedControl.showIf({ enabled: true }), true);
  const heightModeControl = panelControls.find(({ path }) => path === 'heightMode');
  assert.equal(heightModeControl.showIf({ enabled: true, pinned: true }), false);
  assert.equal(heightModeControl.showIf({ enabled: true, pinned: false }), true);
  const panelHeightControl = panelControls.find(({ path }) => path === 'panelHeight');
  assert.equal(panelHeightControl.showIf({ enabled: true, pinned: true, heightMode: 'manual' }), false);
  assert.equal(panelHeightControl.showIf({ enabled: true, pinned: false, heightMode: 'manual' }), true);
  assert.equal(defaultsOf(commentKitFields()).pageSize, 0);
  assert.equal(normalizeFields(commentKitFields(), { pageSize: 999 }).pageSize, 200);
  assert.equal(normalizeFields(commentKitFields(), { pageSize: -5 }).pageSize, 0);
  const pageSizeControl = panelControls.find(({ path }) => path === 'pageSize');
  assert.equal(pageSizeControl.min, 0, '0 is a valid page size (no pagination)');
  assert.equal(normalizeFields(commentKitFields(), { theme: 'dark' }).theme, 'dark');
  assert.equal(commentKitTab().sections
    .find(({ titleKey }) => titleKey === 'commentKit.comments').showIf({ enabled: false }), false);
  assert.equal(defaultsOf(commentKitFields()).loadTarget, 1000);
  assert.equal(defaultsOf(commentKitFields()).heightMode, 'auto');
  assert.equal(defaultsOf(commentKitFields()).defaultTab, 'comments');
  assert.equal(defaultsOf(commentKitFields()).hideFutureTimedComments, true);
  assert.equal(normalizeFields(commentKitFields(), { hideFutureTimedComments: false }).hideFutureTimedComments, false);
  assert.equal(Object.hasOwn(defaultsOf(commentKitFields()), 'fullscreenTimedComments'), false);
  const custom = normalizeFields(commentKitFields(), {
    loadTarget: 0, heightMode: 'manual', panelHeight: 4000, defaultTab: 'timed',
  });
  assert.equal(custom.loadTarget, 0);
  assert.equal(custom.heightMode, 'manual');
  assert.equal(custom.panelHeight, 1200);
  assert.equal(custom.defaultTab, 'timed');
});

test('older chat preferences fall back to Search while preserving other Comments settings', () => {
  const preferences = normalizeFields(commentKitFields(), { defaultTab: 'chat', liveChat: true, pageSize: 80 });
  assert.equal(preferences.defaultTab, 'comments');
  assert.equal(Object.hasOwn(preferences, 'liveChat'), false);
  assert.equal(preferences.pageSize, 80);
});

test('every Comments control explains itself and marks its live preview sample', () => {
  const sections = commentKitTab().sections;
  const preview = sections[0];
  assert.equal(preview.titleKey, 'commentKit.preview');
  assert.equal(preview.controls[0].type, 'custom');
  assert.equal(typeof preview.controls[0].render, 'function');
  for (const titleKey of [
    'commentKit.panel', 'commentKit.comments', 'commentKit.playerComments', 'commentKit.sources',
  ]) {
    const section = sections.find((item) => item.titleKey === titleKey);
    assert.ok(section, titleKey);
    assert.ok(section.descKey, `${titleKey} needs a card description`);
    for (const control of section.controls) {
      assert.ok(control.hintKey, `${titleKey}/${control.path} needs a hint`);
      assert.equal(control.sampleId, control.path, `${control.path} needs a preview sample`);
    }
  }
});

test('the player comments section has a single switch for the cards', () => {  const fields = commentKitFields();
  const defaults = defaultsOf(fields);
  assert.equal(timedOverlayEnabled(defaults), true);
  assert.equal(timedOverlayEnabled({ ...defaults, timedOverlay: false }), false);
  assert.equal(timedOverlayEnabled(normalizeFields(fields, { fullscreenTimedComments: true })), true);
  const custom = normalizeFields(fields, {
    timedPosition: 'bottom-left', timedDuration: 500, timedLimit: -3, timedAnimation: false,
  });
  assert.equal(custom.timedPosition, 'bottom-left');
  assert.equal(custom.timedDuration, 20);
  assert.equal(custom.timedLimit, 1);
  assert.equal(custom.timedAnimation, false);
  assert.equal(normalizeFields(fields, { timedPosition: 'center' }).timedPosition, 'top-right');
});

test('player cards can rest translucent and stay while hovered', () => {
  const fields = commentKitFields();
  const defaults = defaultsOf(fields);
  assert.equal(defaults.timedOpacity, 100, 'the default look stays fully opaque');
  assert.equal(defaults.timedKeepOnHover, true);
  assert.equal(timedOpacityFor({ timedOpacity: 40 }), 0.4);
  assert.equal(timedOpacityFor({ timedOpacity: 5 }), 0.2);
  assert.equal(timedOpacityFor({ timedOpacity: 500 }), 1);
  assert.equal(timedOpacityFor({}), 1);
  assert.equal(normalizeFields(fields, { timedOpacity: 12 }).timedOpacity, 20);
  assert.equal(normalizeFields(fields, { timedOpacity: 250 }).timedOpacity, 100);
  assert.equal(timedCardHeld({ timedOverlay: true, timedKeepOnHover: true }), true);
  assert.equal(timedCardHeld({ timedOverlay: false, timedKeepOnHover: true }), false);
  assert.equal(timedCardHeld({ timedOverlay: true, timedKeepOnHover: false }), false);
  const section = commentKitTab().sections
    .find(({ titleKey }) => titleKey === 'commentKit.playerComments');
  const opacity = section.controls.find(({ path }) => path === 'timedOpacity');
  assert.ok(opacity, 'the player section exposes the opacity control');
  assert.equal(opacity.type, 'number');
  assert.deepEqual([opacity.min, opacity.max, opacity.step], [20, 100, 5]);
  assert.equal(opacity.showIf({ timedOverlay: false }), false);
  assert.equal(opacity.showIf({ timedOverlay: true }), true);
  const hold = section.controls.find(({ path }) => path === 'timedKeepOnHover');
  assert.ok(hold, 'the player section exposes the hover hold switch');
  assert.equal(hold.type, 'switch');
  assert.equal(hold.showIf({ timedOverlay: false }), false);
  assert.equal(hold.showIf({ timedOverlay: true }), true);
});

test('popular likes scale toward the accent and zero likes stay neutral', () => {
  // A log scale keeps a mid-sized count visible next to a huge top comment.
  assert.equal(likeAccentLevel(0, 100), 0);
  assert.equal(likeAccentLevel(-5, 100), 0);
  assert.equal(likeAccentLevel(5, 0), 0);
  assert.equal(likeAccentLevel(100, 100), 1);
  assert.equal(likeAccentLevel(150, 100), 1, 'never beyond the top accent');
  assert.equal(likeAccentLevel(10, 100), (Math.log1p(10) / Math.log1p(100)) ** 2);
  assert.ok(likeAccentLevel(50, 100) > likeAccentLevel(10, 100));
  assert.ok(likeAccentLevel(10, 100) > 0);
  assert.ok(likeAccentLevel(10, 100) < Math.log1p(10) / Math.log1p(100),
    'ordinary counts stay subtler than the raw log ratio');
  assert.equal(maxLikeCount([{ likeCount: 0 }, { likeCount: 24 }, { likeCount: 3 }]), 24);
  assert.equal(maxLikeCount([{ likeText: '1.2K' }]), 0);
  assert.equal(maxLikeCount(undefined), 0);
});

test('like accent and the card like filter are schema settings with preview controls', () => {
  const fields = commentKitFields();
  const defaults = defaultsOf(fields);
  assert.equal(defaults.likeAccent, false, 'the default look is unchanged');
  assert.equal(defaults.timedMinLikes, 0, '0 keeps every comment card');
  assert.equal(normalizeFields(fields, { likeAccent: true }).likeAccent, true);
  assert.equal(normalizeFields(fields, { timedMinLikes: 5 }).timedMinLikes, 5);
  assert.equal(normalizeFields(fields, { timedMinLikes: -2 }).timedMinLikes, 0);
  assert.equal(normalizeFields(fields, { timedMinLikes: 1e9 }).timedMinLikes, 100000);
  const sections = commentKitTab().sections;
  const accent = sections.find(({ titleKey }) => titleKey === 'commentKit.comments')
    .controls.find(({ path }) => path === 'likeAccent');
  assert.ok(accent, 'the comments section exposes the accent switch');
  assert.equal(accent.type, 'switch');
  assert.equal(accent.sampleId, 'likeAccent');
  const filter = sections.find(({ titleKey }) => titleKey === 'commentKit.playerComments')
    .controls.find(({ path }) => path === 'timedMinLikes');
  assert.ok(filter, 'the player section exposes the minimum-likes field');
  assert.equal(filter.type, 'number');
  assert.deepEqual([filter.min, filter.max], [0, 100000]);
  assert.equal(filter.showIf({ timedOverlay: false }), false);
  assert.equal(filter.showIf({ timedOverlay: true }), true);
});

test('the seekbar marker count follows the width and an optional limit', () => {
  assert.equal(heatmapSlots(720), 30);
  assert.equal(heatmapSlots(720, 0), 30, '0 keeps the automatic width-based count');
  assert.equal(heatmapSlots(720, 12), 12);
  assert.equal(heatmapSlots(720, 80), 30, 'a limit above the width count changes nothing');
  assert.equal(heatmapSlots(10), 1);
  assert.equal(heatmapSlots(0), 1);
  assert.equal(heatmapSlots(4000), 100);
  assert.equal(heatmapSlots(720, -5), 30);
  assert.equal(heatmapSlots(720, 'abc'), 30);
  assert.equal(heatmapSlots(720, 7.9), 7);
});

test('the seekbar marker limit is optional and only shown with the heatmap', () => {
  const fields = commentKitFields();
  assert.equal(defaultsOf(fields).heatmapLimit, 0);
  assert.equal(normalizeFields(fields, { heatmapLimit: 150 }).heatmapLimit, 100);
  assert.equal(normalizeFields(fields, { heatmapLimit: -4 }).heatmapLimit, 0);
  const section = commentKitTab().sections
    .find(({ titleKey }) => titleKey === 'commentKit.comments');
  const control = section.controls.find(({ path }) => path === 'heatmapLimit');
  assert.ok(control, 'the Comments section exposes the marker limit');
  assert.equal(control.type, 'number');
  assert.equal(control.showIf({ heatmap: false }), false);
  assert.equal(control.showIf({ heatmap: true }), true);
  assert.deepEqual([control.min, control.max], [0, 100]);
});

test('the fullscreen opt-out keeps cards in fullscreen by default', () => {
  const fields = commentKitFields();
  assert.equal(defaultsOf(fields).timedHideFullscreen, false);
  assert.equal(normalizeFields(fields, { timedHideFullscreen: true }).timedHideFullscreen, true);
  assert.equal(timedCardsVisible({ timedOverlay: true }, true), true);
  assert.equal(timedCardsVisible({ timedOverlay: true, timedHideFullscreen: false }, true), true);
  assert.equal(timedCardsVisible({ timedOverlay: true, timedHideFullscreen: true }, false), true);
  assert.equal(timedCardsVisible({ timedOverlay: true, timedHideFullscreen: true }, true), false);
  assert.equal(timedCardsVisible({ timedOverlay: false, timedHideFullscreen: false }, false), false);
  const section = commentKitTab().sections
    .find(({ titleKey }) => titleKey === 'commentKit.playerComments');
  const control = section.controls.find(({ path }) => path === 'timedHideFullscreen');
  assert.ok(control, 'the player section exposes the fullscreen opt-out');
  assert.equal(control.type, 'switch');
  assert.equal(control.showIf({ timedOverlay: false }), false);
  assert.equal(control.showIf({ timedOverlay: true }), true);
});

test('player cards use a past-only playback window across expiry and backwards seeks', () => {
  const index = buildTimedIndex([
    { id: 'first', text: '0:05 and 0:06' }, { id: 'second', text: '0:13' },
  ], 60);
  const displayed = (at) => findTimedComments(index, at, 5, 0).map(({ comment }) => comment.id);
  assert.deepEqual([4.9, 5, 6, 11.1, 13, 18.1, 6, NaN].map(displayed),
    [[], ['first'], ['first'], [], ['second'], [], ['first'], []]);
});

test('batch loading requests each native continuation and stops at its target', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let state = { count: 20, targetNode: 'first' };
  const requests = [];
  const outcomes = [];
  const loader = createCommentLoader(() => state, (node) => requests.push(node), (end) => outcomes.push(end));
  assert.equal(loader.start(1000), true);
  assert.equal(loader.start(1000), false);
  state = { count: 500, targetNode: 'second' };
  t.mock.timers.tick(400);
  state = { count: 1001, targetNode: 'third' };
  t.mock.timers.tick(400);
  assert.deepEqual(requests, ['first', 'second']);
  assert.deepEqual(outcomes, ['target']);
});

test('batch loading distinguishes exhaustion from a retryable stall and cancels pending work', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let state = { count: 20, targetNode: 'first' };
  const requests = [];
  const outcomes = [];
  const loader = createCommentLoader(() => state, (node) => requests.push(node), (end) => outcomes.push(end));
  const poll = (steps) => { for (let i = 0; i < steps; i++) t.mock.timers.tick(400); };
  loader.start(1000);
  poll(30);
  assert.deepEqual(outcomes, ['stalled']);
  loader.start(1000);
  state = { count: 40, targetNode: null };
  poll(30);
  assert.deepEqual(outcomes, ['stalled', 'end']);
  state = { count: 40, targetNode: 'second' };
  loader.start(1000);
  loader.stop();
  state = { count: 60, targetNode: 'third' };
  poll(30);
  assert.deepEqual(outcomes, ['stalled', 'end', 'cancelled']);
  assert.deepEqual(requests, ['first', 'first', 'second']);
});

test('panel open state persists across controller recreation and ignores malformed stored state', () => {
  let stored = 'true';
  const create = () => createPanelState(() => stored, (value) => { stored = value; });
  const first = create();
  assert.equal(first.open, false);
  first.setOpen(true);
  assert.equal(create().open, true);
  first.setOpen(false);
  assert.equal(create().open, false);
});

test('pinning follows the player height and unlocks the saved manual height', () => {
  assert.equal(panelHeightFor({ pinned: true, heightMode: 'manual', panelHeight: 400 }, 720), 720);
  assert.equal(panelHeightFor({ pinned: false, heightMode: 'manual', panelHeight: 400 }, 720), 400);
  assert.equal(panelHeightFor({ pinned: false, heightMode: 'auto', panelHeight: 400 }, 720), 720);
  assert.equal(panelHeightFor({ pinned: true, heightMode: 'auto', panelHeight: 400 }, undefined), undefined);
});

test('counts support localized grouping, decimal suffixes and digits', () => {
  for (const [text, expected] of [
    ['1.2K', 1200], ['1,234', 1234], ['1 234', 1234], ['1,2 mil', 1200],
    ['1,2 тыс.', 1200], ['2.5万', 25000], ['１２万', 120000], ['١٫٥ ألف', 1500],
    ['1,2 Mio.', 1200000], ['loved by many', 0], ['99,99', 0], ['-15', 0],
  ]) assert.equal(parseCount(text), expected, text);
  assert.equal(parseReplyCount('２万件の返信'), 20000);
  assert.equal(parseReplyCount('Show 1 234 replies'), 1234);
  assert.equal(parseTimestamp('1:02:03'), 3723);
  assert.equal(parseTimestamp('０:０５'), 5);
  assert.equal(parseTimestamp('99:99'), null);
  assert.equal(parseTimestamp('1:70:02'), null);
});

test('the progress target follows the comment total YouTube shows in its header', () => {
  const section = (text) => ({
    querySelector: (selector) => selector.includes('comments-header')
      ? { querySelector: () => (text === null ? null : { textContent: text }) }
      : null,
  });
  assert.equal(commentTotal(section('350 Comments')), 350);
  assert.equal(commentTotal(section('1.2K Comments')), 1200);
  assert.equal(commentTotal(section('1 234 комментария')), 1234);
  assert.equal(commentTotal(section('Комментарии отключены')), 0);
  assert.equal(commentTotal(section(null)), 0);
  assert.equal(commentTotal(null), 0);
  assert.equal(loadTargetFor(1000, 350), 350, 'a smaller native total replaces the limit');
  assert.equal(loadTargetFor(1000, 1200), 1000, 'a larger native total keeps the limit');
  assert.equal(loadTargetFor(1000, 0), 1000, 'an unknown total keeps the limit');
});

test('comments preserve Unicode and normalize the YouTube permalink identity', () => {
  const item = normalizeComment({ ...fresh, authorUrl: '/@channel', permalink: '/watch?v=abcdefghijk&lc=abc' });
  assert.equal(item.id, 'abc');
  assert.equal(item.authorUrl, 'https://www.youtube.com/@channel');
  assert.equal(item.text, 'Sunrise at 0:05');
  assert.equal(item.author, '林');
  assert.equal(normalizeComment({ ...fresh, text: '  ' }), null);
  assert.equal(normalizeComment({ ...fresh, authorUrl: 'javascript:alert(1)' }).authorUrl, '');
  assert.equal(dedupeComments([item, item, null, comments[1]]).length, 2);
});

test('comment avatars accept YouTube image hosts and reject other or malformed locations', () => {
  const url = 'https://yt3.ggpht.com/avatar=s48';
  assert.equal(normalizeComment({ ...fresh, avatarUrl: url }).avatarUrl, url);
  for (const avatarUrl of [undefined, 'data:image/png;base64,AA', 'http://yt3.ggpht.com/avatar',
    'https://yt3.ggpht.com.example.net/avatar', 'https://user@yt3.ggpht.com/avatar', 'https://yt3.ggpht.com:444/avatar']) {
    assert.equal(normalizeComment({ ...fresh, avatarUrl }).avatarUrl, '');
  }
});

test('a comment can carry an image attachment with no text at all', () => {
  const imageUrl = 'https://i.ytimg.com/c_exp/Ugw36nY1v6za5jvV15h4AaABAg/IMNtxuSNuqoec_webp_animated_original_aspect_ratio.webp?sqp=abc';
  const item = normalizeComment({ author: 'Jo', text: '', imageUrl, order: 1 });
  assert.equal(item.text, '');
  assert.equal(item.imageUrl, imageUrl);
  assert.equal(item.hasGif, true, 'image attachments count for the GIF filter');
  assert.equal(normalizeComment({ author: 'Jo', text: '', imageUrl: 'https://example.com/a.webp' }), null,
    'a comment with neither text nor a trusted image is dropped');
  assert.equal(normalizeComment({ ...fresh, text: '  ' }), null,
    'blank text without an image is still dropped');
});

test('comment image attachments accept YouTube image hosts and reject other or malformed locations', () => {
  const url = 'https://i.ytimg.com/c_exp/abc/hash_webp_animated.webp?sqp=1';
  assert.equal(youtubeCommentImageUrl(url), url);
  assert.equal(normalizeComment({ ...fresh, imageUrl: url }).imageUrl, url);
  for (const imageUrl of [undefined, '', 'data:image/webp;base64,AA', 'http://i.ytimg.com/a.webp',
    'https://i.ytimg.com.example.net/a.webp', 'https://user@i.ytimg.com/a.webp', 'https://i.ytimg.com:444/a.webp',
    'javascript:alert(1)']) {
    assert.equal(youtubeCommentImageUrl(imageUrl), '');
  }
});

test('extraction associates loaded replies and discards nodes left by a previous watch page', () => {
  function nativeComment(id, video, body, thread, reply = false) {
    return {
      closest(selector) {
        if (selector.includes('ytd-comment-thread-renderer')) return reply ? thread.subThread : thread;
        if (selector.startsWith('#replies')) return reply ? thread.repliesRoot : null;
        return null;
      },
      querySelectorAll(selector) {
        if (selector.startsWith('ytw-comment-image-attachment-view-model img') && id === 'image') {
          return [{ getAttribute: () => image, currentSrc: '' }];
        }
        return [];
      },
      querySelector(selector) {
        if (selector.includes('#author-thumbnail img') && id === 'top') {
          return { currentSrc: 'https://yt3.ggpht.com/top=s48', getAttribute: () => null };
        }
        if (selector.startsWith('#content-text') && body) return { textContent: body, querySelector: () => null };
        if (selector === '#published-time-text') {
          return {
            textContent: 'now',
            getAttribute: () => `/watch?v=${video}&lc=${id}`,
          };
        }
        return null;
      },
    };
  }
  const thread = { querySelector: () => ({ textContent: '1.2K replies' }), querySelectorAll: () => [loaded] };
  thread.subThread = {};
  thread.repliesRoot = { closest: () => thread };
  const top = nativeComment('top', 'video', 'A visible comment', thread);
  const loaded = nativeComment('reply', 'video', 'A loaded reply', thread, true);
  loaded.commentEntity = { author: { avatarThumbnailUrl: 'https://yt3.googleusercontent.com/reply=s48' } };
  const image = 'https://i.ytimg.com/c_exp/img/hash_webp_animated.webp?sqp=1';
  const stale = nativeComment('wrong', 'old', 'A stale comment', thread);
  const picture = nativeComment('image', 'video', '', thread);
  const root = { querySelectorAll: () => [top, loaded, stale, loaded, picture] };

  const result = extractComments(root, 'video');
  assert.deepEqual(result.comments.map(({ id, isReply, parentId, replyCount }) => [id, isReply, parentId, replyCount]), [
    ['top', false, '', 1200], ['reply', true, 'top', 0], ['image', false, '', 1200],
  ]);
  assert.equal(result.nodes.get('reply'), loaded);
  assert.deepEqual(result.comments.map(({ avatarUrl }) => avatarUrl),
    ['https://yt3.ggpht.com/top=s48', 'https://yt3.googleusercontent.com/reply=s48', '']);
  assert.equal(result.comments[2].text, '', 'an image-only comment keeps its place in the list');
  assert.equal(result.comments[2].imageUrl, image);
  const topLevel = extractComments(root, 'video', false);
  assert.deepEqual(topLevel.comments.map(({ id, replyCount }) => [id, replyCount]), [['top', 1200], ['image', 1200]]);
  assert.equal(topLevel.nodes.has('reply'), false);
});

/** In-memory keyed storage with the same semantics as GM_getValue/GM_setValue. */
function memoryStorage(initial = {}) {
  const values = { ...initial };
  return {
    values,
    read: (key) => (values[key] === undefined ? null : structuredClone(values[key])),
    write: (key, value) => { values[key] = structuredClone(value); return true; },
  };
}

test('existing comment cache entries can restore both present and missing avatars', () => {
  const avatarUrl = 'https://yt3.ggpht.com/avatar=s48';
  const store = memoryStorage();
  const cache = createCommentCache(store.read, store.write, () => 10);
  cache.put('video', [{ ...fresh, avatarUrl }, reply]);
  delete store.values['yp_comment_cache_v1_video'].comments[1].avatarUrl;
  assert.deepEqual(cache.get('video').map((item) => item.avatarUrl), [avatarUrl, '']);
});

test('a failed cache write is reported and never leaves the index ahead of the payload', () => {
  const store = memoryStorage();
  let accept = true;
  const cache = createCommentCache(store.read, (key, value) => {
    if (!accept) return false;
    return store.write(key, value);
  }, () => 10);
  assert.equal(cache.put('video', comments), true);
  accept = false;
  assert.equal(cache.put('video', comments), false, 'the write result reaches the caller');
  assert.equal(store.values['yp_comment_cache_index_v1'].videos.video, 10,
    'the index still points at the payload that was actually stored');
});

test('the cache writes only the video that changed, not every stored video', () => {
  const store = memoryStorage();
  const writes = [];
  const cache = createCommentCache(store.read, (key, value) => {
    writes.push(`${key}:${value?.comments?.length ?? 'index'}`);
    return store.write(key, value);
  }, () => 10);
  cache.put('first', comments);
  cache.put('second', comments);
  writes.length = 0;
  cache.put('first', comments);
  // One entry write for `first` plus the small index; `second` is untouched.
  assert.deepEqual(writes.map((entry) => entry.slice(0, entry.lastIndexOf(':'))).sort(), [
    'yp_comment_cache_index_v1', 'yp_comment_cache_v1_first',
  ]);
  assert.equal(store.values['yp_comment_cache_v1_second'].comments.length, comments.length);
});

test('a single-video cache entry stays independent of the index', () => {
  const store = memoryStorage();
  const cache = createCommentCache(store.read, store.write, () => 10);
  cache.put('video', comments);
  assert.equal(store.values['yp_comment_cache_index_v1'].version, 2);
  assert.equal(store.values['yp_comment_cache_v1_video'].comments.length, comments.length);
  assert.deepEqual(cache.get('video').map(({ id }) => id), comments.map(({ id }) => id));
});

test('reading a cached video writes only the index, never the comment payload', () => {
  const store = memoryStorage();
  const writes = [];
  let now = 10;
  const cache = createCommentCache(store.read, (key, value) => {
    writes.push(key);
    return store.write(key, value);
  }, () => now);
  cache.put('video', comments);
  now += 5;
  writes.length = 0;
  assert.equal(cache.get('video').length, comments.length);
  // The read refreshes LRU recency; the payload keeps its original `at` and is
  // not re-serialised on every read.
  assert.deepEqual(writes, ['yp_comment_cache_index_v1']);
  assert.equal(store.values['yp_comment_cache_index_v1'].videos.video, now);
  assert.equal(store.values['yp_comment_cache_v1_video'].at, 10);
});

test('a video that expired out of the index also loses its stored payload', () => {
  let now = 10;
  const store = memoryStorage();
  const cache = createCommentCache(store.read, store.write, () => now);
  cache.put('old', comments);
  now += 86400001;
  assert.equal(cache.get('other'), null);
  assert.equal(store.values['yp_comment_cache_v1_old'], null, 'the orphan payload is deleted');
  assert.deepEqual(store.values['yp_comment_cache_index_v1'].videos, {});
});

test('an old single-blob cache document is ignored instead of trusted', () => {
  const store = memoryStorage({
    yp_comment_cache_v1: { version: 1, videos: { legacy: { at: 5, usedAt: 5, comments } } },
  });
  const cache = createCommentCache(store.read, store.write, () => 10);
  assert.equal(cache.get('legacy'), null);
  cache.put('fresh', comments);
  assert.equal(store.values['yp_comment_cache_v1_legacy'], undefined, 'nothing migrates a v1 blob');
  assert.equal(cache.get('fresh').length, comments.length);
});

test('native translation uses the actual enabled button inside the renderer', () => {
  const button = { disabled: false, closest: () => null, getAttribute: () => null };
  const wrapper = {
    matches: () => false,
    querySelector: (selector) => selector.startsWith('button') ? button : null,
    closest: () => null,
    getAttribute: () => null,
  };
  const comment = { isConnected: true, querySelector: () => wrapper };
  assert.equal(nativeTranslate(comment), button);
  button.disabled = true;
  assert.equal(nativeTranslate(comment), null);
});

test('persistent comment cache expires, discards corrupt entries and evicts least recently used videos', () => {
  const store = memoryStorage({ yp_comment_cache_v1: { version: 9 } });
  let now = 10;
  const cache = createCommentCache(store.read, store.write, () => now);
  assert.equal(cache.get('unknown'), null);
  cache.put('old', comments);
  // Fill past the storage budget (10 videos) so the first one has to go.
  for (let i = 0; i < 24; i++) {
    now++;
    cache.put(`v${i}`, comments);
  }
  now++;
  cache.get('v23'); // refresh the newest so the oldest stays the LRU victim
  cache.put('new', comments);
  assert.equal(cache.get('v0'), null, 'the least recently used video is evicted');
  assert.equal(cache.get('old'), null, 'the very first video is gone too');
  assert.equal(cache.get('v23').length, 3, 'the recently used video survives');
  assert.equal(Object.keys(store.values['yp_comment_cache_index_v1'].videos).length, 10);
  assert.equal(store.values['yp_comment_cache_v1_v0'], null, 'an evicted entry is deleted');
  now += 86400000;
  assert.equal(cache.get('v23'), null, 'expired entries are not returned');
  cache.put('many', Array.from({ length: 2001 }, (_, order) => ({ ...comments[0], id: String(order), order })));
  assert.equal(cache.get('many').length, 2000);
});

test('a second tab keeps the videos it captured and sees the first tab entries', () => {
  const store = memoryStorage();
  const create = () => createCommentCache(store.read, store.write, () => 10);
  const first = create();
  const second = create();
  first.put('first', comments);
  second.put('second', comments);
  first.put('third', comments);
  assert.deepEqual(Object.keys(store.values['yp_comment_cache_index_v1'].videos).sort(),
    ['first', 'second', 'third']);
  assert.equal(second.get('first').length, comments.length, 'a stale in-memory index re-reads the entry');
});

test('filters, sorts and picks only the matching comments', () => {
  assert.deepEqual(filterComments(comments, { text: 'sunrise', includeReplies: false }).items, [comments[0]]);
  assert.deepEqual(filterComments(comments, { author: 'jo', minLikes: 12, hasGif: true }).items, [comments[1]]);
  assert.deepEqual(filterComments(comments, { hasLink: true, hasReply: true }).items, [comments[2]]);
  assert.deepEqual(filterComments(comments, { text: '^sunset$', regex: true }).items, [comments[2]]);
  assert.deepEqual(sortComments(comments, 'likes'), [comments[2], comments[1], comments[0]]);
  assert.deepEqual(sortComments(comments, 'oldest'), [...comments].reverse());
  assert.equal(randomComment([comments[1]], () => 0.99), comments[1]);
  assert.equal(randomComment([], () => 0.99), null);
});

test('the search text matches the author name as well as the comment body', () => {
  assert.deepEqual(filterComments(comments, { text: 'amina' }).items, [comments[2]],
    'a name finds the comment that only mentions the author');
  assert.deepEqual(filterComments(comments, { text: '林' }).items, [comments[0]]);
  assert.deepEqual(filterComments(comments, { text: '^jo$', regex: true }).items, [comments[1]],
    'an anchored pattern applies to each field, not to a joined string');
  assert.deepEqual(filterComments(comments, { text: 'sunrise' }).items, [comments[0], comments[1]],
    'the body keeps working next to the author name');
});

test('invalid, oversized and costly regexes fall back to literal matching', () => {
  for (const text of ['[', 'a'.repeat(201), '(a+)+$']) {
    const item = normalizeComment({ ...fresh, text });
    const result = filterComments([item], { text, regex: true });
    assert.equal(result.error, true);
    assert.deepEqual(result.items, [item]);
  }
});

test('highlights are text segments, preserve punctuation and ignore zero-width matches', () => {
  assert.deepEqual(highlightSegments('<b>Äpfel</b>', 'äPFEL'), [
    { text: '<b>', match: false }, { text: 'Äpfel', match: true }, { text: '</b>', match: false },
  ]);
  assert.deepEqual(highlightSegments('abc', '^', true), [{ text: 'abc', match: false }]);
});

test('pagination clamps to the available pages, treats 0 as one page, and polls require whole-comment matches', () => {
  assert.deepEqual(paginate(comments, 2, 10), { items: [comments[2]], page: 1, pages: 2, total: 3 });
  assert.deepEqual(paginate(comments, 0, 3), { items: comments, page: 0, pages: 1, total: 3 });
  assert.deepEqual(tallyOptions(comments, ['Sunrise', 'sunrise', 'sunset']), [
    { label: 'Sunrise', count: 1 }, { label: 'sunset', count: 1 },
  ]);
  assert.deepEqual(actionsFor(comments[0], null), { copy: true, permalink: false, author: false, translate: false });
});

test('a held timestamp previews from the timecode and then restores playback', () => {
  const calls = [];
  const video = {
    currentTime: 42,
    paused: false,
    play() { calls.push('play'); this.paused = false; },
    pause() { calls.push('pause'); this.paused = true; },
  };
  const player = { seekTo(seconds, allowSeekAhead) { calls.push(`seek:${seconds}:${allowSeekAhead}`); } };
  const saved = capturePlayback(video);
  assert.deepEqual(saved, { time: 42, paused: false });
  assert.equal(seekPlayer(player, video, 10), true);
  settlePlayback(player, video, saved, false);
  assert.deepEqual(calls, ['seek:10:true', 'seek:42:true', 'play'],
    'the preview seeks forward, returns to the saved position and resumes playing');
});

test('a preview of a paused video pauses again at the position it left', () => {
  const calls = [];
  const video = {
    currentTime: 17,
    paused: true,
    play() { calls.push('play'); this.paused = false; },
    pause() { calls.push('pause'); this.paused = true; },
  };
  const player = { seekTo(seconds) { calls.push(`seek:${seconds}`); } };
  const saved = capturePlayback(video);
  assert.equal(saved.paused, true);
  video.paused = false;
  settlePlayback(player, video, saved, false);
  assert.deepEqual(calls, ['seek:17', 'pause']);
  assert.equal(video.paused, true);
});

test('a short press keeps the timestamp and only restores the pause state', () => {
  const calls = [];
  const video = {
    currentTime: 90,
    paused: true,
    play() { calls.push('play'); },
    pause() { calls.push('pause'); },
  };
  const player = { seekTo(seconds) { calls.push(`seek:${seconds}`); } };
  settlePlayback(player, video, capturePlayback(video), true);
  assert.deepEqual(calls, ['pause'], 'a tap never jumps back and pauses a paused video');
});

test('a preview seek falls back to the video element when the player API is hidden', () => {
  const video = { currentTime: 0 };
  assert.equal(seekPlayer(null, video, 12.5), true);
  assert.equal(video.currentTime, 12.5);
  assert.equal(seekPlayer(null, video, -1), false);
  assert.equal(seekPlayer(null, null, 5), false);
  assert.equal(capturePlayback(null), null);
  assert.ok(HOLD_PREVIEW_MS > 0);
  assert.equal(isTimecodePreviewActive(), false);
  assert.equal(timecodePreviewAnchor(), null, 'no preview means no frozen playhead');
  assert.equal(timecodePreviewTarget(), null, 'no preview means no timestamp to reveal');
});

test('timestamps ignore URLs and malformed values, dedupe and honor duration', () => {
  assert.deepEqual(parseTimestamps('0:05 https://example.org/0:06 #0:05 99:99 1:02:03 9:00', 4000), [
    { raw: '0:05', seconds: 5 }, { raw: '9:00', seconds: 540 }, { raw: '1:02:03', seconds: 3723 },
  ]);
  assert.deepEqual(parseTimestamps('0:05 0:06', 5), [{ raw: '0:05', seconds: 5 }]);
});

test('a timestamp glued into a range or an identifier stays plain text', () => {
  // A dash or a dot next to a time is a sentence separator (`see 1:20 - 1:30`),
  // but a plus, a slash or a letter joins it into one token.
  assert.deepEqual(parseTimestamps('1-0:05 0:05-1 1.0:05 +0:05 /0:05 v0:05', 4000), []);
  assert.deepEqual(parseTimestamps('see 1:20 - 1:30, then 0:05.', 4000), [
    { raw: '0:05', seconds: 5 }, { raw: '1:20', seconds: 80 }, { raw: '1:30', seconds: 90 },
  ]);
});

test('inline timestamp segments keep every occurrence and the text around it', () => {
  assert.deepEqual(timestampSegments('intro 0:05 then 0:05 again', 60), [
    { text: 'intro ', seconds: null },
    { text: '0:05', seconds: 5 },
    { text: ' then ', seconds: null },
    { text: '0:05', seconds: 5 },
    { text: ' again', seconds: null },
  ]);
  assert.deepEqual(timestampSegments('see https://example.org/0:06 and 99:99', 60),
    [{ text: 'see https://example.org/0:06 and 99:99', seconds: null }],
    'URLs and out-of-range values stay plain text');
  assert.deepEqual(timestampSegments('watch #0:07', 60),
    [{ text: 'watch #', seconds: null }, { text: '0:07', seconds: 7 }],
    'a hash-prefixed time is still a time, matching the timestamp index');
  assert.deepEqual(timestampSegments('0:05 9:00', Infinity),
    [{ text: '0:05', seconds: 5 }, { text: ' ', seconds: null }, { text: '9:00', seconds: 540 }]);
});

test('the timed index finds nearby comments once and buckets the duration endpoint safely', () => {
  const other = normalizeComment({ ...fresh, text: '0:04 0:06 0:10', order: 3 });
  const index = buildTimedIndex([comments[0], other], 10);
  assert.deepEqual(findTimedComments(index, 5).map(({ comment, seconds }) => [comment.id, seconds]),
    [[other.id, 4], [comments[0].id, 5]]);
  assert.deepEqual(heatmapBuckets(index, 10, 2), [
    { start: 4, percent: 25, entries: [{ comment: other, seconds: 4 }] },
    { start: 5, percent: 75, entries: [{ comment: comments[0], seconds: 5 }, { comment: other, seconds: 6 }] },
  ]);
  assert.deepEqual(heatmapBuckets(index, Infinity), []);
  const [end] = heatmapBuckets([{ comment: other, seconds: 10 }], 10, 2);
  assert.equal(end.start, 10);
  assert.equal(end.percent, 75);
});

test('transcript normalization and cache respect video, language and duplicate text', () => {
  const one = normalizeSegment('0:05', ' 同じ ', 0);
  const two = normalizeSegment('0:10', '同じ', 1);
  assert.deepEqual(one, { start: 5, text: '同じ', order: 0 });
  assert.equal(normalizeSegment('99:99', 'invalid', 0), null);
  const cache = createTranscriptCache();
  cache.put('v', 'ja', [one, two]);
  assert.deepEqual(cache.get('v', 'ja'), [one, two]);
  assert.equal(cache.get('v', 'en'), null);
  assert.equal(cache.get('other', 'ja'), null);
});

test('exports preserve the same ordered records, quote CSV and use safe filenames', () => {
  const values = [{ start: 5, text: 'a,"文"\nb', order: 8 }];
  assert.equal(toCSV(values, 'transcript'), '\ufeffstart,text\r\n5,"a,""文""\nb"\r\n');
  assert.deepEqual(JSON.parse(toJSON(values, 'transcript')), [{ start: 5, text: 'a,"文"\nb' }]);
  assert.equal(toTXT(values, 'transcript'), '0:05 a,"文"\nb');
  assert.equal(toCSV([], 'comments'), '');
  assert.equal(toCSV([{ author: '=2+3', text: '+command' }], 'comments').includes("'=2+3,'+command"), true);
  assert.match(exportFilename('transcript', '../unsafe: ID', 'csv', new Date('2026-11-26T00:00:01.002Z')),
    /^youtube-plus-transcript-unsafe-ID-2026-11-26-00-00-01-002\.csv$/);
});

test('plain text export includes likes and reply counts', () => {
  assert.equal(toTXT([comments[2]], 'comments'), 'Amina · Likes: 2400 · Replies: 6\nSUNSET');
});

test('exports carry the comment image attachment link', () => {
  const imageUrl = 'https://i.ytimg.com/c_exp/abc/hash_webp_animated.webp?sqp=1';
  const item = normalizeComment({ author: 'Jo', text: 'look', imageUrl, order: 0 });
  const [json] = JSON.parse(toJSON([item], 'comments'));
  assert.equal(json.imageUrl, imageUrl);
  assert.match(toCSV([item], 'comments'), /imageUrl/);
  assert.equal(toTXT([item], 'comments'), 'Jo · Likes: 0 · Replies: 0\nlook\n' + imageUrl);
});

test('a settings-driven open sync does not persist', () => {
  let writes = 0;
  const state = createPanelState(() => false, () => { writes += 1; });
  state.setOpen(true, { persist: false });
  assert.equal(state.open, true);
  assert.equal(writes, 0);
  state.setOpen(false);
  assert.equal(writes, 1, 'the in-page toggle still persists');
});

test('setting the same open state never writes', () => {
  let writes = 0;
  const state = createPanelState(() => true, () => { writes += 1; });
  state.setOpen(true, { persist: true });
  assert.equal(writes, 0);
});

test('each timestamp keeps the most-liked comments up to the limit', () => {
  const index = buildTimedIndex([
    { id: 'a', text: '0:05', likeCount: 4, order: 0 },
    { id: 'b', text: '0:05', likeCount: 90, order: 1 },
    { id: 'c', text: '0:05', likeCount: 12, order: 2 },
    { id: 'd', text: '0:20', likeCount: 1, order: 3 },
  ], 60);
  assert.deepEqual(limitTimedIndex(index, { limit: 2 }).map(({ comment }) => comment.id), ['b', 'c', 'd']);
  assert.deepEqual(limitTimedIndex(index, { limit: 0 }).map(({ comment }) => comment.id), ['b', 'c', 'a', 'd'],
    '0 keeps every comment but still applies the chosen order');
  assert.deepEqual(limitTimedIndex(index, { limit: 2, sort: 'oldest' }).map(({ comment }) => comment.id),
    ['c', 'b', 'd']);
});

test('a single-comment timestamp is never reordered or dropped', () => {
  const index = buildTimedIndex([{ id: 'solo', text: '0:05', likeCount: 0, order: 0 }], 60);
  assert.deepEqual(limitTimedIndex(index, { limit: 2 }).map(({ comment }) => comment.id), ['solo']);
});

test('timedIndexFor applies the settings to the built index', () => {
  const comments = [
    { id: 'a', text: '0:05', likeCount: 1, order: 0 },
    { id: 'b', text: '0:05', likeCount: 5, order: 1 },
    { id: 'c', text: '0:05', likeCount: 3, order: 2 },
  ];
  assert.deepEqual(timedIndexFor(comments, 60, { timestampLimit: 2, timestampSort: 'likes' })
    .map(({ comment }) => comment.id), ['b', 'c']);
  assert.deepEqual(timedIndexFor(comments, 60, { timestampLimit: 0, timestampSort: 'newest' })
    .map(({ comment }) => comment.id), ['a', 'b', 'c']);
});

test('comments per timestamp and their order are schema settings with preview controls', () => {
  const fields = commentKitFields();
  const defaults = defaultsOf(fields);
  assert.equal(defaults.timestampLimit, 2);
  assert.equal(defaults.timestampSort, 'likes');
  assert.equal(normalizeFields(fields, { timestampLimit: -5 }).timestampLimit, 0);
  assert.equal(normalizeFields(fields, { timestampLimit: 999 }).timestampLimit, 20);
  assert.equal(normalizeFields(fields, { timestampSort: 'random' }).timestampSort, 'likes');
  const section = commentKitTab().sections
    .find(({ titleKey }) => titleKey === 'commentKit.comments');
  const limit = section.controls.find(({ path }) => path === 'timestampLimit');
  assert.ok(limit);
  assert.equal(limit.type, 'number');
  assert.deepEqual([limit.min, limit.max], [0, 20]);
  const order = section.controls.find(({ path }) => path === 'timestampSort');
  assert.ok(order);
  assert.equal(order.type, 'select');
  assert.deepEqual(order.options.map(({ value }) => value), ['likes', 'newest', 'oldest', 'replies', 'author']);
});

test('the Timeline releases translation targets of the rows a rebuild replaces', () => {
  const source = readFileSync(
    new URL('../src/features/commentKit/timed-view.js', import.meta.url), 'utf8',
  );
  // releaseEntries must receive the wrappers that own a row (timedRows/entry.row),
  // never the bare timestamp index, whose entries carry no content.
  assert.match(source, /releaseEntries\(timedRows\)/);
  assert.doesNotMatch(source, /releaseEntries\(entries\)/);
});

test('a limited index keeps playback lookups and dedupe intact', () => {
  const index = limitTimedIndex(buildTimedIndex([
    { id: 'both', text: '0:05 and 0:06', likeCount: 9, order: 0 },
    { id: 'low', text: '0:05', likeCount: 1, order: 1 },
    { id: 'other', text: '0:13', likeCount: 3, order: 2 },
  ], 60), { limit: 1, sort: 'likes' });
  assert.deepEqual(findTimedComments(index, 5.5, 5, 0).map(({ comment }) => comment.id), ['both']);
  assert.deepEqual(findTimedComments(index, 5.5, 5, 8).map(({ comment }) => comment.id), ['both', 'other']);
  assert.deepEqual(index.map(({ seconds }) => seconds), [5, 6, 13], 'stays ordered by seconds');
});

test('the comment source setting defaults to auto and rejects unknown values', () => {
  const fields = commentKitFields();
  assert.equal(defaultsOf(fields).source, 'auto');
  assert.equal(normalizeFields(fields, { source: 'api' }).source, 'api');
  assert.equal(normalizeFields(fields, { source: 'native' }).source, 'native');
  assert.equal(normalizeFields(fields, { source: 'nonsense' }).source, 'auto');
});

test('the source select sits in the comments section with its three modes', () => {
  const section = commentKitTab().sections.find(({ titleKey }) => titleKey === 'commentKit.comments');
  const select = section.controls.find(({ path }) => path === 'source');
  assert.ok(select);
  assert.equal(select.type, 'select');
  assert.equal(select.labelKey, 'commentKit.source');
  assert.equal(select.hintKey, 'commentKit.sourceHint');
  assert.deepEqual(select.options.map(({ value }) => value), ['auto', 'native', 'api']);
  assert.deepEqual(select.options.map(({ labelKey }) => labelKey),
    ['commentKit.sourceAuto', 'commentKit.sourceNative', 'commentKit.sourceApi']);
});

test('the native loader reacts to DOM growth instead of waiting for the next poll', async () => {
  let count = 0;
  let reads = 0;
  const callbacks = [];
  const source = createNativeSource({
    read: () => { reads += 1; return { count, targetNode: {}, ready: true }; },
    request: () => {},
    onEnd: () => {},
    observe: (notify) => { callbacks.push(notify); return () => {}; },
  });
  source.load(3);
  assert.equal(reads >= 1, true);
  count = 1;
  callbacks.at(-1)();
  await new Promise((done) => setTimeout(done, 0));
  assert.ok(reads >= 2, 'growth triggers another read without a timer tick');
  source.stop();
});

test('a stopped native source ignores a late DOM-growth notification', async () => {
  let count = 0;
  let requests = 0;
  let notify;
  const source = createNativeSource({
    read: () => ({ count, targetNode: {}, ready: true }),
    request: () => { requests += 1; },
    onEnd: () => {},
    observe: (callback) => { notify = callback; return () => {}; },
  });
  source.load(5);
  source.stop();
  count = 2;
  notify();
  await new Promise((done) => setTimeout(done, 0));
  assert.equal(requests, 1, 'no request after stop');
  assert.equal(source.active, false);
});

test('a growth read queued before stop never runs after it', async () => {
  let count = 0;
  let reads = 0;
  let notify;
  const source = createNativeSource({
    read: () => { reads += 1; return { count, targetNode: {}, ready: true }; },
    request: () => {},
    onEnd: () => {},
    observe: (callback) => { notify = callback; return () => {}; },
  });
  source.load(5);
  const before = reads;
  count = 1;
  notify();
  source.stop();
  await new Promise((done) => setTimeout(done, 0));
  assert.equal(reads, before, 'the queued read was dropped with the load');
});

test('auto uses the API on watch pages and native everywhere else', () => {
  assert.equal(selectSource('auto', { watch: true, live: false }), 'api');
  assert.equal(selectSource('auto', { watch: false, live: false }), 'native');
  assert.equal(selectSource('auto', { watch: true, live: true }), 'native');
  assert.equal(selectSource('api', { watch: false, live: false }), 'native');
  assert.equal(selectSource('native', { watch: true, live: false }), 'native');
  assert.equal(selectSource('api', { watch: true, live: false }), 'api');
});

test('two API failures without a success switch the session to native', () => {
  const state = { failures: 0, forced: false };
  recordResult(state, false);
  assert.equal(state.forced, false);
  recordResult(state, false);
  assert.equal(state.forced, true);
  recordResult(state, true);
  assert.equal(state.failures, 0);
  assert.equal(state.forced, false);
});

test('a native load that cannot start yet is held until the section renders', () => {
  assert.equal(holdTarget('native', { targetNode: null }, 120), 120);
  assert.equal(holdTarget('native', { targetNode: {} }, 120), 0);
  assert.equal(holdTarget('api', { targetNode: null }, 120), 0);
  assert.equal(holdTarget('native', {}, 0), 0);
});

test('a fallback continues the interrupted load instead of shrinking it', () => {
  assert.equal(fallbackTarget(120, { count: 80 }), 120);
  assert.equal(fallbackTarget(120, { count: 120 }), 0);
  assert.equal(fallbackTarget(0, { count: 0 }), 0);
  assert.equal(fallbackTarget(undefined, { count: 5 }), 0);
  assert.equal(fallbackTarget('60', { count: 20 }), 60);
});

test('a forced fallback outranks an explicit API choice until a success resets it', () => {
  const health = { failures: 0, forced: false };
  assert.equal(preferredSource(health, 'api', { watch: true, live: false }), 'api');
  recordResult(health, false);
  recordResult(health, false);
  assert.equal(preferredSource(health, 'api', { watch: true, live: false }), 'native');
  recordResult(health, true);
  assert.equal(preferredSource(health, 'api', { watch: true, live: false }), 'api');
});
