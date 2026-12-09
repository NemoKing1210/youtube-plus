import { getFeatureSettings, updateFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { iconNode } from '../../ui/icons.js';
import { groupItems, normalizeGroups, sameChannel, toggleChannel } from './groups.js';
import { readCardChannel } from './identity.js';

/**
 * "Add to group" on a video card.
 *
 * A small button in the card's top-left corner opens a popover with one
 * checkbox per group, so one channel can belong to several groups. It is
 * page-gated to the subscriptions feed and appears only when at least one
 * group exists. Assignments are written through the settings store, so the
 * filter and the Organize tab see them immediately.
 */

const PATH = '/feed/subscriptions';
const HOST_CLASS = 'yp-group-host';
const BUTTON_CLASS = 'yp-group-toggle';
const POP_CLASS = 'yp-group-pop';
const CARD_SELECTOR = 'ytd-rich-item-renderer';
const SKIP = 'ytd-ad-slot-renderer, ytd-continuation-item-renderer, [data-yp-ui]';
const MAX_CARDS = 240;

let popover = null;
let popoverButton = null;
let globalBound = false;

function groupsNow() {
  return groupItems(getFeatureSettings('organize')?.groups);
}

function assignedGroups(channel) {
  return groupsNow().filter((group) =>
    (group.channels ?? []).some((entry) => sameChannel(entry, channel)));
}

function labelFor(channel) {
  const assigned = assignedGroups(channel);
  return assigned.length
    ? t('organize.assigned', { names: assigned.map((group) => group.name).join(', ') })
    : t('organize.addToGroup');
}

function paintButton(button, channel) {
  const label = labelFor(channel);
  button.title = label;
  button.setAttribute('aria-label', label);
  button.classList.toggle('is-on', assignedGroups(channel).length > 0);
}

function closePopover() {
  popover?.remove();
  popover = null;
  popoverButton = null;
}

function position() {
  if (!popover || !popoverButton) return;
  const rect = popoverButton.getBoundingClientRect();
  const maxTop = window.innerHeight - popover.offsetHeight - 8;
  const maxLeft = window.innerWidth - popover.offsetWidth - 8;
  popover.style.top = `${Math.max(8, Math.min(maxTop, rect.bottom + 6))}px`;
  popover.style.left = `${Math.max(8, Math.min(maxLeft, rect.left - 40))}px`;
}

function bindGlobal() {
  if (globalBound) return;
  globalBound = true;
  document.addEventListener('pointerdown', (event) => {
    if (!popover) return;
    if (popover.contains(event.target) || popoverButton?.contains(event.target)) return;
    closePopover();
  }, true);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && popover) closePopover();
  }, true);
  window.addEventListener('resize', position);
}

function buildPopover(channel, button) {
  closePopover();
  const groups = groupsNow();
  const pop = el('div', POP_CLASS);
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', t('organize.addToGroup'));
  pop.append(el('p', 'yp-group-pop__title', t('organize.addToGroup')));

  if (!groups.length) {
    pop.append(el('p', 'yp-group-pop__hint', t('organize.noGroups')));
  } else {
    for (const group of groups) {
      const row = el('label', 'yp-group-pop__row');
      const input = el('input');
      input.type = 'checkbox';
      input.checked = (group.channels ?? []).some((entry) => sameChannel(entry, channel));
      input.addEventListener('change', () => {
        const current = groupsNow();
        const next = current.map((entry) =>
          entry.id === group.id ? toggleChannel(entry, channel, input.checked) : entry);
        updateFeatureSettings('organize', { groups: normalizeGroups({ items: next }) });
        paintButton(button, channel);
      });
      const chip = el('span', 'yp-group-pop__chip');
      chip.style.background = group.color;
      row.append(input, chip, el('span', 'yp-group-pop__name', group.name));
      pop.append(row);
    }
  }

  document.body.append(pop);
  popover = pop;
  popoverButton = button;
  position();
  bindGlobal();
}

function createButton(card) {
  const button = el('button', BUTTON_CLASS);
  button.type = 'button';
  button.append(iconNode('grid', 16));
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (popoverButton === button && popover) {
      closePopover();
      return;
    }
    buildPopover(button._ypChannel, button);
  });
  card.append(button);
  return button;
}

function dropButton(button) {
  if (popoverButton === button) closePopover();
  button.remove();
}

function clearCard(card) {
  const button = card.querySelector(`:scope > .${BUTTON_CLASS}`);
  if (button) dropButton(button);
  card.classList.remove(HOST_CLASS);
}

export function clearGroupButtons(root = document) {
  closePopover();
  for (const button of root.querySelectorAll(`.${BUTTON_CLASS}`)) button.remove();
  for (const card of root.querySelectorAll(`.${HOST_CLASS}`)) card.classList.remove(HOST_CLASS);
}

/** Add or refresh the group button on every visible video card. */
export function syncGroupButtons(root, cfg) {
  if (location.pathname !== PATH) {
    clearGroupButtons(root);
    return;
  }
  const groups = groupItems(cfg?.groups);
  if (!groups.length) {
    clearGroupButtons(root);
    return;
  }

  const cards = root?.querySelectorAll?.(CARD_SELECTOR) ?? [];
  let count = 0;
  for (const card of cards) {
    if (count >= MAX_CARDS) break;
    if (card.matches?.(SKIP)) continue;
    const channel = readCardChannel(card);
    if (!channel) {
      clearCard(card);
      continue;
    }
    count += 1;
    card.classList.add(HOST_CLASS);
    let button = card.querySelector(`:scope > .${BUTTON_CLASS}`);
    if (!button) button = createButton(card);
    button._ypChannel = channel;
    paintButton(button, channel);
  }

  if (popoverButton && !popoverButton.isConnected) closePopover();
}

/** Test hook: remove every button and the open popover. */
export function resetGroupButtons() {
  clearGroupButtons(document);
}
