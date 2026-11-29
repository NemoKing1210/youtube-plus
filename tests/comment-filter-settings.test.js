import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeFields } from '../src/core/schema.js';
import {
  CUSTOM_FIELDS, CUSTOM_MATCHES, DEFAULT_CUSTOM_WEIGHT, commentFilterFields,
} from '../src/features/commentFilter/fields.js';
import {
  configureFilter, filterMode, filteredCount, visibleComments, withAllowedAuthor,
} from '../src/features/commentFilter/filter.js';

const item = (id, over = {}) => ({ id, author: 'normal', text: 'hello', isReply: false, ...over });
const spam = (id, over = {}) => ({ id, author: 'SAWS.PW__TyT_Ha_CauT_05', text: 'x', isReply: false, ...over });

const fields = commentFilterFields();
const defaults = normalizeFields(fields, null);
const config = (over = {}) => ({ ...defaults, enabled: true, ...over });

test('comment filter defaults are opt-in and pin the documented values', () => {
  assert.equal(defaults.enabled, false);
  assert.equal(defaults.native, true);
  assert.equal(defaults.panel, true);
  assert.equal(defaults.action, 'hide');
  assert.equal(defaults.threshold, 4);
  assert.equal(defaults.badge, false);
  assert.equal(defaults.exemptPrivileged, true);
  assert.equal(defaults.custom.length, 0);
  assert.equal(defaults.allowAuthors.length, 0);
  assert.equal(DEFAULT_CUSTOM_WEIGHT, 10);
  assert.deepEqual(CUSTOM_FIELDS, ['author', 'text', 'both']);
  assert.deepEqual(CUSTOM_MATCHES, ['contains', 'word', 'exact', 'regex']);
  assert.equal(defaults.builtin.domainLikePrefix, true);
  assert.equal(defaults.builtin.offsiteInviteLink, false);
});

test('custom rows drop unknown keys, clamp values and fall back on bad enums', () => {
  const normalized = normalizeFields(fields, {
    custom: [{
      on: true, label: '  Spam  ', field: 'nope', match: 'nope',
      pattern: 'x'.repeat(300), weight: 999, extra: true,
    }],
  }).custom[0];
  assert.deepEqual(normalized, {
    on: true, label: 'Spam', field: 'author', match: 'contains',
    pattern: 'x'.repeat(200), weight: 100,
  });
});

test('the allowlist normalizes case and a leading @ without duplicates', () => {
  assert.deepEqual(withAllowedAuthor(['Anna'], '@anna'), ['Anna']);
  assert.deepEqual(withAllowedAuthor(['Anna'], 'Bob'), ['Anna', 'Bob']);
});

test('modes follow the action and showFiltered', () => {
  configureFilter(config({ action: 'hide' }));
  assert.equal(filterMode(spam('a')), 'hidden');
  assert.equal(filterMode(spam('a'), { showFiltered: true }), 'mark');
  configureFilter(config({ action: 'blur' }));
  assert.equal(filterMode(spam('a')), 'blur');
  configureFilter(config({ action: 'mark' }));
  assert.equal(filterMode(spam('a')), 'mark');
  assert.equal(filterMode(item('b')), 'normal');
});

test('visibleComments drops a filtered parent with its replies in hide mode', () => {
  const parent = spam('p');
  const reply = item('r', { isReply: true, parentId: 'p' });
  const normal = item('n');
  configureFilter(config({ action: 'hide' }));
  assert.deepEqual(visibleComments([parent, reply, normal]).map(({ id }) => id), ['n']);
  assert.equal(filteredCount([parent, reply, normal]), 1);
  configureFilter(config({ action: 'blur' }));
  assert.deepEqual(visibleComments([parent, reply, normal]).map(({ id }) => id), ['p', 'r', 'n']);
});

test('a disabled surface classifies nothing', () => {
  configureFilter(config({ panel: false }));
  assert.equal(filterMode(spam('a')), 'normal');
  assert.deepEqual(visibleComments([spam('a')]).map(({ id }) => id), ['a']);
  assert.equal(filteredCount([spam('a')]), 0);
});
