import { on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { applyCards, relocalizeCards } from './engine.js';
import { cardsFields } from './settings.js';

/**
 * Video card appearance: avatar, full titles, metadata, hover preview and the
 * watched mark (including collapsing or hiding watched cards). It owns its
 * settings section and emits CSS only; the Interface tab renders its controls
 * through `interface/settings.js`.
 */
registerFeature({
  id: 'cards',
  order: 26,
  fields: cardsFields(),

  init() {
    // The collapsed strip's label is drawn from the generated sheet, so a new
    // UI language must rewrite it.
    on('settings:general', (next, prev) => {
      if (next?.language !== prev?.language) relocalizeCards();
    });
  },

  apply: applyCards,
});
