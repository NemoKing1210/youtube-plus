import { el } from '../../utils/dom.js';

const BUTTON_LABEL = 'label:has(> button:first-child > div:first-child):has(> button + div > span:first-child)';
const ACTION_LABEL = `:scope > button-view-model > ${BUTTON_LABEL}`;
const DECORATIONS = 'yt-touch-feedback-shape, yt-light-shape';
const ACTION_BAR = 'reel-action-bar-view-model';
const SHORTS_PLAYER = '#shorts-player, #movie_player';
/** YouTube's Shorts overlay keeps white labels on a dark scrim in both themes. */
const OVERLAY_LOOK = { color: '#fff', background: 'rgba(0, 0, 0, 0.3)' };

function transparent(color) {
  return !color || color === 'transparent' || /rgba?\([^)]*,\s*0\s*\)$/.test(color);
}

/**
 * The colours the Shorts action column actually renders with. The overlay
 * layout forces white labels on a dark scrim even in the light theme, so the
 * page's `--yp-*` tokens are the wrong source there. Read a native action
 * when it has rendered; otherwise compare our own slot with the video.
 */
export function findShortsLook(placement, node) {
  const host = placement?.host;
  const bar = host?.closest?.(ACTION_BAR) ?? null;
  const reference = bar?.querySelector?.('button') ?? host?.querySelector?.('button') ?? null;
  if (reference && typeof getComputedStyle === 'function') {
    const style = getComputedStyle(reference);
    if (style?.color) {
      return { color: style.color, background: transparent(style.backgroundColor) ? null : style.backgroundColor };
    }
  }
  if (node && typeof node.getBoundingClientRect === 'function' && typeof document !== 'undefined') {
    const player = document.querySelector(SHORTS_PLAYER);
    const playerRect = player?.getBoundingClientRect?.();
    const own = node.getBoundingClientRect();
    if (playerRect && own?.width && own?.height &&
        own.left < playerRect.right && own.right > playerRect.left &&
        own.top < playerRect.bottom && own.bottom > playerRect.top) {
      return { ...OVERLAY_LOOK };
    }
  }
  return null;
}

export function applyShortsLook(node, look) {
  if (!look || !node?.style?.setProperty) return;
  if (look.color) node.style.setProperty('--yp-shorts-fg', look.color);
  if (look.background) node.style.setProperty('--yp-shorts-icon-bg', look.background);
}

export function findShortsButtonTemplate(host, likeItem) {
  return host.querySelector(ACTION_LABEL) ?? likeItem?.querySelector(BUTTON_LABEL) ?? null;
}

export function appendShortsButton(node, icon, text, template) {
  const sourceButton = template.firstElementChild;
  const sourceLabel = sourceButton.nextElementSibling;
  const viewModel = el('div', template.parentElement.className);
  const layout = el('label', template.className);
  layout.inert = true;

  const button = el('button', sourceButton.className);
  button.type = 'button';
  const iconFrame = el('div', sourceButton.firstElementChild.className);
  iconFrame.append(icon);
  button.append(iconFrame);

  for (const source of sourceButton.children) {
    if (!source.matches(DECORATIONS)) continue;
    const decoration = el(source.localName, source.className);
    decoration.setAttribute('aria-hidden', 'true');
    for (const layer of source.children) decoration.append(el('div', layer.className));
    button.append(decoration);
  }

  const label = el('div', sourceLabel.className);
  text.className = sourceLabel.firstElementChild.className;
  label.append(text);
  layout.append(button, label);
  viewModel.append(layout);
  node.append(viewModel);
}
