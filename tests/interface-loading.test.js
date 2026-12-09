import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeFields } from '../src/core/schema.js';
import { interfaceFields } from '../src/features/interface/settings.js';
import {
  COMMENT_CONTINUATION,
  LOADING_KEYS,
  RELATED_CONTINUATION,
  buildLoadingCss,
  loadingSelectors,
  skipComments,
  skipRelatedPages,
} from '../src/features/interface/loading.js';

const cfg = (loading, watch = { comments: true }) => ({
  enabled: true,
  watch,
  loading,
});

test('there is one switch per skippable continuation', () => {
  assert.deepEqual(LOADING_KEYS, ['skipComments', 'skipRelatedPages']);
});

test('both switches are off by default and driven by interface.enabled', () => {
  const normalized = normalizeFields(interfaceFields(), {});
  assert.deepEqual(normalized.loading, { skipComments: false, skipRelatedPages: false });
  assert.equal(skipComments(cfg({ skipComments: true })), true);
  assert.equal(skipRelatedPages(cfg({ skipRelatedPages: true })), true);
  assert.equal(skipComments({ ...cfg({ skipComments: true }), enabled: false }), false);
  assert.equal(skipRelatedPages({ ...cfg({ skipRelatedPages: true }), enabled: false }), false);
});

test('skipping comments only applies while the comments block stays hidden', () => {
  assert.equal(skipComments(cfg({ skipComments: true }, { comments: false })), false);
  assert.equal(skipComments(cfg({ skipComments: true }, {})), false);
  assert.deepEqual(loadingSelectors(cfg({ skipComments: true }, { comments: false })), []);
});

test('the selectors hide continuation items rather than columns', () => {
  assert.deepEqual(loadingSelectors(cfg({ skipComments: true, skipRelatedPages: true })), [
    ...COMMENT_CONTINUATION,
    ...RELATED_CONTINUATION,
  ]);
  const css = buildLoadingCss(cfg({ skipComments: true, skipRelatedPages: true }));
  for (const selector of [...COMMENT_CONTINUATION, ...RELATED_CONTINUATION]) {
    assert.ok(css.includes(`${selector}{display:none!important}`), selector);
  }
  assert.equal(buildLoadingCss(cfg({})), '');
});
