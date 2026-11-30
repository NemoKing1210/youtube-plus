import { DEFAULT_TOAST_POSITION, TOAST_POSITIONS } from '../../core/constants.js';
import { registerFeature } from '../../core/features.js';
import { field } from '../../core/schema.js';
import { configureLocale, SUPPORTED_LOCALES, t } from '../../i18n/index.js';
import { CHANNEL_TABS, channelRedirect } from './channel.js';
import { generalTab } from './settings.js';

/**
 * The last channel URL a redirect was attempted for. If `location.replace` is
 * blocked (or the manager re-runs the hook for the same URL), this keeps a
 * broken redirect from repeating on every navigation event.
 */
let redirectedFrom = '';
/** The last applied landing tab, read by `navigate` without touching storage. */
let channelTab = 'default';

/**
 * Send a channel root to the chosen tab. `replace` keeps the redirect out of
 * the history, so Back never bounces through it again.
 * @param {{ pathname?: string, search?: string, hash?: string }} locationLike
 * @param {string} tab
 */
function applyChannelTab(locationLike, tab) {
  if (!CHANNEL_TABS.includes(tab) || tab === 'default') return;
  const target = channelRedirect(locationLike, tab);
  if (!target) return;
  const from = `${locationLike.pathname ?? ''}${locationLike.search ?? ''}${locationLike.hash ?? ''}`;
  if (target === from || from === redirectedFrom) return;
  redirectedFrom = from;
  try {
    location.replace(target);
  } catch {
    /* a manager without a writable location leaves the page as it is */
  }
}

/** Script-wide settings: UI language, channel landing tab, hotkey and toasts. */
registerFeature({
  id: 'general',
  order: 0,

  fields: {
    language: field.enum(['auto', ...SUPPORTED_LOCALES], 'auto'),
    navButton: field.bool(true),
    channelTab: field.enum(CHANNEL_TABS, 'default'),
    hotkey: field.bool(true),
    hotkeyHint: field.bool(true),
    toastsEnabled: field.bool(true),
    toastPosition: field.enum(TOAST_POSITIONS, DEFAULT_TOAST_POSITION),
    toastDuration: field.int(5, { min: 0, max: 120 }),
  },

  tabs: [generalTab()],

  navigate(url) {
    let parsed;
    try {
      parsed = new URL(url, location.origin);
    } catch {
      return;
    }
    applyChannelTab(parsed, channelTab);
  },

  apply(cfg, prev) {
    configureLocale(cfg.language);
    channelTab = cfg.channelTab;
    // Only the boot apply (`prev === null`) redirects. A settings announcement
    // — a live preview draft or a saved change — must not navigate the page
    // the panel is open on: it would discard the unsaved draft. A saved tab
    // takes effect on the next channel visit, through `navigate`.
    if (prev === null) applyChannelTab(location, channelTab);
  },
});
