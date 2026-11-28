import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';

export function showCountdown(container, delay, replay) {
  const button = el('button', 'yp-shorts-countdown');
  const label = t('shorts.replay');
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.style.setProperty('--yp-shorts-countdown-delay', `${delay}ms`);
  button.append(iconNode('refresh', 40));
  button.addEventListener('click', replay);
  container.append(button);
  return button;
}
