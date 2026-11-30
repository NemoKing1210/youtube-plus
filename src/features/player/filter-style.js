import { Codes, logError } from '../../core/debug.js';
import { ensureStyle } from '../../utils/style.js';
import { filterCss } from './filters.js';

/**
 * The generated sheet that carries the picture filter.
 *
 * It targets only the main watch-page video. Thumbnails, hover previews and the
 * Shorts player are separate `<video>` elements outside `#movie_player`, and
 * the controls and captions are not inside the video at all, so none of them
 * are tinted. Ads play in the same element; the rule skips the player while it
 * carries an ad class, so an ad is never filtered.
 */

export const FILTER_STYLE_ID = 'yp-player-filter-style';

const SELECTOR = '#movie_player:not(.ad-showing):not(.ad-interrupting) video.html5-main-video';

/** The one rule the sheet holds, or `''` when nothing should be filtered. */
export function filterRule(cfg) {
  const css = filterCss(cfg);
  return css ? `${SELECTOR}{filter:${css};}` : '';
}

/** Rewrite or remove the sheet. Never throws into the caller. */
export function applyFilterStyle(cfg) {
  try {
    const existing = document.getElementById(FILTER_STYLE_ID);
    const rule = filterRule(cfg);
    if (!rule) {
      existing?.remove();
      return;
    }
    const sheet = ensureStyle(FILTER_STYLE_ID);
    if (sheet.textContent !== rule) sheet.textContent = rule;
  } catch (error) {
    logError(Codes.PLAYER_APPLY, 'picture filter sheet failed', { error });
  }
}
