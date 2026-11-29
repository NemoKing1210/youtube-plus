import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classificationFor, configureFilter, filteredCount, filterMode, visibleComments,
} from '../src/features/commentFilter/filter.js';
import { RULES } from '../src/features/commentFilter/rules.js';

/**
 * The panel renders from the same comment list several times per pass (list,
 * filtered count, empty state). These tests pin that a precomputed
 * classification map gives exactly the answers of classifying per item, so the
 * render path can classify once without changing behaviour.
 */

const allOn = Object.fromEntries(RULES.map((rule) => [rule.key, true]));
const config = (over = {}) => ({
  enabled: true,
  panel: true,
  action: 'hide',
  threshold: 4,
  exemptPrivileged: true,
  builtin: allOn,
  custom: [],
  allowAuthors: [],
  ...over,
});

const comments = [
  { id: 'spam', author: 'SAWS.PW__TyT_Ha_CauT_05', text: 'buy now' },
  { id: 'clean', author: 'ordinary_viewer', text: 'great video, thanks' },
  { id: 'reply', author: 'ordinary_viewer', text: 'me too', isReply: true, parentId: 'clean' },
  { id: 'orphan', author: 'ordinary_viewer', text: 'reply to a hidden parent', isReply: true, parentId: 'spam' },
];

test('a classification map reproduces the per-item filter mode', () => {
  configureFilter(config());
  const results = classificationFor(comments);
  for (const item of comments) {
    assert.equal(filterMode(item, { result: results.get(item.id) }), filterMode(item));
  }
});

test('a precomputed map hides the same rows and counts the same total', () => {
  configureFilter(config());
  const results = classificationFor(comments);
  assert.deepEqual(visibleComments(comments, { results }).map(({ id }) => id),
    visibleComments(comments).map(({ id }) => id));
  assert.equal(filteredCount(comments, { results }), filteredCount(comments));
});

test('the map keeps reply rows of a hidden parent out of the list', () => {
  configureFilter(config());
  const results = classificationFor(comments);
  const visible = visibleComments(comments, { results }).map(({ id }) => id);
  assert.equal(visible.includes('spam'), false);
  assert.equal(visible.includes('orphan'), false, 'a reply to a hidden parent is dropped too');
});

test('an empty map means no precomputed results, not "nothing filtered"', () => {
  // Callers pass the map only alongside the items it was built from; a missing
  // entry must fall back to classifying, never to "normal".
  configureFilter(config());
  assert.equal(filterMode(comments[0], { result: undefined }), 'hidden');
});

test('classificationFor is inert when the panel surface is off', () => {
  configureFilter(config({ panel: false }));
  assert.equal(classificationFor(comments).size, 0);
});
