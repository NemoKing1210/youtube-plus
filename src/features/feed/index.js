import { registerFeature } from '../../core/features.js';
import { applyFeedSettings, feedNavigate, feedScan } from './engine.js';
import { feedFields } from './settings.js';

/**
 * Feed sorting. The controls are rendered inside the Interface tab; this
 * feature owns the settings section and the DOM engine.
 */
registerFeature({
  id: 'feed',
  order: 29,
  fields: feedFields(),
  apply: applyFeedSettings,
  scan: feedScan,
  navigate: feedNavigate,
});
