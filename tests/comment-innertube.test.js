import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  continuationToken, looksLikeLink, parsePage, parseReplies, replyParentId,
} from '../src/features/commentKit/innertube.js';

const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url)));

test('the synthesized token matches YouTube bytes for Top and Newest', () => {
  assert.equal(continuationToken('dQw4w9WgXcQ'),
    'Eg0SC2RRdzR3OVdnWGNRGAYyJSIRIgtkUXc0dzlXZ1hjUTAAeAJCEGNvbW1lbnRzLXNlY3Rpb24=');
  assert.equal(continuationToken('dQw4w9WgXcQ', 1),
    'Eg0SC2RRdzR3OVdnWGNRGAYyJSIRIgtkUXc0dzlXZ1hjUTABeAJCEGNvbW1lbnRzLXNlY3Rpb24=');
});

test('a first page yields normalized records, a total and the next token', () => {
  const page = parsePage(fixture('innertube-first'));
  assert.equal(page.malformed, false);
  assert.equal(page.comments.length, 20);
  assert.equal(page.next, 'next-token-20');
  assert.equal(page.total, 2463152);
  const first = page.comments[0];
  assert.equal(first.isReply, false);
  assert.equal(first.parentId, '');
  assert.match(first.permalink, /^https:\/\/www\.youtube\.com\/watch\?v=dQw4w9WgXcQ&lc=/u);
  assert.equal(first.id, 'Ugxx0000000001AaABAg');
  assert.equal(first.author, '@user01');
  assert.equal(first.authorUrl, 'https://www.youtube.com/@user01');
  assert.ok(first.avatarUrl.startsWith('https://yt3.'));
  assert.equal(first.likeText, '572K');
  assert.equal(first.likeCount, 572000);
  assert.equal(first.replyCount, 745);
  assert.equal(typeof first.privileged, 'boolean');
  assert.equal(first.hasLink, false);
  assert.equal(first.order, 0);
});

test('reply tokens are indexed by top-level comment id', () => {
  const page = parsePage(fixture('innertube-first'));
  assert.equal(page.replyTokens.get('Ugxx0000000001AaABAg'), 'reply-token-1');
  assert.ok(page.comments.some((comment) => comment.id === 'Ugxx0000000001AaABAg'));
});

test('a later page has no header total and keeps the next token', () => {
  const page = parsePage(fixture('innertube-page'));
  assert.equal(page.malformed, false);
  assert.equal(page.comments.length, 20);
  assert.equal(page.total, 0);
  assert.equal(page.next, 'next-token-38');
  assert.ok(page.comments.some((comment) => comment.privileged));
});

test('a replies page marks replies with the parent id and reports more pages', () => {
  const page = parseReplies(fixture('innertube-replies'));
  assert.equal(page.malformed, false);
  assert.equal(page.comments.length, 9);
  for (const reply of page.comments) {
    assert.equal(reply.isReply, true);
    assert.ok(reply.parentId);
  }
  assert.equal(page.comments[0].parentId, 'Ugxx0000000001AaABAg');
  assert.equal(page.more, 'more-token-39');
});

test('a reply page uses the parent that owns its token when the id has no dot', () => {
  const page = parseReplies({
    onResponseReceivedEndpoints: [{ appendContinuationItemsAction: { continuationItems: [
      { commentViewModel: { commentViewModel: {
        commentKey: 'r-e', commentSurfaceKey: 'r-s', commentId: 'PlainReply',
      } } },
    ] } }],
    frameworkUpdates: { entityBatchUpdate: { mutations: [
      { entityKey: 'r-e', payload: { commentEntityPayload: {
        key: 'r-e',
        properties: { commentId: 'PlainReply', content: { content: 'x' }, replyLevel: 1 },
        author: { displayName: 'A' },
        toolbar: {},
      } } },
      { entityKey: 'r-s', payload: { commentSurfaceEntityPayload: { key: 'r-s' } } },
    ] } },
  }, 'ParentId');
  assert.equal(page.comments[0].parentId, 'ParentId');
});

test('a liked comment keeps its like count when YouTube reports it as liked', () => {
  const page = parsePage({
    onResponseReceivedEndpoints: [{ appendContinuationItemsAction: { continuationItems: [
      { commentThreadRenderer: { commentViewModel: { commentViewModel: {
        commentKey: 'l-e', commentSurfaceKey: 'l-s', commentId: 'liked',
      } } } },
    ] } }],
    frameworkUpdates: { entityBatchUpdate: { mutations: [
      { entityKey: 'l-e', payload: { commentEntityPayload: {
        key: 'l-e',
        properties: { commentId: 'liked', content: { content: 'x' }, replyLevel: 0 },
        author: { displayName: 'A' },
        toolbar: { likeCountLiked: '12' },
      } } },
      { entityKey: 'l-s', payload: { commentSurfaceEntityPayload: { key: 'l-s' } } },
    ] } },
  });
  assert.equal(page.comments[0].likeText, '12');
  assert.equal(page.comments[0].likeCount, 12);
});

test('an image-only comment with no text survives parsing', () => {
  const page = parsePage({
    onResponseReceivedEndpoints: [{ appendContinuationItemsAction: { continuationItems: [
      { commentThreadRenderer: { commentViewModel: { commentViewModel: {
        commentKey: 'gif-e', commentSurfaceKey: 'gif-s', commentId: 'gif-1',
      } } } },
    ] } }],
    frameworkUpdates: { entityBatchUpdate: { mutations: [
      { entityKey: 'gif-e', payload: { commentEntityPayload: {
        key: 'gif-e',
        properties: { commentId: 'gif-1', content: { content: '' }, replyLevel: 0 },
        author: { displayName: 'G' },
        toolbar: {},
      } } },
      { entityKey: 'gif-s', payload: { commentSurfaceEntityPayload: {
        key: 'gif-s',
        imageAttachmentViewModel: { commentImageAttachmentViewModel: {
          image: { sources: [{ url: 'https://yt3.ggpht.com/gif.png' }] },
        } },
      } } },
    ] } },
  });
  assert.equal(page.malformed, false);
  assert.equal(page.comments.length, 1);
  assert.equal(page.comments[0].text, '');
  assert.equal(page.comments[0].imageUrl, 'https://yt3.ggpht.com/gif.png');
  assert.equal(page.comments[0].hasGif, true);
});

test('a video with no comments parses as a clean empty page', () => {
  const page = parsePage({ onResponseReceivedEndpoints: [
    { reloadContinuationItemsCommand: { continuationItems: [] } },
  ], frameworkUpdates: { entityBatchUpdate: { mutations: [] } } });
  assert.deepEqual(page.comments, []);
  assert.equal(page.next, '');
  assert.equal(page.total, 0);
  assert.equal(page.malformed, false);
});

test('a response without comment payloads is flagged malformed', () => {
  assert.equal(parsePage({}).malformed, true);
  assert.equal(parsePage({ contents: {} }).malformed, true);
  assert.equal(parseReplies({}).malformed, true);
});

test('link detection follows the native hasLink rule', () => {
  assert.equal(looksLikeLink('see https://example.com'), true);
  assert.equal(looksLikeLink('see www.example.com'), true);
  assert.equal(looksLikeLink('watch youtu.be/xyz'), true);
  assert.equal(looksLikeLink('plain words'), false);
});

test('reply parent ids come from the dotted id prefix', () => {
  assert.equal(replyParentId('Parent.AbC123'), 'Parent');
  assert.equal(replyParentId('Plain'), '');
});
