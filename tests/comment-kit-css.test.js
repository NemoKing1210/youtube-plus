import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const root = join(import.meta.dirname, '..');
const ui = readFileSync(join(root, 'src', 'features', 'commentKit', 'ui.js'), 'utf8');
const row = readFileSync(join(root, 'src', 'features', 'commentKit', 'comment-row.js'), 'utf8');
const css = readFileSync(join(root, 'src', 'features', 'commentKit', 'panel.css'), 'utf8');
const timed = readFileSync(join(root, 'src', 'features', 'commentKit', 'timed-overlay.js'), 'utf8');
const preview = readFileSync(join(root, 'src', 'features', 'commentKit', 'marker-preview.js'), 'utf8');

test('comment panel checkboxes render as the shared switch', () => {
  assert.match(ui, /if \(type === 'checkbox'\) return switchInput\(key, options\);/);
  assert.match(ui, /el\('span', 'yp-switch'\)/);
  assert.match(ui, /node\.setAttribute\('role', 'switch'\)/);
  assert.match(ui, /el\('span', 'yp-switch__track'\)/);
});

test('player cards rest at the configured opacity and turn solid on hover', () => {
  assert.match(css, /\.yp-comment-kit\.yp-ck-timed\s*\{[^}]*opacity:\s*var\(--yp-ck-timed-opacity\)/);
  assert.match(css, /\.yp-comment-kit\.yp-ck-timed\s*\{[^}]*--yp-ck-timed-opacity:\s*var\(--yp-ck-timed-rest-opacity/);
  assert.match(css, /\.yp-comment-kit\.yp-ck-timed:is\(:hover, :focus-within\)\s*\{\s*--yp-ck-timed-opacity:\s*1/);
  assert.match(css, /@keyframes yp-ck-timed-enter\s*\{[\s\S]*?opacity:\s*var\(--yp-ck-timed-opacity\)/);
  assert.match(css, /@keyframes yp-ck-timed-exit\s*\{[\s\S]*?opacity:\s*var\(--yp-ck-timed-opacity\)/);
});

test('switch fields keep the shared track and never style the native checkbox', () => {  assert.match(css, /\.yp-ck-field\.yp-ck-switch\s*\{[^}]*justify-content:\s*space-between/);
  assert.match(css, /\.yp-ck-field :where\(input:not\(\.yp-switch__input\), select\)/);
  assert.match(css, /\.yp-ck-switch \.yp-switch__input:disabled \+ \.yp-switch__track/);
  assert.doesNotMatch(css, /accent-color/);
  assert.doesNotMatch(css, /\.yp-ck-follow input/);
});

test('reply threads shimmer with the shared skeleton while they load', () => {
  assert.match(row, /replySkeletonCount\(total, replies\.length\)/);
  assert.match(row, /skeletonRows\(.*?yp-ck-reply-skeletons/s);
  assert.match(css, /\.yp-ck-reply-skeletons \.yp-ck-skeleton\s*\{/);
  assert.match(css, /\.yp-ck-reply-skeletons \.yp-ck-skeleton-line/);
});

test('comment image attachments render as a lazy linked thumbnail on every surface', () => {
  assert.match(ui, /export function commentImage\(item, className = ''\)/);
  assert.match(ui, /image\.loading = 'lazy';/);
  assert.match(ui, /image\.referrerPolicy = 'no-referrer';/);
  assert.match(ui, /link\.rel = 'noopener noreferrer';/);
  assert.match(row, /const image = commentImage\(item\);/);
  assert.match(timed, /commentImage\(comment, 'yp-ck-image-compact'\)/);
  assert.match(preview, /commentImage\(comment, 'yp-ck-image-compact'\)/);
  assert.match(css, /\.yp-ck-image img\s*\{[^}]*max-block-size:\s*180px/);
  assert.match(css, /\.yp-ck-image-compact img\s*\{[^}]*max-block-size:\s*96px/);
});

test('comment timestamps render inline and clickable in the row text', () => {
  assert.match(ui, /export function renderCommentText\(node, item,/);
  assert.match(ui, /timestampSegments\(item\.text/);
  assert.match(ui, /'yp-ck-time yp-ck-inline-time'/);
  assert.match(row, /renderCommentText\(text, item, \{/);
  assert.match(css, /\.yp-comment-kit \.yp-ck-text \.yp-ck-inline-time\s*\{[^}]*display:\s*inline/);
  assert.match(css, /\.yp-ck-text \.yp-ck-inline-time\b[^{]*\{[^}]*font:\s*inherit/);
});
