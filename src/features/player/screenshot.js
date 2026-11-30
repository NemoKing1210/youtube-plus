import { SEL } from '../../core/constants.js';
import { Codes, logError } from '../../core/debug.js';
import { getFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { ensurePlayerButton, removePlayerButton, setPlayerButtonHidden } from './buttons.js';

/**
 * Current-frame screenshots. The frame is drawn into a local canvas and turned
 * into a PNG blob; nothing leaves the page. YouTube serves MSE blob URLs, which
 * are same-origin in practice, but a browser that still taints the canvas
 * rejects the capture — that becomes one toast and the player keeps working.
 */

const SAVE_MODES = ['file', 'clipboard'];
const BUTTON_CLASS = 'yp-screenshot';

/** `youtube-<id>-<mmss>.png`, with the position rounded down to the second. */
export function fileName(videoId, seconds) {
  const id = String(videoId ?? '')
    .replace(/[^A-Za-z0-9_-]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 64) || 'video';
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const rest = String(total % 60).padStart(2, '0');
  return `youtube-${id}-${minutes}${rest}.png`;
}

/** The chosen save mode; anything unknown falls back to a download. */
export function saveMode(value) {
  return SAVE_MODES.includes(value) ? value : 'file';
}

/** Draw the current frame and resolve a PNG blob. */
export function captureFrame(video) {
  return new Promise((resolve, reject) => {
    const width = Number(video?.videoWidth);
    const height = Number(video?.videoHeight);
    if (!(width > 0) || !(height > 0)) {
      reject(new Error('The video has no decoded frame yet'));
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      reject(new Error('Canvas is unavailable'));
      return;
    }
    try {
      context.drawImage(video, 0, 0, width, height);
    } catch (error) {
      reject(error);
      return;
    }
    if (typeof canvas.toBlob !== 'function') {
      try {
        const encoded = canvas.toDataURL('image/png').split(',')[1];
        const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
        resolve(new Blob([bytes], { type: 'image/png' }));
      } catch (error) {
        reject(error);
      }
      return;
    }
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('The frame could not be encoded'));
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}

/** Start a local download of a blob. */
export function saveBlob(blob, name) {
  const anchor = document.createElement('a');
  const url = URL.createObjectURL(blob);
  try {
    anchor.download = name;
    anchor.href = url;
    anchor.click();
  } finally {
    anchor.removeAttribute('href');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/**
 * Copy a blob as an image. Returns `'clipboard'` when the Clipboard API took
 * it, `'file'` when the fallback saved it instead, and `'failed'` otherwise.
 *
 * @param {Blob} blob
 * @param {{clipboard?: object, ClipboardItemClass?: Function, fallback?: () => void}} [options]
 * @returns {Promise<'clipboard'|'file'|'failed'>}
 */
export async function copyBlob(blob, options = {}) {
  const clipboard = options.clipboard ?? globalThis.navigator?.clipboard;
  const ClipboardItemClass = options.ClipboardItemClass ?? globalThis.ClipboardItem;
  if (clipboard && typeof ClipboardItemClass === 'function') {
    try {
      const type = blob.type || 'image/png';
      await clipboard.write([new ClipboardItemClass({ [type]: blob })]);
      return 'clipboard';
    } catch {
      /* fall through to the download path */
    }
  }
  if (options.fallback) {
    try {
      options.fallback();
      return 'file';
    } catch {
      return 'failed';
    }
  }
  return 'failed';
}

function isAdPlaying(player) {
  return (
    player?.classList?.contains('ad-showing') === true ||
    player?.classList?.contains('ad-interrupting') === true
  );
}

/** Mount the camera button in YouTube's control bar. */
export function ensureScreenshotButton() {
  const button = ensurePlayerButton({
    className: BUTTON_CLASS,
    icon: 'camera',
    label: t('player.screenshot'),
    onClick: () => {
      takeScreenshot();
    },
  });
  if (button) syncScreenshotVisibility();
}

/** Remove the camera button and any ad-state it carried. */
export function removeScreenshotButton() {
  removePlayerButton(BUTTON_CLASS);
}

/**
 * Hide the button while an ad owns the player: an ad frame is neither the
 * video the user asked for nor something they can keep.
 */
export function syncScreenshotVisibility(player = document.querySelector(SEL.player)) {
  setPlayerButtonHidden(BUTTON_CLASS, isAdPlaying(player));
}

function videoIdOf(player) {
  return player?.getVideoData?.()?.video_id || new URL(location.href).searchParams.get('v') || '';
}

/** Capture and save or copy the current frame, reporting the outcome. */
export async function takeScreenshot() {
  const player = document.querySelector(SEL.player);
  const video = document.querySelector(SEL.video);
  if (!video) {
    showToast(t('player.screenshotUnavailable'), { type: 'info' });
    return;
  }
  if (isAdPlaying(player)) {
    showToast(t('player.screenshotAd'), { type: 'info' });
    return;
  }
  try {
    const blob = await captureFrame(video);
    const name = fileName(videoIdOf(player), video.currentTime);
    if (saveMode(getFeatureSettings('player')?.screenshotSaveAs) === 'clipboard') {
      const result = await copyBlob(blob, { fallback: () => saveBlob(blob, name) });
      if (result === 'clipboard') {
        showToast(t('player.screenshotCopied'), { type: 'success' });
      } else if (result === 'file') {
        showToast(t('player.screenshotSaved'), { type: 'info' });
      } else {
        showToast(t('player.screenshotFailed'), { type: 'error' });
      }
      return;
    }
    saveBlob(blob, name);
    showToast(t('player.screenshotSaved'), { type: 'success' });
  } catch (error) {
    logError(Codes.PLAYER_SCREENSHOT, 'screenshot capture failed', { error });
    showToast(t('player.screenshotFailed'), { type: 'error' });
  }
}
