import { SEL } from '../../core/constants.js';
import { Codes, logError, logInfo } from '../../core/debug.js';
import { getFeatureSettings, updateFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { copyText } from '../../utils/clipboard.js';
import { isTypingTarget, resolveAction } from './keymap.js';
import { togglePip } from './pip.js';
import { takeScreenshot } from './screenshot.js';
import { SPEED_STEP, stepSpeed } from './speed.js';

/**
 * Player shortcuts. The handler only guards the page and resolves the action;
 * every action runs on the current video and never throws out of a keydown.
 * Bindings live in the player hotkeys setting (see keymap.js), so a user can
 * rebind, unbind or reset them in settings.
 */

const SEEK_STEP = 10;
const VOLUME_STEP = 0.1;
const SHORTS_LIKE = 'reel-action-bar-view-model like-button-view-model';
const SHORTS_DISLIKE = 'reel-action-bar-view-model dislike-button-view-model';

let bound = false;
let enabled = false;
let bindings = {};

const playerEl = () => document.querySelector(SEL.player);
const videoEl = () => document.querySelector(SEL.video);

function videoIdOf(player) {
  return player?.getVideoData?.()?.video_id || new URL(location.href).searchParams.get('v') || '';
}

function applyRate(player, video, rate) {
  if (typeof player?.setPlaybackRate === 'function') player.setPlaybackRate(rate);
  else if (video) video.playbackRate = rate;
}

function isPlaying(player, video) {
  try {
    if (typeof player?.getPlayerState === 'function') return player.getPlayerState() === 1;
  } catch {
    /* the player API is best-effort */
  }
  return video ? !video.paused : false;
}

function clickInside(node) {
  if (!node) return false;
  const button = node.matches?.('button') ? node : node.querySelector?.('button');
  (button || node).click();
  return true;
}

function toggleFullscreen(player) {
  if (typeof player?.toggleFullscreen === 'function') {
    player.toggleFullscreen();
    return;
  }
  clickInside(document.querySelector('.ytp-fullscreen-button'));
}

function seekBy(player, video, delta) {
  const duration = Number(player?.getDuration?.() ?? video?.duration);
  if (!video || !Number.isFinite(duration)) return;
  const target = Math.min(Math.max(0, video.currentTime + delta), duration);
  if (typeof player?.seekTo === 'function') player.seekTo(target, true);
  else video.currentTime = target;
}

async function copy(value, successKey, failureKey) {
  const ok = await copyText(value);
  showToast(t(ok ? successKey : failureKey), { type: ok ? 'success' : 'error' });
}

function runAction(action, player, video) {
  switch (action) {
    case 'playPause':
      if (isPlaying(player, video)) {
        if (typeof player?.pauseVideo === 'function') player.pauseVideo();
        else video.pause();
      } else if (typeof player?.playVideo === 'function') {
        player.playVideo();
      } else {
        video.play().catch(() => {});
      }
      return;
    case 'seekBack':
      seekBy(player, video, -SEEK_STEP);
      return;
    case 'seekForward':
      seekBy(player, video, SEEK_STEP);
      return;
    case 'speedDown':
    case 'speedUp': {
      const rate = stepSpeed(video.playbackRate, action === 'speedUp' ? SPEED_STEP : -SPEED_STEP);
      applyRate(player, video, rate);
      showToast(`${rate.toFixed(2)}×`, { type: 'info', duration: 1.2, force: false });
      return;
    }
    case 'volumeDown':
    case 'volumeUp':
      video.volume = Math.min(1, Math.max(0, video.volume + (action === 'volumeUp' ? VOLUME_STEP : -VOLUME_STEP)));
      return;
    case 'previousVideo':
      player.previousVideo?.();
      return;
    case 'nextVideo':
      player.nextVideo?.();
      return;
    case 'fullscreen':
      toggleFullscreen(player);
      return;
    case 'theater':
      clickInside(document.querySelector('.ytp-size-button'));
      return;
    case 'pip':
      togglePip(video);
      return;
    case 'loop': {
      const next = getFeatureSettings('player')?.loop !== true;
      updateFeatureSettings('player', { loop: next });
      showToast(`${t('player.loop')} · ${t(next ? 'common.on' : 'common.off')}`, {
        type: 'info',
        duration: 1.2,
      });
      return;
    }
    case 'captions':
      clickInside(document.querySelector('.ytp-subtitles-button'));
      return;
    case 'like':
      clickInside(document.querySelector(SEL.watchLike) || document.querySelector(SHORTS_LIKE));
      return;
    case 'dislike':
      clickInside(document.querySelector(SEL.watchDislike) || document.querySelector(SHORTS_DISLIKE));
      return;
    case 'copyUrl': {
      const id = videoIdOf(player);
      if (!id) return;
      const seconds = Math.max(0, Math.floor(Number(video?.currentTime) || 0));
      copy(`${location.origin}/watch?v=${id}&t=${seconds}s`, 'player.copied', 'player.copyFailed');
      return;
    }
    case 'copyId': {
      const id = videoIdOf(player);
      if (id) copy(id, 'player.copied', 'player.copyFailed');
      return;
    }
    case 'screenshot':
      // The capture reports its own outcome; a failure never escapes the keydown.
      takeScreenshot();
      return;
    default:
      /* new action without a handler yet: keep the key from doing nothing weird */
      logInfo('player', 'unhandled shortcut action', { action });
  }
}

function onKeyDown(event) {
  if (!enabled) return;
  // A held key repeats keydown; stepping speed on every repeat would race
  // through the whole range in a fraction of a second.
  if (event.repeat) return;
  // Browser-owned combinations cannot be captured reliably.
  if (event.ctrlKey || event.metaKey) return;
  if (isTypingTarget(event.target)) return;
  if (document.querySelector('#yp-settings-root, .yp-confirm-overlay')) return;

  const action = resolveAction(bindings, event);
  if (!action) return;
  const player = playerEl();
  const video = videoEl();
  if (!player || !video) return;

  event.preventDefault();
  try {
    runAction(action, player, video);
  } catch (error) {
    logError(Codes.PLAYER_HOTKEY, `shortcut "${action}" failed`, { error });
  }
}

/** Bind once; later calls only refresh the keymap and the enable flag. */
export function bindPlayerHotkeys(cfg) {
  bindings = cfg?.hotkeys || {};
  enabled = cfg?.hotkeysEnabled === true;
  if (!enabled) {
    unbindPlayerHotkeys();
    return;
  }
  if (bound) return;
  document.addEventListener('keydown', onKeyDown, true);
  bound = true;
}

export function unbindPlayerHotkeys() {
  if (!bound) return;
  document.removeEventListener('keydown', onKeyDown, true);
  bound = false;
}
