import { el } from '../../utils/dom.js';

const BUTTON_LABEL = 'label:has(> button:first-child > div:first-child):has(> button + div > span:first-child)';
const ACTION_LABEL = `:scope > button-view-model > ${BUTTON_LABEL}`;
const DECORATIONS = 'yt-touch-feedback-shape, yt-light-shape';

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
