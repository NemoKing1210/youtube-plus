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
const timedView = readFileSync(join(root, 'src', 'features', 'commentKit', 'timed-view.js'), 'utf8');
const overlays = readFileSync(join(root, 'src', 'features', 'commentKit', 'player-overlays.js'), 'utf8');
const timecode = readFileSync(join(root, 'src', 'features', 'commentKit', 'timecode-preview.js'), 'utf8');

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

test('holding a timestamp previews in the player and marks it visually', () => {
  assert.match(ui, /bindTimecodeControl\(node, page, seconds/);
  assert.match(ui, /bindTimecodeControl\(anchor, page, segment\.seconds/);
  assert.match(css, /\.yp-ck-preview-frame\s*\{[^}]*border:\s*2px solid var\(--yp-primary\)/);
  assert.match(css, /\.yp-ck-preview-frame\s*\{[^}]*box-shadow:/);
  assert.match(css, /@keyframes yp-ck-preview-frame-pulse/);
  assert.match(css, /\.yp-ck-preview-badge\s*\{[^}]*position:\s*absolute/);
  assert.match(css, /\.yp-ck-preview-dot\s*\{[^}]*background:\s*var\(--yp-primary\)/);
  assert.match(css, /\.yp-comment-kit \.yp-ck-time\.yp-ck-time-active:hover\s*\{[^}]*background:\s*var\(--yp-primary\)/);
});

test('a held timestamp repeats the badge dot on its right side', () => {
  assert.match(timecode, /'yp-ck-preview-dot yp-ck-time-dot'/);
  assert.match(timecode, /trigger\.append\(dot\)/);
  assert.match(timecode, /classList\.add\('yp-ck-time-active'\)/);
  assert.match(css, /\.yp-comment-kit \.yp-ck-time\.yp-ck-time-active:hover\s*\{[^}]*display:\s*inline-flex[^}]*align-items:\s*center[^}]*gap:\s*4px/);
  assert.match(css, /\.yp-ck-time-active \.yp-ck-preview-dot\s*\{[^}]*background:\s*currentColor/);
  assert.match(css, /\.yp-ck-preview-dot\s*\{[^}]*animation:\s*yp-ck-preview-pulse/);
  assert.match(css, /@keyframes yp-ck-preview-pulse/);
});

test('a held timestamp keeps its accent fill while the pointer hovers it', () => {
  assert.match(css, /\.yp-ck-time:enabled:hover:not\(\.yp-ck-time-active\)/);
  assert.match(css, /\.yp-ck-time\.yp-ck-time-active:hover/);
});

test('the player preview frame pulses instead of scanning', () => {
  assert.match(css, /\.yp-ck-preview-frame\s*\{[^}]*animation:\s*yp-ck-preview-frame-pulse/);
  assert.match(css, /@keyframes yp-ck-preview-frame-pulse\s*\{[\s\S]*?opacity:\s*\.55/);
  assert.doesNotMatch(css, /yp-ck-preview-frame-spin/);
  assert.doesNotMatch(css, /yp-ck-frame-angle/);
});

test('a held preview freezes playback-following comment UI until release', () => {
  // The Timeline must keep revealing/hiding comments and following playback
  // from the position the press started at, not from the temporary seek.
  assert.match(timedView, /const anchor = timecodePreviewAnchor\(\);/);
  assert.match(timedView, /visibilityLimit\(playbackTime\(\)\)/);
  assert.match(timedView, /timedGroupAt\(groups, playbackTime\(\)\)/);
  // Player cards must not swap or dismiss themselves during the preview.
  assert.match(overlays, /if \(isTimecodePreviewActive\(\)\) return;/);
});

test('a previewed timestamp opens its own timeline group', () => {
  assert.match(timecode, /export function timecodePreviewTarget\(\)/);
  assert.match(timedView, /timecodePreviewTarget\(\)/);
  assert.match(timedView, /entry\.seconds === previewSeconds/);
  assert.match(timedView, /updateVisibility\(visibilityLimit\(group\?\.seconds\), previewChanged\)/);
});
