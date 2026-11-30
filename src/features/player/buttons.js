import { SEL } from '../../core/constants.js';
import { el } from '../../utils/dom.js';
import { iconMaskNode } from '../../ui/icons.js';

/**
 * Player control buttons.
 *
 * YouTube rebuilds its control bar and can leave duplicates behind after a
 * navigation, so mounting is idempotent by class name: the second call returns
 * the button that is already there instead of adding another one.
 */

/** Mount a button before YouTube's settings gear and return it. */
export function ensurePlayerButton({ className, icon, label, onClick }) {
  if (!className) return null;
  const controls = document.querySelector(SEL.rightControls);
  if (!controls) return null;

  // The first class is the identity of the button; extra classes only style it.
  const key = className.trim().split(/\s+/u)[0];
  const existing = controls.querySelector(`.${key}`);
  if (existing) return existing;

  const button = el('button', `${className} yp-player-button ytp-button`);
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  // A masked span, not an inline SVG: Chromium never paints an SVG child of a
  // control-bar button that was mounted during the player's own render (see
  // `iconMask`). The span paints in that exact context.
  const glyph = icon ? iconMaskNode(icon, 24) : null;
  if (glyph) button.append(glyph);
  button.addEventListener('click', (event) => {
    // Keep the click from reaching the player surface, which would toggle
    // playback underneath our own control.
    event.preventDefault();
    event.stopPropagation();
    onClick?.(event);
  });

  const settingsButton = controls.querySelector('.ytp-settings-button');
  if (settingsButton?.parentElement) {
    settingsButton.parentElement.insertBefore(button, settingsButton);
  } else {
    controls.append(button);
  }
  return button;
}

/** Remove every instance of our button, wherever YouTube moved it. */
export function removePlayerButton(className) {
  if (!className) return;
  const key = className.trim().split(/\s+/u)[0];
  for (const node of document.querySelectorAll(`.${key}`)) node.remove();
}

/** Show or hide our button without unmounting it. */
export function setPlayerButtonHidden(className, hidden) {
  if (!className) return;
  const key = className.trim().split(/\s+/u)[0];
  for (const node of document.querySelectorAll(`.${key}`)) node.hidden = hidden;
}
