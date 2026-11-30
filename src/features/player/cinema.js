import { SEL } from '../../core/constants.js';
import { cinemaState, isWatchPage } from './theater.js';

/**
 * Cinema dimming.
 *
 * One attribute on `ytd-watch-flexy` fades the surfaces around the player
 * through CSS (see `styles/player.css`), so nothing has to be measured or
 * layered. It exists only on the watch page, yields to fullscreen, and with
 * `cinemaAuto` it follows playback.
 */

const ATTR = 'data-yp-cinema';

let cfg = null;
let video = null;

function isFullscreen(player) {
  return Boolean(document.fullscreenElement) || player?.classList?.contains('ytp-fullscreen') === true;
}

function isPlaying(player, element) {
  try {
    if (typeof player?.getPlayerState === 'function') return player.getPlayerState() === 1;
  } catch {
    /* the player API is best-effort */
  }
  return element ? !element.paused && !element.ended : false;
}

function shouldDim(player) {
  return (
    isWatchPage(location.pathname) &&
    cinemaState({
      enabled: cfg?.cinema === true,
      auto: cfg?.cinemaAuto === true,
      playing: isPlaying(player, video),
      fullscreen: isFullscreen(player),
    })
  );
}

/** Re-evaluate the attribute against the current page and player. */
export function renderCinema(player = document.querySelector(SEL.player)) {
  const root = document.querySelector(SEL.watchFlexy);
  if (!root) return;
  root.toggleAttribute(ATTR, Boolean(cfg) && shouldDim(player));
}

function onPlaybackChange() {
  if (cfg) renderCinema();
}

function onFullscreenChange() {
  if (cfg) renderCinema();
}

function wire(next) {
  if (next === video) return;
  unwire();
  video = next;
  if (!video) return;
  video.addEventListener('play', onPlaybackChange);
  video.addEventListener('pause', onPlaybackChange);
  video.addEventListener('ended', onPlaybackChange);
}

function unwire() {
  if (!video) return;
  video.removeEventListener('play', onPlaybackChange);
  video.removeEventListener('pause', onPlaybackChange);
  video.removeEventListener('ended', onPlaybackChange);
  video = null;
}

/** Apply the cinema settings; call on settings save, per video, and on SPA navigation. */
export function applyCinema(next, player, videoEl) {
  cfg = next;
  wire(videoEl || null);
  renderCinema(player);
}

/** Remove the dimming and every listener; safe to call repeatedly. */
export function resetCinema() {
  cfg = null;
  unwire();
  document.querySelector(SEL.watchFlexy)?.removeAttribute(ATTR);
}

// Fullscreen is a document-wide state; it fires no event on the video element.
document.addEventListener('fullscreenchange', onFullscreenChange, true);
