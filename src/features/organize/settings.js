import { field } from '../../core/schema.js';
import { GROUPS_VERSION, normalizeGroups } from './groups.js';

/**
 * Organize settings. The group list is configuration, so it travels in the
 * backup; the selected group on the subscriptions feed is session-only and
 * deliberately not stored here.
 */

export const ORGANIZE_GROUP_DEFAULTS = Object.freeze({ version: GROUPS_VERSION, items: [] });

export const RSS_CACHE_MINUTES = { min: 5, max: 240, default: 30 };
export const RSS_MAX_CHANNELS = { min: 1, max: 100, default: 25 };
export const RSS_MAX_AGE_DAYS = { min: 0, max: 365, default: 30 };

const showFeed = (section) => section.groupFeed === true;

export function organizeFeedControls() {
  return [
    {
      type: 'switch',
      path: 'groupFeed',
      labelKey: 'organize.feed.enabled',
      hintKey: 'organize.feed.enabledHint',
    },
    {
      type: 'number',
      path: 'rssCacheMinutes',
      labelKey: 'organize.feed.cacheMinutes',
      hintKey: 'organize.feed.cacheMinutesHint',
      min: RSS_CACHE_MINUTES.min,
      max: RSS_CACHE_MINUTES.max,
      step: 5,
      showIf: showFeed,
    },
    {
      type: 'number',
      path: 'rssMaxChannels',
      labelKey: 'organize.feed.maxChannels',
      hintKey: 'organize.feed.maxChannelsHint',
      min: RSS_MAX_CHANNELS.min,
      max: RSS_MAX_CHANNELS.max,
      step: 1,
      showIf: showFeed,
    },
    {
      type: 'number',
      path: 'rssMaxAgeDays',
      labelKey: 'organize.feed.maxAgeDays',
      hintKey: 'organize.feed.maxAgeDaysHint',
      min: RSS_MAX_AGE_DAYS.min,
      max: RSS_MAX_AGE_DAYS.max,
      step: 1,
      showIf: showFeed,
    },
  ];
}

export function organizeFields() {
  return {
    groups: field.custom(normalizeGroups, ORGANIZE_GROUP_DEFAULTS),
    groupFeed: field.bool(false),
    rssCacheMinutes: field.int(RSS_CACHE_MINUTES.default, RSS_CACHE_MINUTES),
    rssMaxChannels: field.int(RSS_MAX_CHANNELS.default, RSS_MAX_CHANNELS),
    rssMaxAgeDays: field.int(RSS_MAX_AGE_DAYS.default, RSS_MAX_AGE_DAYS),
  };
}
