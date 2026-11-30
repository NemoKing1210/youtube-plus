import { SEL } from '../../core/constants.js';
import { el } from '../../utils/dom.js';
import { iconNode } from '../../ui/icons.js';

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

  const existing = controls.querySelector(`.${className}`);
  if (existing) return existing;

  const button = el('button', `${className} yp-player-button ytp-button`);
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  const glyph = icon ? iconNode(icon) : null;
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
  for (const node of document.querySelectorAll(`.${className}`)) node.remove();
}

/** Show or hide our button without unmounting it. */
export function setPlayerButtonHidden(className, hidden) {
  for (const node of document.querySelectorAll(`.${className}`)) node.hidden = hidden;
}
