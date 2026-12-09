import { field } from '../../core/schema.js';
import { STALE_DAYS } from './activity.js';
import { NOTIFY_INTERVAL, NOTIFY_MAX, NOTIFY_SCOPES } from './notify-core.js';

/**
 * Subscription tools settings: the export format and cap, plus the opt-in
 * activity pass. Both render as cards in the Backup tab, because they concern
 * the subscription list rather than the page in front of the user.
 */

export const EXPORT_FORMATS = ['csv', 'json'];
export const EXPORT_CAP = Object.freeze({ min: 100, max: 5000, step: 100, default: 5000 });
export const STATUS_FILTERS = ['all', 'stale', 'active'];

/** Literal keys keep `check:i18n` able to see every option. */
export const FORMAT_OPTIONS = [
  { value: 'csv', labelKey: 'channels.format.csv' },
  { value: 'json', labelKey: 'channels.format.json' },
];

export const STATUS_FILTER_OPTIONS = [
  { value: 'all', labelKey: 'channels.status.filter.all' },
  { value: 'stale', labelKey: 'channels.status.filter.stale' },
  { value: 'active', labelKey: 'channels.status.filter.active' },
];

export const NOTIFY_SCOPE_OPTIONS = [
  { value: 'groups', labelKey: 'channels.notify.scope.groups' },
  { value: 'all', labelKey: 'channels.notify.scope.all' },
];

export function channelsFields() {
  return {
    exportFormat: field.enum(EXPORT_FORMATS, 'csv'),
    exportCap: field.int(EXPORT_CAP.default, { min: EXPORT_CAP.min, max: EXPORT_CAP.max }),
    showStatus: field.bool(false),
    staleDays: field.int(STALE_DAYS.default, { min: STALE_DAYS.min, max: STALE_DAYS.max }),
    statusFilter: field.enum(STATUS_FILTERS, 'all'),
    notify: field.bool(false),
    notifyScope: field.enum(NOTIFY_SCOPES, 'groups'),
    notifyInterval: field.int(NOTIFY_INTERVAL.default, NOTIFY_INTERVAL),
    notifyQuietFrom: field.string('', { maxLength: 5 }),
    notifyQuietTo: field.string('', { maxLength: 5 }),
    notifyMax: field.int(NOTIFY_MAX.default, NOTIFY_MAX),
  };
}
