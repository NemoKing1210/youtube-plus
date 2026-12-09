import { getFeatureSettings, updateFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import {
  createButton,
  createButtonRow,
  createHint,
  createNumber,
  createSelect,
  createSwitch,
  createTextInput,
} from '../settings/controls.js';
import { createSection } from '../settings/renderer.js';
import { STALE_DAYS } from './activity.js';
import { NOTIFY_INTERVAL, NOTIFY_MAX, NOTIFY_SCOPES } from './notify-core.js';
import { exportSubscriptions } from './engine.js';
import {
  EXPORT_CAP,
  EXPORT_FORMATS,
  FORMAT_OPTIONS,
  NOTIFY_SCOPE_OPTIONS,
  STATUS_FILTERS,
  STATUS_FILTER_OPTIONS,
} from './settings.js';

/**
 * The subscription export card in Settings → Backup: the format and the cap,
 * plus a button that starts the export when the channels page is open and
 * otherwise says where the list lives.
 */
export function subscriptionsExportCard() {
  const cfg = getFeatureSettings('channels') || {};
  const card = createSection(t('channels.exportTitle'));
  card.append(el('p', 'yp-card__desc', t('channels.exportHint')));

  const format = createSelect({
    label: t('channels.format'),
    hint: t('channels.formatHint'),
    value: EXPORT_FORMATS.includes(cfg.exportFormat) ? cfg.exportFormat : 'csv',
    options: FORMAT_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) })),
    onChange: (value) => updateFeatureSettings('channels', { exportFormat: value }),
  });

  const cap = createNumber({
    label: t('channels.cap'),
    hint: t('channels.capHint'),
    value: cfg.exportCap ?? EXPORT_CAP.default,
    min: EXPORT_CAP.min,
    max: EXPORT_CAP.max,
    step: EXPORT_CAP.step,
    onChange: (value) => updateFeatureSettings('channels', { exportCap: value }),
  });

  const button = createButton({
    label: t('channels.export'),
    variant: 'primary',
    onClick: () => {
      void exportSubscriptions();
    },
  });

  card.append(format.row, cap.row, createButtonRow(button), createHint(t('channels.backupHint')));
  return card;
}

/**
 * The activity card: the opt-in switch, the threshold and the default filter.
 * Enabling it is the disclosure: the hint says exactly which public feed is
 * requested and that the answer never leaves the browser.
 */
export function channelActivityCard() {
  const cfg = getFeatureSettings('channels') || {};
  const card = createSection(t('channels.status.title'));
  card.append(el('p', 'yp-card__desc', t('channels.status.enabledHint')));

  const days = createNumber({
    label: t('channels.status.staleDays'),
    hint: t('channels.status.staleDaysHint'),
    value: cfg.staleDays ?? STALE_DAYS.default,
    min: STALE_DAYS.min,
    max: STALE_DAYS.max,
    step: 1,
    onChange: (value) => updateFeatureSettings('channels', { staleDays: value }),
  });

  const filter = createSelect({
    label: t('channels.status.filter'),
    hint: t('channels.status.filterHint'),
    value: STATUS_FILTERS.includes(cfg.statusFilter) ? cfg.statusFilter : 'all',
    options: STATUS_FILTER_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) })),
    onChange: (value) => updateFeatureSettings('channels', { statusFilter: value }),
  });

  const toggle = createSwitch({
    label: t('channels.status.enabled'),
    checked: cfg.showStatus === true,
    onChange: (checked) => {
      updateFeatureSettings('channels', { showStatus: checked });
      days.row.hidden = !checked;
      filter.row.hidden = !checked;
    },
  });

  days.row.hidden = cfg.showStatus !== true;
  filter.row.hidden = cfg.showStatus !== true;
  card.append(toggle.row, days.row, filter.row);
  return card;
}

/**
 * The notification card: the opt-in switch and the schedule. Enabling asks the
 * userscript manager for its notification permission; without it the same
 * message arrives as an in-page toast. Checks exist only while a YouTube tab
 * is open and visible, which is the userscript's hard limit.
 */
export function channelNotifyCard() {
  const cfg = getFeatureSettings('channels') || {};
  const card = createSection(t('channels.notify.title'));
  card.append(el('p', 'yp-card__desc', t('channels.notify.enabledHint')));

  const scope = createSelect({
    label: t('channels.notify.scope'),
    hint: t('channels.notify.scopeHint'),
    value: NOTIFY_SCOPES.includes(cfg.notifyScope) ? cfg.notifyScope : 'groups',
    options: NOTIFY_SCOPE_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) })),
    onChange: (value) => updateFeatureSettings('channels', { notifyScope: value }),
  });

  const interval = createNumber({
    label: t('channels.notify.interval'),
    hint: t('channels.notify.intervalHint'),
    value: cfg.notifyInterval ?? NOTIFY_INTERVAL.default,
    min: NOTIFY_INTERVAL.min,
    max: NOTIFY_INTERVAL.max,
    step: 5,
    onChange: (value) => updateFeatureSettings('channels', { notifyInterval: value }),
  });

  const max = createNumber({
    label: t('channels.notify.max'),
    hint: t('channels.notify.maxHint'),
    value: cfg.notifyMax ?? NOTIFY_MAX.default,
    min: NOTIFY_MAX.min,
    max: NOTIFY_MAX.max,
    step: 1,
    onChange: (value) => updateFeatureSettings('channels', { notifyMax: value }),
  });

  const quietFrom = createTextInput({
    label: t('channels.notify.quietFrom'),
    hint: t('channels.notify.quietHint'),
    value: cfg.notifyQuietFrom ?? '',
    placeholder: '22:00',
    maxLength: 5,
    onChange: (value) => updateFeatureSettings('channels', { notifyQuietFrom: value }),
  });

  const quietTo = createTextInput({
    label: t('channels.notify.quietTo'),
    value: cfg.notifyQuietTo ?? '',
    placeholder: '08:00',
    maxLength: 5,
    onChange: (value) => updateFeatureSettings('channels', { notifyQuietTo: value }),
  });

  const children = [scope.row, interval.row, max.row, quietFrom.row, quietTo.row];
  const toggle = createSwitch({
    label: t('channels.notify.enabled'),
    checked: cfg.notify === true,
    onChange: (checked) => {
      updateFeatureSettings('channels', { notify: checked });
      for (const row of children) row.hidden = !checked;
    },
  });
  for (const row of children) row.hidden = cfg.notify !== true;
  card.append(toggle.row, ...children, createHint(t('channels.notify.hint')));
  return card;
}
