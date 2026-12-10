import test from 'node:test';
import assert from 'node:assert/strict';
import { durationOf, parseDurationText, parseViewText } from '../src/features/feed/parse.js';

/** A card stub whose querySelectorAll answers the selector parts it is given. */
function cardWith(nodes) {
  return {
    querySelectorAll(selector) {
      return String(selector).split(',').flatMap((part) => nodes[part.trim()] || []);
    },
  };
}

test('duration labels parse to seconds', () => {
  for (const [text, seconds] of [
    ['1:02:03', 3723],
    ['59:59', 3599],
    ['0:07', 7],
    ['12:34:56', 45296],
    ['0:00', 0],
    [' 1:02:03 ', 3723],
    ['۱۲:۳۴', 754],
  ]) {
    assert.equal(parseDurationText(text), seconds, String(text));
  }
});

test('invalid duration labels are null', () => {
  for (const text of ['', 'abc', '1:2', '1::2', '-1:00', '1:60', '1:60:00', null, undefined, 7]) {
    assert.equal(parseDurationText(text), null, String(text));
  }
});

test('view labels parse through localized suffixes', () => {
  for (const [text, count] of [
    ['1.2M views', 1200000],
    ['1,2 млн просмотров', 1200000],
    ['12 345 views', 12345],
    ['0 views', 0],
    ['1.2K', 1200],
    ['2,5 тыс.', 2500],
  ]) {
    assert.equal(parseViewText(text), count, String(text));
  }
});

test('a view label with no digits is null', () => {
  for (const text of ['No views', '', null, undefined, 'views']) {
    assert.equal(parseViewText(text), null, String(text));
  }
});

test('duration is read from the current thumbnail badge markup', () => {
  const card = cardWith({
    'yt-thumbnail-badge-view-model badge-shape': [{ textContent: '4:37' }],
  });
  assert.equal(durationOf(card), 277);
});
