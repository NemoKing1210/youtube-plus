import { Codes, logError } from '../../core/debug.js';
import { t } from '../../i18n/index.js';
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
    const style = document.getElementById(STYLE_ID);
    if (cfg?.enabled !== true) {
      // Disabling the feature should leave no trace: remove the sheet rather
      // than keep an empty one for the rest of the page's life.
      style?.remove();
      return;
    }
    // The collapsed strip carries its state as CSS text, so a language change
    // rewrites the sheet too (see `relocalize`).
    const css = buildCardsCss(cfg, { label: t('cards.watched.collapsedLabel') });
    const node = ensureStyle(STYLE_ID);
    if (node.textContent !== css) node.textContent = css;
  } catch (error) {
    logError(Codes.CARDS_APPLY, 'video card render failed', { error });
  }
}

export function applyCards(next) {
  cfg = next;
  render();
}

/** Rebuild the sheet after the UI language changed (localized strip label). */
export function relocalizeCards() {
  if (cfg) render();
}
