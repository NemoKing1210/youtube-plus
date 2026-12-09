/**
 * Structured diagnostics for YouTube Plus.
 *
 * Every failure carries a stable `YP-####` code: grep the codebase for the
 * code to jump straight to the throw site. Records go to the session logger
 * (`core/logger.js`) and, when the level and the console switch allow it, to
 * the browser console. `logInfo`/`logDebug` still print when the legacy
 * verbose flag is set, but that flag never bypasses the capture level.
 */

import { getConfig, record } from './logger.js';

export const Codes = {
  /** A bus listener threw while handling an event. */
  BUS_LISTENER: 'YP-1001',
  /** Persisting settings to GM storage failed. */
  SETTINGS_PERSIST: 'YP-1002',
  /** Importing a settings backup failed. */
  SETTINGS_IMPORT: 'YP-1003',
  /** Starting a settings backup download failed. */
  SETTINGS_EXPORT: 'YP-1004',
  /** A feature hook (init/apply/scan/navigate) threw. */
  FEATURE_HOOK: 'YP-1010',
  /** An interface rule threw while previewing or applying. */
  INTERFACE_RULE: 'YP-1101',
  /** The player feature failed to apply its settings. */
  PLAYER_APPLY: 'YP-1201',
  /** Reading or writing saved video positions failed. */
  PLAYER_POSITIONS: 'YP-1202',
  /** A player shortcut action threw. */
  PLAYER_HOTKEY: 'YP-1203',
  /** Capturing or saving a screenshot failed. */
  PLAYER_SCREENSHOT: 'YP-1204',
  /** An extra player button action (transcript, stats) failed. */
  PLAYER_BUTTON: 'YP-1205',
  /** The layout feature failed to apply its settings. */
  LAYOUT_APPLY: 'YP-1301',
  /** The video-card feature failed to apply its settings. */
  CARDS_APPLY: 'YP-1302',
  SHORTS_APPLY: 'YP-1401',
  DISLIKES_API: 'YP-1501',
  DISLIKES_RENDER: 'YP-1502',
  COMMENTKIT_EXTRACT: 'YP-1601',
  COMMENTKIT_CACHE: 'YP-1602',
  COMMENTKIT_RENDER: 'YP-1603',
  /** A comment-filter rule threw while classifying a comment. */
  COMMENT_FILTER: 'YP-1701',
  /** A translation provider request failed or returned no text. */
  TRANSLATE_API: 'YP-1801',
  /** Reading, pruning or persisting the translation cache failed. */
  TRANSLATE_CACHE: 'YP-1802',
  /** Injecting or updating translation UI failed. */
  TRANSLATE_RENDER: 'YP-1803',
  /** The feed feature failed to apply its sort. */
  FEED_APPLY: 'YP-1901',
  /** The feed filter pass failed. */
  FEED_FILTER: 'YP-1902',
  /** The playlist filter pass failed. */
  PLAYLIST_FILTER: 'YP-2001',
  /** One playlist removal through YouTube's menu failed. */
  PLAYLIST_REMOVE: 'YP-2002',
  /** Playlist folders in the guide failed to render. */
  PLAYLIST_FOLDERS: 'YP-2003',
  PLAYLIST_QUEUE: 'YP-2004',
  /** Reading the channel list or starting the subscription download failed. */
  CHANNELS_EXPORT: 'YP-2101',
  /** Loading channel activity feeds failed. */
  CHANNELS_STATUS: 'YP-2102',
  /** One native unsubscribe through YouTube's menu failed. */
  CHANNELS_UNSUBSCRIBE: 'YP-2103',
  /** A new-upload notification check or notification failed. */
  CHANNELS_NOTIFY: 'YP-2104',
  /** The subscription-group filter pass failed. */
  ORGANIZE_FILTER: 'YP-2201',
  ORGANIZE_RSS: 'YP-2202',
};

const BADGE_STYLE =
  'background:#ff0033;color:#fff;border-radius:3px;padding:1px 6px;font-weight:bold';
const WARN_BADGE_STYLE =
  'background:#b58900;color:#fff;border-radius:3px;padding:1px 6px;font-weight:bold';
const CODE_STYLE = 'font-weight:bold';
const INFO_STYLE = 'color:#909090';

const RANK = { off: 0, error: 1, warn: 2, info: 3, debug: 4 };

/** The feature area a `YP-####` code belongs to. */
export function areaForCode(code) {
  const match = /^YP-(\d{4})$/u.exec(String(code ?? ''));
  if (!match) return 'core';
  const value = Number(match[1]);
  if (value === 1301) return 'layout';
  if (value === 1302) return 'cards';
  if (value >= 1000 && value <= 1099) return 'core';
  if (value >= 1100 && value <= 1199) return 'interface';
  if (value >= 1200 && value <= 1299) return 'player';
  if (value >= 1400 && value <= 1499) return 'shorts';
  if (value >= 1500 && value <= 1599) return 'dislikes';
  if (value >= 1600 && value <= 1699) return 'commentKit';
  if (value >= 1700 && value <= 1799) return 'commentFilter';
  if (value >= 1800 && value <= 1899) return 'translate';
  if (value >= 1900 && value <= 1999) return 'feed';
  if (value >= 2000 && value <= 2099) return 'playlists';
  if (value >= 2100 && value <= 2199) return 'channels';
  if (value >= 2200 && value <= 2299) return 'organize';
  return 'core';
}

/** Both legacy spellings of the verbose flag, each guarded on its own. */
function legacyVerbose() {
  try {
    if (typeof window !== 'undefined' && window.__YP_DEBUG__ === true) return true;
  } catch {
    /* sandbox without window access */
  }
  try {
    return localStorage.getItem('yp_debug') === '1';
  } catch {
    return false;
  }
}

/** True when console traces are on: legacy flag or the debug capture level. */
export function isVerbose() {
  return legacyVerbose() || getConfig().level === 'debug';
}

/** Build an Error carrying a stable code plus structured details. */
export function fail(code, message, details, cause) {
  const error = new Error(`[${code}] ${message}`);
  error.code = code;
  if (details !== undefined) error.details = details;
  if (cause !== undefined) error.cause = cause;
  return error;
}

function shouldPrint(level) {
  const config = getConfig();
  if (!config.console || config.level === 'off') return false;
  if ((level === 'info' || level === 'debug') && legacyVerbose()) return true;
  return RANK[level] <= RANK[config.level];
}

function print(printer, badge, code, message, details) {
  if (details === undefined) {
    printer(`%cYouTube Plus%c ${code} ${message}`, badge, CODE_STYLE);
  } else {
    printer(`%cYouTube Plus%c ${code} ${message}`, badge, CODE_STYLE, details);
  }
}

function printTrace(printer, area, message, details) {
  if (details === undefined) {
    printer(`%cYouTube Plus · ${area}%c ${message}`, INFO_STYLE, '');
  } else {
    printer(`%cYouTube Plus · ${area}%c ${message}`, INFO_STYLE, '', details);
  }
}

/** A failure the user or developer must see. */
export function logError(code, message, details) {
  record({ level: 'error', area: areaForCode(code), message, code, details });
  if (shouldPrint('error')) print(console.error, BADGE_STYLE, code, message, details);
}

/** Degraded behavior that recovered on its own. */
export function logWarn(code, message, details) {
  record({ level: 'warn', area: areaForCode(code), message, code, details });
  if (shouldPrint('warn')) print(console.warn, WARN_BADGE_STYLE, code, message, details);
}

/** An info event or breadcrumb. */
export function logInfo(area, message, details) {
  record({ level: 'info', area, message, details });
  if (shouldPrint('info')) printTrace(console.info, area, message, details);
}

/** A fine-grained development trace. */
export function logDebug(area, message, details) {
  record({ level: 'debug', area, message, details });
  if (shouldPrint('debug')) printTrace(console.debug, area, message, details);
}
