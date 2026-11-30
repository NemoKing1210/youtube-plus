import { registerFeature } from '../../core/features.js';
import { cacheTab } from './settings.js';

/**
 * The Cache tab: translation cache and watched-videos history in one page.
 *
 * It owns no settings — the panel controls bind to the `translate` and
 * `cards` sections through `featureId` — so `fields` stays empty. Registering
 * at order 55 keeps the tab right after Translation, where it always lived.
 */
registerFeature({
  id: 'cache',
  order: 55,
  fields: {},
  tabs: [cacheTab()],
});
