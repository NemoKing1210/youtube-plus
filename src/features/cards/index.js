import { registerFeature } from '../../core/features.js';
import { applyCards } from './engine.js';
import { cardsFields } from './settings.js';

/**
 * Video card appearance: avatar, full titles, metadata, hover preview and the
 * watched mark. It owns its settings section and emits CSS only; the Interface
 * tab renders its controls through `interface/settings.js`.
 */
registerFeature({
  id: 'cards',
  order: 26,
  fields: cardsFields(),
  apply: applyCards,
});
