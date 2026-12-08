import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { PANEL_HEIGHT } from './settings.js';

/**
 * Height the panel should use: pinning always follows the player, otherwise
 * the saved manual height wins only in manual mode.
 */
export function panelHeightFor(settings, playerHeight) {
  if (settings.pinned === true) return playerHeight;
  return settings.heightMode === 'manual' ? settings.panelHeight : playerHeight;
}

export function createHeightControl(panel, save) {
  const { min, max, step } = PANEL_HEIGHT;
  const handle = el('div', 'yp-ck-resize');
  handle.tabIndex = 0;
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', 'horizontal');
  handle.setAttribute('aria-label', t('commentKit.resize'));
  handle.setAttribute('aria-controls', 'yp-ck-content');
  handle.setAttribute('aria-valuemin', String(min));
  handle.setAttribute('aria-valuemax', String(max));
  handle.title = t('commentKit.resizeHint');
  let preferred;
  let drag;

  const clamp = (height) => Math.round(Math.min(max, Math.max(min, height)));
  const value = () => clamp(panel.getBoundingClientRect().height);

  function paint(height) {
    const size = Number.isFinite(height) && height > 0 ? `${clamp(height)}px` : '';
    if (panel.style.getPropertyValue('--yp-ck-height') !== size) {
      panel.style.setProperty('--yp-ck-height', size);
      // The handle reports the value it clamped to, not the browser's later
      // measurement, so the two cannot disagree about the maximum.
      handle.setAttribute('aria-valuenow', String(size ? clamp(height) : value()));
    }
  }

  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || drag) return;
    handle.setPointerCapture(event.pointerId);
    drag = { pointer: event.pointerId, y: event.clientY, height: value(), next: null,
      direction: panel.classList.contains('yp-ck-fixed') ? -1 : 1 };
  });
  handle.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.pointer) return;
    const delta = drag.direction * (event.clientY - drag.y);
    if (drag.next === null && Math.abs(delta) < 3) return;
    drag.next = clamp(drag.height + delta);
    paint(drag.next);
  });
  handle.addEventListener('pointerup', (event) => {
    if (event.pointerId !== drag?.pointer) return;
    const next = drag.next;
    drag = null;
    if (next !== null) save(next);
  });
  handle.addEventListener('lostpointercapture', () => {
    if (!drag) return;
    drag = null;
    paint(preferred);
  });
  handle.addEventListener('dblclick', () => save(null));
  handle.addEventListener('focus', () => handle.setAttribute('aria-valuenow', String(value())));
  handle.addEventListener('keydown', (event) => {
    const positions = {
      ArrowUp: () => clamp(value() + step),
      ArrowDown: () => clamp(value() - step),
      Home: () => min,
      End: () => max,
      Enter: () => null,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    save(positions[event.key]());
  });

  return {
    handle,
    update(height) {
      preferred = height;
      if (!drag) paint(height);
      if (!handle.hasAttribute('aria-valuenow')) handle.setAttribute('aria-valuenow', String(value()));
    },
  };
}
