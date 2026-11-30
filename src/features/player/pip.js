import { SEL } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { ensurePlayerButton, removePlayerButton } from './buttons.js';

const BUTTON_CLASS = 'yp-pip';

/** Add the PiP button next to YouTube's own controls. */
export function ensurePipButton() {
  if (document.pictureInPictureEnabled !== true) {
    removePipButton();
    return;
  }
  const button = ensurePlayerButton({
    className: BUTTON_CLASS,
    icon: 'pip',
    label: t('player.pip'),
    onClick: () => {
      const video = document.querySelector(SEL.video);
      if (video) togglePip(video);
    },
  });
  if (button) syncButton();
}

export function removePipButton() {
  removePlayerButton(BUTTON_CLASS);
}

export function togglePip(video) {
  if (!video || document.pictureInPictureEnabled !== true) return;
  if (document.pictureInPictureElement) {
    document.exitPictureInPicture().catch(() => {});
    return;
  }
  video.requestPictureInPicture?.().catch(() => {});
}

function syncButton() {
  const button = document.querySelector(`.${BUTTON_CLASS}`);
  if (!button) return;
  button.classList.toggle('is-active', Boolean(document.pictureInPictureElement));
}

document.addEventListener('enterpictureinpicture', syncButton, true);
document.addEventListener('leavepictureinpicture', syncButton, true);
