import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isPlayerFullscreen } from '../src/features/commentKit/fullscreen.js';

/** A player-like node: classList, contains() and closest(). */
function fakeNode({ classes = [], contained = [], closest = null } = {}) {
  const node = {
    classList: { contains: (name) => classes.includes(name) },
    contains: (other) => other === node || contained.includes(other),
    closest: () => closest,
  };
  return node;
}

const windowed = (overrides = {}) => ({
  screen: { width: 1920, height: 1080 },
  innerWidth: 1200,
  innerHeight: 900,
  outerWidth: 1220,
  outerHeight: 980,
  ...overrides,
});

test('no player means no fullscreen', () => {
  assert.equal(isPlayerFullscreen({ player: null, doc: {}, win: windowed() }), false);
});

test('native video fullscreen (iOS) is detected', () => {
  const player = fakeNode();
  assert.equal(
    isPlayerFullscreen({ player, video: { webkitDisplayingFullscreen: true }, doc: {}, win: windowed() }),
    true,
  );
});

test('a fullscreen element containing the player is detected', () => {
  const player = fakeNode();
  const root = fakeNode({ contained: [player] });
  assert.equal(isPlayerFullscreen({ player, doc: { fullscreenElement: root }, win: windowed() }), true);
});

test('the player as the fullscreen element is detected', () => {
  const player = fakeNode();
  assert.equal(isPlayerFullscreen({ player, doc: { fullscreenElement: player }, win: windowed() }), true);
});

test('an element inside the player (the video) is detected', () => {
  const video = fakeNode();
  const player = fakeNode({ contained: [video] });
  assert.equal(isPlayerFullscreen({ player, doc: { fullscreenElement: video }, win: windowed() }), true);
});

test('an unrelated fullscreen element does not count', () => {
  const player = fakeNode();
  const other = fakeNode();
  assert.equal(isPlayerFullscreen({ player, doc: { fullscreenElement: other }, win: windowed() }), false);
});

test('YouTube’s own fullscreen markers are detected without the Fullscreen API', () => {
  const player = fakeNode({ classes: ['html5-video-player', 'ytp-fullscreen'] });
  assert.equal(isPlayerFullscreen({ player, doc: {}, win: windowed() }), true);

  const page = fakeNode({ closest: {} });
  assert.equal(isPlayerFullscreen({ player: page, doc: {}, win: windowed() }), true);
});

test('a window-filling viewport counts as fullscreen (F11)', () => {
  const player = fakeNode();
  const full = windowed({
    innerWidth: 1920,
    innerHeight: 1080,
    outerWidth: 1920,
    outerHeight: 1080,
  });
  assert.equal(isPlayerFullscreen({ player, doc: {}, win: full }), true);
});

test('a zoomed-out window is not mistaken for fullscreen', () => {
  const player = fakeNode();
  const zoomed = windowed({ innerWidth: 2400, innerHeight: 1350 });
  assert.equal(isPlayerFullscreen({ player, doc: {}, win: zoomed }), false);
});

test('the comments panel and its opener are hidden in fullscreen', () => {
  const css = readFileSync(new URL('../src/features/commentKit/panel.css', import.meta.url), 'utf8');
  assert.match(css, /ytd-watch-flexy\[fullscreen\] #yp-comment-kit,/);
  assert.match(
    css,
    /#yp-comment-kit\.yp-ck-fullscreen,[\s\S]*?\.yp-ck-toggle\.yp-ck-fullscreen\s*\{[^}]*display:\s*none !important/,
  );
});

test('the player comment cards are not caught by the fullscreen hide rule', () => {
  const css = readFileSync(new URL('../src/features/commentKit/panel.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /:fullscreen \.yp-comment-kit/);
  assert.doesNotMatch(css, /\[fullscreen\] \.yp-comment-kit/);
  assert.doesNotMatch(css, /\.yp-comment-kit\.yp-ck-fullscreen/);
});

test('the fullscreen opt-out gates the player cards', () => {
  const source = readFileSync(new URL('../src/features/commentKit/player-overlays.js', import.meta.url), 'utf8');
  assert.match(source, /isPlayerFullscreen\(\{\s*player,\s*video\s*\}\)/);
  assert.match(source, /timedCardsVisible\(settings, fullscreen\)/);
});

test('the Comments page follows fullscreen changes', () => {
  const source = readFileSync(new URL('../src/features/commentKit/page.js', import.meta.url), 'utf8');
  assert.match(source, /isPlayerFullscreen\(\{\s*player,\s*video\s*\}\)/);
  assert.match(source, /classList\.toggle\('yp-ck-fullscreen', fullscreen\)/);
  assert.match(source, /addEventListener\('fullscreenchange', syncChrome\)/);
  assert.match(source, /addEventListener\('webkitfullscreenchange', syncChrome\)/);
});
