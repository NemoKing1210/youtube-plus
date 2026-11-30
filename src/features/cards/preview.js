import { CARD_ROOTS } from './selectors.js';

/**
 * Thumbnail media: muted inline previews and static thumbnails.
 *
 * YouTube plays a short inline preview over a card on hover. The `mute` mode
 * keeps that preview but makes sure it is silent — including when YouTube
 * swaps the `<video>` element — and `disable` replaces the animated WebP
 * thumbnails with their static JPEG. Both are opt-in; `off`/`allow` do
 * nothing, and the main player is never touched.
 */

export const PREVIEW_MODES = ['off', 'mute', 'hide'];

const CARD_SELECTOR = CARD_ROOTS.join(', ');
const PREVIEW_VIDEO = [
  '#inline-preview-player video',
  'ytd-video-preview video',
  'yt-video-preview video',
  'ytd-thumbnail video',
  'yt-thumbnail-view-model video',
].join(', ');
const PREVIEW_HOST = 'ytd-video-preview, yt-video-preview, #inline-preview-player';
const MAIN_PLAYER = '#movie_player, #shorts-player, #shorts-player video';
const ANIMATED_IMG = 'img[src*="/an_webp/"]';
const ANIMATED_ORIGINAL = 'data-yp-animated-src';

let bound = false;

/** Silence an inline preview video without pausing it. */
export function mutePreviewVideo(video) {
  if (!video) return;
  try {
    video.muted = true;
    video.volume = 0;
  } catch {
    /* a detached or read-only media element is not worth a log line */
  }
}

/** The static JPEG behind an animated WebP thumbnail URL, or ''. */
export function staticThumbnailUrl(url) {
  const match = String(url ?? '').match(
    /^(.*)\/an_webp\/([A-Za-z0-9_-]{5,20})\/([A-Za-z0-9_]+?)(?:_6s)?\.webp(?:\?.*)?$/u,
  );
  if (!match) return '';
  return `${match[1]}/vi/${match[2]}/${match[3]}.jpg`;
}

/** True for a video that belongs to a card preview, never the main player. */
function isPreviewVideo(video) {
  if (!video || video.tagName !== 'VIDEO') return false;
  if (video.closest(MAIN_PLAYER)) return false;
  return Boolean(video.closest(`${PREVIEW_HOST}, ${CARD_SELECTOR}`));
}

function muteCardVideos(card) {
  for (const video of card.querySelectorAll(PREVIEW_VIDEO)) mutePreviewVideo(video);
}

function onPointerOver(event) {
  const target = event.target;
  if (!target?.closest) return;
  const host = target.closest(PREVIEW_HOST);
  if (host) {
    mutePreviewVideo(host.querySelector('video') || host);
    return;
  }
  const card = target.closest(CARD_SELECTOR);
  if (card) muteCardVideos(card);
}

function onPlay(event) {
  if (isPreviewVideo(event.target)) mutePreviewVideo(event.target);
}

/** Attach or detach the capture listeners for the current preview mode. */
export function syncPreviewMode(mode) {
  const active = mode === 'mute';
  if (active === bound) return;
  bound = active;
  const method = active ? 'addEventListener' : 'removeEventListener';
  // Capture: previews are created and played deep inside YouTube's own
  // components, and `play`/`loadeddata` catch an element swapped in later.
  document[method]('pointerover', onPointerOver, true);
  document[method]('focusin', onPointerOver, true);
  document[method]('play', onPlay, true);
  document[method]('loadeddata', onPlay, true);
}

/**
 * Whether this cards config replaces animated thumbnails. The option is only
 * honored while the feature itself is on.
 * @param {Record<string, unknown> | null | undefined} cfg
 */
export function shouldSwapAnimated(cfg) {
  return cfg?.enabled === true && cfg.animatedThumbnails === 'disable';
}

/** Swap one animated thumbnail for its static image, if it is one. */
function swapAnimated(img) {
  const src = img.getAttribute?.('src') || img.src;
  if (!src || !src.includes('/an_webp/')) return false;
  const next = staticThumbnailUrl(src);
  if (!next) return false;
  img.setAttribute(ANIMATED_ORIGINAL, src);
  img.setAttribute('src', next);
  return true;
}

/** Swap every animated thumbnail under `root` for its static image. */
export function disableAnimatedThumbnails(root = document) {
  let changed = false;
  if (root.nodeType === 1 && swapAnimated(root)) changed = true;
  for (const img of root.querySelectorAll?.(ANIMATED_IMG) ?? []) {
    if (swapAnimated(img)) changed = true;
  }
  return changed;
}

/** Put the animated source back after the option is turned off. */
export function restoreAnimatedThumbnails(root = document) {
  let changed = false;
  for (const img of root.querySelectorAll?.(`img[${ANIMATED_ORIGINAL}]`) ?? []) {
    const src = img.getAttribute(ANIMATED_ORIGINAL);
    img.removeAttribute(ANIMATED_ORIGINAL);
    if (src) img.setAttribute('src', src);
    changed = true;
  }
  return changed;
}

/**
 * YouTube also swaps the thumbnail source *in place* when a hover preview
 * starts. The shared scan pass only sees added nodes, so while the option is
 * on this narrow observer watches `src` and catches the swap.
 */
let animatedObserver = null;

export function watchAnimatedThumbnails() {
  if (animatedObserver) return;
  animatedObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        swapAnimated(mutation.target);
        continue;
      }
      for (const node of mutation.addedNodes) {
        if (node.nodeType === 1) disableAnimatedThumbnails(node);
      }
    }
  });
  animatedObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src'],
  });
}

export function unwatchAnimatedThumbnails() {
  animatedObserver?.disconnect();
  animatedObserver = null;
}
