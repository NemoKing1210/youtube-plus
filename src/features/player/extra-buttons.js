import { SEL } from '../../core/constants.js';
import { Codes, logError, logInfo } from '../../core/debug.js';
import { nativeTranscriptButton, readTranscript, transcriptRoot } from '../../core/transcript.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { copyText } from '../../utils/clipboard.js';
import { downloadExport, toTXT } from '../commentKit/export.js';
import { seekBy, SEEK_STEP, stepRate, timestampedUrl } from './actions.js';
import { EXTRA_BUTTONS } from './buttons-spec.js';
import { ensurePlayerButton, removePlayerButton, setPlayerButtonHidden } from './buttons.js';

/**
 * The extra player buttons: seek, speed, copy and transcript actions next to
 * YouTube's own controls. The descriptors in `buttons-spec.js` drive both the
 * control bar and the settings switches, so the two can never drift apart.
 *
 * The transcript button copies the text; Shift-click downloads it through the
 * same TXT formatter Comment Kit exports. The stats button opens YouTube's own
 * "Stats for nerds" menu item; that item has no stable class, so it is matched
 * by its label and the button hides itself when no menu item matches.
 */

const STATS_CLASS = 'yp-btn-stats';
const TRANSCRIPT_WAIT_MS = 4000;
const TRANSCRIPT_POLL_MS = 100;
const MENU_WAIT_MS = 300;
const MENU_POLL_MS = 50;

// No stable class exists for "Stats for nerds", so match the label the player
// itself renders, in every UI language we ship plus English.
const STATS_LABELS = [
  'stats for nerds',
  'nerds',
  'статистика',
  'statistiken',
  'estadísticas',
  'estatísticas',
  'statistiques',
  '統計',
  '统计',
];

// Latched until the next navigation: a player without the menu item (old
// build, odd locale) should not show a button that can never work.
let statsMissing = false;

const playerEl = () => document.querySelector(SEL.player);
const videoEl = () => document.querySelector(SEL.video);

function videoIdOf(player) {
  return player?.getVideoData?.()?.video_id || new URL(location.href).searchParams.get('v') || '';
}

function poll(read, timeout) {
  return new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      let value = null;
      try {
        value = read();
      } catch {
        value = null;
      }
      if (value) resolve(value);
      else if (Date.now() - started >= timeout) resolve(null);
      else setTimeout(tick, TRANSCRIPT_POLL_MS);
    };
    tick();
  });
}

function toastCopy(ok) {
  showToast(t(ok ? 'player.copied' : 'player.copyFailed'), { type: ok ? 'success' : 'error' });
}

/** The transcript as the Comment Kit TXT export would write it. */
export function transcriptText(segments) {
  return Array.isArray(segments) && segments.length ? toTXT(segments, 'transcript') : '';
}

function readSegments(root) {
  const { segments } = readTranscript(root);
  return segments?.length ? segments : null;
}

/** Read the open transcript, opening YouTube's own panel when needed. */
async function collectTranscript() {
  let root = transcriptRoot(document);
  if (!root) {
    const opener = nativeTranscriptButton(document);
    if (!opener) return null;
    opener.click();
    root = await poll(() => transcriptRoot(document), TRANSCRIPT_WAIT_MS);
  }
  if (!root) return null;
  try {
    const first = readSegments(root);
    if (first) return first;
  } catch {
    /* the panel can be mid-rebuild; poll below */
  }
  return poll(() => readSegments(root), TRANSCRIPT_WAIT_MS);
}

async function transcriptAction(button, event) {
  const segments = await collectTranscript();
  if (!segments) {
    showToast(t('player.transcriptMissing'), { type: 'info' });
    return;
  }
  if (event?.shiftKey) {
    // `downloadExport` drives an anchor, and our control is a <button>.
    const anchor = document.createElement('a');
    downloadExport(anchor, segments, 'transcript', videoIdOf(playerEl()), 'txt');
    showToast(t('player.transcriptDownloaded'), { type: 'success' });
    return;
  }
  toastCopy(await copyText(transcriptText(segments)));
}

function itemLabel(item) {
  return item?.querySelector?.('.ytp-menuitem-label')?.textContent ?? item?.textContent ?? '';
}

/** True when a player menu label names "Stats for nerds". */
export function isStatsLabel(text) {
  const value = String(text ?? '').trim().toLowerCase().replace(/\s+/gu, ' ');
  return Boolean(value) && STATS_LABELS.some((label) => value.includes(label));
}

/** The player's own "Stats for nerds" menu item, or null. */
export function findStatsItem(menu) {
  if (typeof menu?.querySelectorAll !== 'function') return null;
  return [...menu.querySelectorAll('.ytp-menuitem')].find((item) => isStatsLabel(itemLabel(item))) || null;
}

function menuVisible(menu) {
  try {
    return getComputedStyle(menu).display !== 'none';
  } catch {
    return false;
  }
}

async function toggleStats() {
  const player = playerEl();
  const menu = player?.querySelector('.ytp-settings-menu');
  const gear = player?.querySelector('.ytp-settings-button') || document.querySelector('.ytp-settings-button');
  if (!menu || !gear) return false;

  let item = findStatsItem(menu);
  if (!item) {
    const wasOpen = menuVisible(menu);
    gear.click();
    item = await poll(() => findStatsItem(menu), MENU_WAIT_MS);
    if (!item) {
      // Leave the player as we found it: close the menu we opened.
      if (!wasOpen) gear.click();
      return false;
    }
  }
  item.click();
  return true;
}

async function statsAction() {
  if (await toggleStats()) return;
  statsMissing = true;
  setPlayerButtonHidden(STATS_CLASS, true);
  showToast(t('player.statsMissing'), { type: 'info' });
  logInfo('player', 'stats item unavailable');
}

const HANDLERS = {
  seekBack: () => {
    const player = playerEl();
    if (player) seekBy(player, videoEl(), -SEEK_STEP);
  },
  seekForward: () => {
    const player = playerEl();
    if (player) seekBy(player, videoEl(), SEEK_STEP);
  },
  speedDown: () => {
    const rate = stepRate(playerEl(), videoEl(), -1);
    showToast(`${rate.toFixed(2)}×`, { type: 'info', duration: 1.2 });
  },
  speedUp: () => {
    const rate = stepRate(playerEl(), videoEl(), 1);
    showToast(`${rate.toFixed(2)}×`, { type: 'info', duration: 1.2 });
  },
  copyUrl: async () => {
    const id = videoIdOf(playerEl());
    if (!id) return;
    toastCopy(await copyText(timestampedUrl(id, videoEl()?.currentTime, location.origin)));
  },
  copyId: async () => {
    const id = videoIdOf(playerEl());
    if (id) toastCopy(await copyText(id));
  },
  transcript: transcriptAction,
  stats: statsAction,
};

async function runButton(button, event) {
  try {
    await HANDLERS[button.id]?.(document.querySelector(`.${button.className}`), event);
  } catch (error) {
    logError(Codes.PLAYER_BUTTON, `extra button "${button.id}" failed`, { error });
  }
}

/**
 * Mount, remove or unhide the extra buttons to match the settings. Idempotent:
 * `ensurePlayerButton` returns the button that is already there.
 */
export function syncExtraButtons(cfg) {
  if (!cfg || cfg.enabled === false) {
    removeExtraButtons();
    return;
  }
  for (const button of EXTRA_BUTTONS) {
    if (cfg[button.field] !== true) {
      removePlayerButton(button.className);
      continue;
    }
    const node = ensurePlayerButton({
      className: button.className,
      icon: button.icon,
      label: t(button.labelKey),
      onClick: (event) => {
        void runButton(button, event);
      },
    });
    if (node && button.id === 'stats') node.hidden = statsMissing;
  }
}

export function removeExtraButtons() {
  for (const button of EXTRA_BUTTONS) removePlayerButton(button.className);
}

/** A new video or page gets a fresh chance to find the stats item. */
export function resetExtraButtonState() {
  statsMissing = false;
}
