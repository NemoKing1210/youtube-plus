import test from 'node:test';
import assert from 'node:assert/strict';
import {
  feedSurfaceFor,
  isSurfaceEnabled,
  mergeOriginalOrder,
  planOrder,
  sortItems,
} from '../src/features/feed/sort.js';

const item = (id, seconds, views, index) => ({ node: { id }, seconds, views, index });
const ids = (items) => items.map(({ node }) => node.id);

test('longest sorts descending and keeps ties in DOM order', () => {
  const items = [
    item('a', 60, 10, 0),
    item('b', 300, 10, 1),
    item('c', 60, 10, 2),
    item('d', 300, 10, 3),
  ];
  assert.deepEqual(ids(sortItems(items, 'longest')), ['b', 'd', 'a', 'c']);
});

test('shortest sorts ascending and keeps ties in DOM order', () => {
  const items = [item('a', 60, 0, 0), item('b', 30, 0, 1), item('c', 60, 0, 2)];
  assert.deepEqual(ids(sortItems(items, 'shortest')), ['b', 'a', 'c']);
});

test('views sorts descending', () => {
  const items = [item('a', 1, 10, 0), item('b', 1, 300, 1), item('c', 1, 60, 2)];
  assert.deepEqual(ids(sortItems(items, 'views')), ['b', 'c', 'a']);
});

test('default keeps the input order untouched', () => {
  const items = [item('a', 5, 5, 0), item('b', 9, 9, 1)];
  assert.deepEqual(ids(sortItems(items, 'default')), ['a', 'b']);
});

test('an unparsed value always sorts after a parsed one', () => {
  const items = [item('unknown', null, null, 0), item('known', 60, 100, 1)];
  for (const mode of ['longest', 'shortest', 'views']) {
    assert.deepEqual(ids(sortItems(items, mode)), ['known', 'unknown'], mode);
  }
});

test('unparsed values keep their relative DOM order', () => {
  const items = [item('u1', null, null, 0), item('u2', null, null, 1), item('k', 10, 10, 2)];
  assert.deepEqual(ids(sortItems(items, 'shortest')), ['k', 'u1', 'u2']);
});

test('feed surfaces come from the route, never from the DOM', () => {
  for (const [path, surface] of [
    ['/', 'home'],
    ['/feed/subscriptions', 'subscriptions'],
    ['/feed/subscriptions/', 'subscriptions'],
    ['/@handle/videos', 'channel'],
    ['/channel/UC123/videos', 'channel'],
    ['/c/name/videos', 'channel'],
    ['/user/name/videos', 'channel'],
  ]) {
    assert.equal(feedSurfaceFor(path), surface, path);
  }
  for (const path of ['/watch', '/results', '/playlist', '/feed/channels', '/@handle', '/@handle/shorts', '']) {
    assert.equal(feedSurfaceFor(path), null, path);
  }
});

test('a surface is enabled only when its switch is on', () => {
  const all = { home: true, subscriptions: true, channel: true };
  assert.equal(isSurfaceEnabled('home', all), true);
  assert.equal(isSurfaceEnabled('home', { ...all, home: false }), false);
  assert.equal(isSurfaceEnabled('channel', null), false);
  assert.equal(isSurfaceEnabled('nope', all), false);
});

test('restore keeps YouTube order and appends cards loaded since', () => {
  const [a, b, c, d] = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  assert.deepEqual(mergeOriginalOrder([a, b, c], [a, c, b]), [a, b, c]);
  assert.deepEqual(mergeOriginalOrder([a, b], [a, b, c, d]), [a, b, c, d]);
  assert.deepEqual(mergeOriginalOrder([a, b, c], [a, c]), [a, c]);
  assert.deepEqual(mergeOriginalOrder(null, [b, a]), [b, a]);
  assert.deepEqual(mergeOriginalOrder([], [b, a]), [b, a]);
});

test('the planned order comes from the recorded order, never from the DOM', () => {
  const [a, b, c] = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const read = (node) => ({ seconds: { a: 30, b: 60, c: 10 }[node.id], views: 0 });
  const names = (nodes) => nodes.map((node) => node.id);
  // Planning twice after an apply must not move anything: the result is a
  // function of the recorded order alone, so an already-sorted grid is a no-op.
  assert.deepEqual(names(planOrder([a, b, c], 'longest', read)), ['b', 'a', 'c']);
  assert.deepEqual(names(planOrder([a, b, c], 'longest', read)), ['b', 'a', 'c']);
  assert.deepEqual(names(planOrder([a, b, c], 'shortest', read)), ['c', 'a', 'b']);
  // Default keeps YouTube's recorded order as-is.
  assert.deepEqual(names(planOrder([a, b, c], 'default', read)), ['a', 'b', 'c']);
  // The returned list is independent, so callers cannot mutate the record.
  const planned = planOrder([a, b, c], 'default', read);
  planned.reverse();
  assert.deepEqual(names(planOrder([a, b, c], 'default', read)), ['a', 'b', 'c']);
});
