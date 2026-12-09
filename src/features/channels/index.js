import { registerFeature } from '../../core/features.js';
import { applyChannelSettings, channelNavigate, channelScan } from './engine.js';
import { initChannelNotify } from './notify.js';
import { channelsFields } from './settings.js';

/**
 * Subscription tools: export the channels the user follows to a local CSV or
 * JSON file, mark their activity from public RSS, and optionally notify about
 * new uploads while a YouTube tab is open. The export reads only the channels
 * page and never sends the list anywhere.
 */

registerFeature({
  id: 'channels',
  order: 33,
  fields: channelsFields(),
  init: initChannelNotify,
  apply: applyChannelSettings,
  scan: channelScan,
  navigate: channelNavigate,
});
