import { registerFeature } from '../../core/features.js';
import { applyOrganizeSettings, organizeNavigate, organizeScan } from './engine.js';
import { organizeFields } from './settings.js';
import { organizeTab } from './tab.js';

/**
 * Local subscription groups: named lists of channels, a group selector on the
 * subscriptions feed and an "Add to group" button on its cards. Everything is
 * stored in this device's settings; no cloud and no automatic tagging.
 */

registerFeature({
  id: 'organize',
  order: 31,
  fields: organizeFields(),
  tabs: [organizeTab()],
  apply: applyOrganizeSettings,
  scan: organizeScan,
  navigate: organizeNavigate,
});
