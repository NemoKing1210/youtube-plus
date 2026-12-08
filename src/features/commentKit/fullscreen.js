const FULLSCREEN_PLAYER_CLASS = 'ytp-fullscreen';
const FULLSCREEN_PAGE = 'ytd-app[fullscreen], ytd-watch-flexy[fullscreen], ytd-watch-grid[fullscreen]';

/**
 * True while the player is being watched in fullscreen.
 *
 * There is no single signal across browsers and YouTube modes:
 * - the Fullscreen API targets the document root in Chrome, the requested
 *   element in Firefox, or the video on iOS, so the fullscreen element is
 *   checked against the player in both directions;
 * - YouTube marks its own fullscreen layout on the player and page, which also
 *   covers browsers that fall back to a CSS fullscreen;
 * - window fullscreen (F11, the macOS green button, kiosk) has no fullscreen
 *   element at all, so it is recognised by the viewport covering the screen
 *   while the browser chrome is gone (`outer` also filters page zoom, which
 *   only grows the CSS viewport).
 */
export function isPlayerFullscreen({
  player,
  video,
  doc = globalThis.document,
  win = globalThis.window,
} = {}) {
  if (!player) return false;
  if (video?.webkitDisplayingFullscreen) return true;

  const element = doc?.fullscreenElement || doc?.webkitFullscreenElement;
  if (element && (element === player || element.contains(player) || player.contains(element))) {
    return true;
  }

  if (player.classList?.contains(FULLSCREEN_PLAYER_CLASS)) return true;
  if (player.closest?.(FULLSCREEN_PAGE)) {
    return true;
  }

  const screen = win?.screen;
  return Boolean(screen
    && win.outerWidth >= screen.width && win.outerHeight >= screen.height
    && win.innerWidth >= screen.width && win.innerHeight >= screen.height);
}
