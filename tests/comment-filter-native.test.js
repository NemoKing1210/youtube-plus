import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { isPrivilegedComment, findCommentSection } from '../src/core/comment-dom.js';
import { normalizeComment } from '../src/features/commentKit/extract.js';
import { nativeMode } from '../src/features/commentFilter/filter.js';

const fakeNode = (over = {}) => ({
  querySelector: () => null,
  ...over,
});

const fakeSection = ({ hidden = false, visible = true } = {}) => ({
  closest: (selector) => (hidden && selector === '[hidden]' ? {} : null),
  getClientRects: () => (visible ? [{}] : []),
});

test('the owner/verified flag is conservative and reads both DOM and element data', () => {
  assert.equal(isPrivilegedComment(fakeNode()), false);
  assert.equal(isPrivilegedComment(fakeNode({ querySelector: () => ({}) })), true);
  assert.equal(isPrivilegedComment(fakeNode({ __data: { authorIsChannelOwner: true } })), true);
  assert.equal(isPrivilegedComment(fakeNode({ data: { author: { isCreator: true } } })), true);
  assert.equal(isPrivilegedComment(null), false);
});

test('normalized comments keep the privileged flag', () => {
  assert.equal(normalizeComment({ author: 'A', text: 'x', privileged: true }).privileged, true);
  assert.equal(normalizeComment({ author: 'A', text: 'x' }).privileged, false);
});

test('the visible comment section wins over a hidden previous page', () => {
  const hidden = fakeSection({ hidden: true, visible: false });
  const visible = fakeSection();
  assert.equal(findCommentSection({ querySelectorAll: () => [hidden, visible] }), visible);
  // No visible section yet: fall back to the first match, as before.
  const second = fakeSection({ visible: false });
  assert.equal(findCommentSection({ querySelectorAll: () => [hidden, second] }), hidden);
  assert.equal(findCommentSection(null), null);
});

test('nativeMode maps a filtered result to the configured action', () => {
  assert.equal(nativeMode({ filtered: false }, 'hide'), 'normal');
  assert.equal(nativeMode({ filtered: true }, 'hide'), 'hide');
  assert.equal(nativeMode({ filtered: true }, 'blur'), 'blur');
  assert.equal(nativeMode({ filtered: true }, 'mark'), 'mark');
});

test('the native surface guards empty authors, own UI and focus', () => {
  const source = readFileSync(join(import.meta.dirname, '..', 'src', 'features', 'commentFilter', 'native.js'), 'utf8');
  assert.match(source, /if \(!author\) continue/);
  assert.match(source, /isOwnNode/);
  assert.match(source, /document\.activeElement/);
  assert.match(source, /ensureStyle\('yp-comment-filter-style'\)/);
  assert.match(source, /NATIVE_CSS/);
  assert.match(source, /clearNative/);
});

test('the generated native stylesheet hides, blurs and reveals with tokens', () => {
  const source = readFileSync(join(import.meta.dirname, '..', 'src', 'features', 'commentFilter', 'native.js'), 'utf8');
  assert.match(source, /\.yp-cf-hide:not\(\.yp-cf-revealed\)\s+#content-text[^{]*\{[^}]*display:\s*none/s);
  assert.match(source, /\.yp-cf-blur\s+#content-text[^{]*\{[^}]*filter:\s*blur/);
  assert.match(source, /\.yp-cf-blur:focus-within\s+#content-text/);
  assert.match(source, /var\(--yp-/);
});

test('a memo hit re-applies missing UI and only records state after a successful apply', () => {
  const source = readFileSync(join(import.meta.dirname, '..', 'src', 'features', 'commentFilter', 'native.js'), 'utf8');
  assert.match(source, /STATE\.get\(node\) === key\) \{[\s\S]*?injectedUiPresent\(node, mode\)/);
  assert.match(source, /applyMode\(node, mode, result, author\);[\s\S]*?STATE\.set\(node, key\);/);
});
