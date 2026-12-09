import { toCsv } from '../../core/csv.js';

/**
 * The subscription export file. The data is the user's own: it is written to a
 * Blob and downloaded, never sent anywhere.
 */

export const SUBSCRIPTION_FIELDS = ['name', 'handle', 'url', 'id', 'subscribers'];

const localDate = (date) => {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export function subscriptionsFilename(format = 'csv', date = new Date()) {
  return `youtube-subscriptions-${localDate(date)}.${format === 'json' ? 'json' : 'csv'}`;
}

function rowsOf(channels) {
  return channels.map((channel) => SUBSCRIPTION_FIELDS.map((key) => channel[key] ?? ''));
}

export function toSubscriptionsCsv(channels) {
  if (!channels.length) return '';
  // Handles are read from the page URL by this extension, not typed by anyone,
  // so the leading `@` is safe and must reach the file as-is.
  return toCsv([SUBSCRIPTION_FIELDS, ...rowsOf(channels)], {
    trustedColumns: [SUBSCRIPTION_FIELDS.indexOf('handle')],
  });
}

export function toSubscriptionsJson(channels) {
  if (!channels.length) return '';
  return JSON.stringify(channels.map((channel) =>
    Object.fromEntries(SUBSCRIPTION_FIELDS.map((key) => [key, channel[key] ?? '']))), null, 2);
}

/** Empty string means "nothing to download"; the UI shows a notice instead. */
export function serializeSubscriptions(channels, format = 'csv') {
  return format === 'json' ? toSubscriptionsJson(channels) : toSubscriptionsCsv(channels);
}
