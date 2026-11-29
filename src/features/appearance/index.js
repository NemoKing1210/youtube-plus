import { on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { getFeatureSettings } from '../../core/settings.js';
import { applyAppearance } from './engine.js';
import { appearanceFields, appearanceTab } from './settings.js';

/**
 * Appearance: the script's own theme, accent, surfaces, font and effects.
 * It runs early (order 10) so every later feature renders with the forced
 * theme and palette already in place.
 */
registerFeature({
  id: 'appearance',
  order: 10,

  fields: appearanceFields(),

  tabs: [appearanceTab()],

  init() {
    // A theme flip recomputes the derived palette; a forced theme keeps
    // `auto` following YouTube while an explicit choice ignores the page.
    on('theme', () => applyAppearance(getFeatureSettings('appearance')));
  },

  apply(cfg) {
    applyAppearance(cfg);
  },

  navigate() {
    // The generated sheet survives an SPA navigation, but re-applying is
    // cheap and keeps the palette correct if YouTube swaps its design system.
    applyAppearance(getFeatureSettings('appearance'));
  },
});
