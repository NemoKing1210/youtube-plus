import { Codes, logError } from '../../core/debug.js';
import { ensureStyle } from '../../utils/style.js';
import { buildCardsCss } from './css.js';

/**
 * Applies the video-card preferences as one generated stylesheet. The rules are
 * pure CSS (`:has()` follows YouTube's DOM), so there is no scan pass and no
 * resize listener; the sheet is rewritten on every settings change and emptied
 * when the feature is disabled.
 */

const STYLE_ID = 'yp-cards-style';

let cfg = null;

function render() {
  try {
    const css = buildCardsCss(cfg);
    const style = ensureStyle(STYLE_ID);
    if (style.textContent !== css) style.textContent = css;
  } catch (error) {
    logError(Codes.CARDS_APPLY, 'video card render failed', { error });
  }
}

export function applyCards(next) {
  cfg = next;
  render();
}
