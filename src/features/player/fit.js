import { SEL } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { ensurePlayerButton, removePlayerButton } from './buttons.js';

/**
 * Fill-window mode.
 *
 * `data-yp-fill` on `#movie_player` pins it to the viewport through CSS. The
 * player sizes its own video from its measured box, so after every change we
 * ask the page for a resize — YouTube then relayouts the video for the new
 * dimensions. Nothing is stored: leaving the page or the feature restores the
 * normal layout.
 */

const BUTTON_CLASS = 'yp-fit';
const ATTR = 'data-yp-fill';

const playerEl = () => document.querySelector(SEL.player);

export function isFillOn(player = playerEl()) {
  return player?.hasAttribute(ATTR) === true;
}

function syncButton() {
  const button = document.querySelector(`.${BUTTON_CLASS}`);
  if (!button) return;
  const on = isFillOn();
  button.classList.toggle('is-active', on);
  button.setAttribute('aria-pressed', String(on));
}

function remeasure() {
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

/** Toggle fill mode; returns the new state, or false without a player. */
export function toggleFit() {
  const player = playerEl();
  if (!player) return false;
  const next = !isFillOn(player);
  player.toggleAttribute(ATTR, next);
  syncButton();
  remeasure();
  return next;
}

/** Return the player to the normal layout. */
export function resetFit() {
  const player = playerEl();
  if (player?.hasAttribute(ATTR)) {
    player.removeAttribute(ATTR);
    remeasure();
  }
  syncButton();
}

/** Add the fill-window button to the player controls. */
export function ensureFitButton() {
  const button = ensurePlayerButton({
    className: BUTTON_CLASS,
    icon: 'expand',
    label: t('player.fitToWindow'),
    onClick: () => {
      toggleFit();
    },
  });
  if (button) syncButton();
}

export function removeFitButton() {
  resetFit();
  removePlayerButton(BUTTON_CLASS);
}

// Browser fullscreen has its own layout; never stack fill mode on top of it.
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) resetFit();
}, true);
