/**
 * Viewing-mode decisions.
 *
 * Pure so the rules can be tested without YouTube: theater is attempted once
 * per video (a manual exit is never overridden), and cinema yields to
 * fullscreen and optionally follows playback.
 */

/** True only on `/watch`, where `ytd-watch-flexy` and the size button exist. */
export function isWatchPage(pathname) {
  return typeof pathname === 'string' && pathname.replace(/\/+$/u, '') === '/watch';
}

/**
 * Should this apply click YouTube's size button?
 *
 * `latched` is the video id theater was last attempted for. It is reset when
 * the video changes, so each video gets exactly one attempt: if the user leaves
 * theater, the next scan must not drag them back in.
 */
export function shouldForceTheater({ enabled, page, isTheater, videoId, latched }) {
  if (!enabled) return false;
  if (page !== 'watch') return false;
  if (!videoId) return false;
  if (isTheater) return false;
  if (latched === videoId) return false;
  return true;
}

/**
 * Should the cinema scrim be visible?
 *
 * `auto` ties it to playback: it appears on play and fades on pause. Fullscreen
 * always wins — YouTube already hides everything else there.
 */
export function cinemaState({ enabled, auto, playing, fullscreen }) {
  if (!enabled) return false;
  if (fullscreen) return false;
  if (auto && !playing) return false;
  return true;
}
