import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const read = (...parts) => readFileSync(join(import.meta.dirname, '..', ...parts), 'utf8');

test('the comments view builds its list from the visible filter set', () => {
  const source = read('src', 'features', 'commentKit', 'comments-view.js');
  assert.match(source, /visibleComments\(/);
  assert.match(source, /setShowFiltered/);
  assert.match(source, /filteredCount\(/);
});

test('the panel owns showFiltered and passes it to views', () => {
  const source = read('src', 'features', 'commentKit', 'panel.js');
  assert.match(source, /let showFiltered = false/);
  assert.match(source, /setShowFiltered/);
});

test('the settings rail merges an allow into draft and baseline', () => {
  const source = read('src', 'features', 'settings', 'panel.js');
  assert.match(source, /commentFilter:allowed/);
  assert.match(source, /withAllowedAuthor/);
  assert.match(source, /state\.baseline/);
  // The mounted allowAuthors textarea must be rebuilt from the merged draft,
  // then the page keeps the other unsaved fields.
  assert.match(source, /commentFilter:allowed'[\s\S]*?rerenderAll\(\);[\s\S]*?applyPreview\(\);/);
});

test('the show-filtered control is shown only while panel filtering hides', () => {
  for (const file of ['comments-view.js', 'timed-view.js']) {
    const source = read('src', 'features', 'commentKit', file);
    assert.match(source, /filterActive/, file);
    assert.match(source, /next\.filterActive\s*&&\s*next\.filterAction\s*===\s*'hide'/, file);
    assert.match(source, /if \(!data\?\.filterActive\) return;/, file);
  }
  const page = read('src', 'features', 'commentKit', 'page.js');
  assert.match(page, /filterActive:\s*isFilterActive\('panel'\)/);
});

test('the comments view re-renders on filter changes', () => {
  const source = read('src', 'features', 'commentKit', 'comments-view.js');
  assert.match(source, /filterRevision/);
  assert.match(source, /filterAction/);
});

test('panel rows blur, reveal and carry a chip with tokens', () => {
  const css = read('src', 'features', 'commentFilter', 'filter.css');
  assert.match(css, /\.yp-ck-row-blur\s*>\s*\.yp-ck-comment-body\s*>\s*\.yp-ck-text[^{]*\{[^}]*filter:\s*blur/);
  assert.match(css, /\.yp-ck-row-blur:hover[^{]*>\s*\.yp-ck-comment-body\s*>\s*\.yp-ck-text/);
  assert.match(css, /\.yp-ck-row-blur:focus-within[^{]*>\s*\.yp-ck-comment-body\s*>\s*\.yp-ck-text/);
  assert.match(css, /\.yp-ck-row-revealed\s*>\s*\.yp-ck-comment-body\s*>\s*\.yp-ck-text/);
  assert.match(css, /\.yp-ck-row-filtered\s*>\s*\.yp-ck-comment-body\s*>\s*\.yp-ck-filter-chip/);
  assert.match(css, /var\(--yp-/);
});

test('the timeline builds its index from the visible filter set', () => {
  const source = read('src', 'features', 'commentKit', 'timed-view.js');
  assert.match(source, /visibleComments\(/);
  assert.match(source, /filterMode\(/);
  assert.match(source, /showFiltered/);
});
