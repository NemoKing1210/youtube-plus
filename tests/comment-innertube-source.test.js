import assert from 'node:assert/strict';
import test from 'node:test';
import { createInnerTubeSource, pageLanguage } from '../src/features/commentKit/innertube-source.js';
import { continuationToken } from '../src/features/commentKit/innertube.js';

// A minimal page in the shape Task 1's parser reads: one continuation
// renderer carries the next token, and each comment is an entity mutation
// paired with its view model. `kind` selects thread items (top-level page)
// or bare view-model items (reply page).
const pageJson = (ids, next = '', kind = 'thread') => ({
  onResponseReceivedEndpoints: [{ appendContinuationItemsAction: { continuationItems: [
    ...ids.map((id) => (kind === 'thread'
      ? { commentThreadRenderer: { commentViewModel: { commentViewModel: {
        commentKey: `${id}-e`, commentSurfaceKey: `${id}-s`, commentId: id,
      } } } }
      : { commentViewModel: { commentViewModel: {
        commentKey: `${id}-e`, commentSurfaceKey: `${id}-s`, commentId: id,
      } } })),
    ...(next ? [{ continuationItemRenderer: { continuationEndpoint: {
      continuationCommand: { token: next },
    } } }] : []),
  ] } }],
  frameworkUpdates: { entityBatchUpdate: { mutations: ids.flatMap((id) => [
    { entityKey: `${id}-e`, payload: { commentEntityPayload: {
      key: `${id}-e`,
      properties: { commentId: id, content: { content: id }, replyLevel: 0 },
      author: { displayName: 'A' },
      toolbar: {},
    } } },
    { entityKey: `${id}-s`, payload: { commentSurfaceEntityPayload: { key: `${id}-s` } } },
  ]) } },
});

test('the source follows next tokens until the configured target', async () => {  const calls = [];
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11),
    language: () => 'en',
    request: async (token, { language }) => {
      calls.push({ token, language });
      return calls.length === 1 ? pageJson(['a', 'b'], 'p2') : pageJson(['c', 'd']);
    },
  });
  const pages = [];
  source.onPage = (page) => pages.push(page.comments.map((c) => c.id));
  await source.start({ target: 4 });
  assert.equal(source.done, true);
  assert.deepEqual(pages, [['a', 'b'], ['c', 'd']]);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].language, 'en');
});

test('stop aborts the in-flight request and keeps what already arrived', async () => {
  let release;
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: () => new Promise((resolve) => { release = () => resolve(pageJson(['a'], 'p2')); }),
  });
  const pages = [];
  source.onPage = (page) => pages.push(page.comments.length);
  const started = source.start({ target: 10 });
  await new Promise((done) => setTimeout(done, 0));
  source.stop();
  release();
  await started;
  assert.equal(pages.length, 0);
});

test('a failed first page rejects with a stable reason', async () => {
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: async () => { throw Object.assign(new Error('HTTP 403'), { status: 403 }); },
  });
  await assert.rejects(source.start({ target: 10 }), /http|malformed/i);
});

test('an unparsable page rejects with a malformed reason', async () => {
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: async () => ({}),
  });
  await assert.rejects(source.start({ target: 10 }), /malformed/i);
});

test('a clean empty page is a successful end, not a failure', async () => {
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: async () => ({ onResponseReceivedEndpoints: [
      { reloadContinuationItemsCommand: { continuationItems: [] } },
    ] }),
  });
  const pages = [];
  source.onPage = (page) => pages.push(page.comments.length);
  await source.start({ target: 10 });
  assert.deepEqual(pages, [0]);
  assert.equal(source.done, true);
});

test('the page language falls back to en', () => {
  assert.equal(pageLanguage({ documentElement: { lang: 'ru-RU' } }), 'ru');
  assert.equal(pageLanguage({ documentElement: { lang: '' } }), 'en');
  assert.equal(pageLanguage({}), 'en');
});

test('a resumed load continues from the session cursor instead of page one', async () => {
  const calls = [];
  const pages = {
    [continuationToken('v'.repeat(11), 0)]: pageJson(['a', 'b'], 'p2'),
    p2: pageJson(['c', 'd'], 'p3'),
    p3: pageJson(['e', 'f']),
  };
  const request = async (token) => { calls.push(token); return pages[token]; };
  const first = createInnerTubeSource({ videoId: 'v'.repeat(11), language: () => 'en', request });
  await first.start({ target: 2 });
  assert.deepEqual(calls, [expectFirstToken()]);
  assert.equal(first.nextToken(), 'p2');
  assert.equal(first.count, 2);

  const second = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en', request,
    resume: { token: first.nextToken(), loaded: first.count },
  });
  await second.start({ target: 6 });
  assert.deepEqual(calls, [expectFirstToken(), 'p2', 'p3']);
  assert.equal(second.count, 6, 'the loaded count carries across loads');
});

const expectFirstToken = () => continuationToken('v'.repeat(11), 0);

test('a failure after good pages keeps them and reports the error', async () => {
  let calls = 0;
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: async () => {
      calls += 1;
      if (calls === 1) return pageJson(['a', 'b'], 'p2');
      throw Object.assign(new Error('HTTP 500'), { status: 500 });
    },
  });
  const pages = [];
  source.onPage = (page) => pages.push(page.comments.map((c) => c.id));
  await assert.rejects(source.start({ target: 10 }), /HTTP 500/);
  assert.deepEqual(pages, [['a', 'b']], 'the good page reached the caller before the failure');
  assert.equal(source.count, 2);
  assert.equal(source.nextToken(), 'p2', 'the cursor stays on the page that failed');
});

test('the page language reaches the request as hl', async () => {
  const seen = [];
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'ru',
    request: async (token, { language }) => { seen.push(language); return pageJson(['a']); },
  });
  await source.start({ target: 1 });
  assert.deepEqual(seen, ['ru']);
});

test('a feed that repeats a continuation stops instead of looping', async () => {
  const calls = [];
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: async (token) => {
      calls.push(token);
      // Every page hands out the same "next" token and one new comment.
      return pageJson([`c${calls.length}`], 'same-token');
    },
  });
  await source.start({ target: 100 });
  assert.equal(calls.length, 2, 'the repeated token is never requested');
  assert.equal(source.done, true);
  assert.equal(source.exhausted, false, 'the next load may still continue');
});

test('a finished feed starts no further request and reports exhaustion', async () => {
  const calls = [];
  const request = async (token) => {
    calls.push(token);
    return pageJson(['a', 'b']);
  };
  const first = createInnerTubeSource({ videoId: 'v'.repeat(11), language: () => 'en', request });
  await first.start({ target: 10 });
  assert.equal(calls.length, 1);
  assert.equal(first.exhausted, true);
  assert.equal(first.nextToken(), '');
  // "Load more" after the feed ended must not download it from the top again.
  const second = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en', request,
    resume: { token: first.nextToken(), loaded: first.count },
  });
  await second.start({ target: 20 });
  assert.equal(calls.length, 1, 'the resume of an ended feed makes no request');
  assert.equal(second.done, true);
  assert.equal(second.exhausted, true);
});

test('a page that adds nothing but keeps a token does not spin', async () => {
  let calls = 0;
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: async () => {
      calls += 1;
      return pageJson([], `token-${calls}`);
    },
  });
  await source.start({ target: 50 });
  assert.equal(calls, 1);
  assert.equal(source.done, true);
});

test('a feed that never ends stops at the request cap', async () => {
  let calls = 0;
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: async (token) => {
      calls += 1;
      // Every page adds one comment and a fresh token: only the cap can stop it.
      return pageJson([`id${calls}`], `next-${calls}`);
    },
  });
  await source.start({ target: Infinity });
  assert.equal(calls, 100);
  assert.equal(source.done, true);
  assert.equal(source.exhausted, false, 'the capped feed may continue on the next load');
  assert.equal(source.nextToken(), 'next-100');
});

test('reply pages are fetched through the stored token for the parent', async () => {
  const requests = [];
  const source = createInnerTubeSource({
    videoId: 'v'.repeat(11), language: () => 'en',
    request: async (token) => {
      requests.push(token);
      if (requests.length === 1) {
        return {
          onResponseReceivedEndpoints: [{ appendContinuationItemsAction: { continuationItems: [
            { commentThreadRenderer: {
              commentViewModel: { commentViewModel: {
                commentKey: 'a-e', commentSurfaceKey: 'a-s', commentId: 'a',
              } },
              replies: { commentRepliesRenderer: { contents: [{ continuationItemRenderer: {
                continuationEndpoint: { continuationCommand: { token: 'reply-a' } },
              } }] } },
            } },
          ] } }],
          frameworkUpdates: { entityBatchUpdate: { mutations: [
            { entityKey: 'a-e', payload: { commentEntityPayload: {
              key: 'a-e',
              properties: { commentId: 'a', content: { content: 'a' }, replyLevel: 0 },
              author: { displayName: 'A' },
              toolbar: {},
            } } },
            { entityKey: 'a-s', payload: { commentSurfaceEntityPayload: { key: 'a-s' } } },
          ] } },
        };
      }
      return pageJson(['a.r1'], '', 'reply');
    },
  });
  await source.start({ target: 1 });
  const replies = await source.reply('a');
  assert.equal(requests[1], 'reply-a');
  assert.deepEqual(replies.comments.map((c) => c.id), ['a.r1']);
  assert.equal(replies.comments[0].parentId, 'a');
  assert.equal(replies.more, '');
  assert.equal(replies.malformed, false);
});
