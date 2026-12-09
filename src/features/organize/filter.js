import { channelKey, groupChannelKeys } from './groups.js';

/**
 * Group filtering marks cards instead of removing them: one generated sheet
 * hides the marked ones, so YouTube's continuation and index keep working.
 */

export const GROUP_STYLE_ID = 'yp-organize-style';
export const GROUP_ATTR = 'data-yp-group';

/** A group with no channels filters nothing. */
export function groupFilterActive(group) {
  return Boolean(group) && Array.isArray(group.channels) && group.channels.length > 0;
}

/** `in`/`out` for an active group, null when the filter is inert. */
export function cardGroupState(channel, group) {
  if (!groupFilterActive(group) || !channel) return null;
  return groupChannelKeys(group).has(channelKey(channel)) ? 'in' : 'out';
}

export function buildGroupCss() {
  return `[${GROUP_ATTR}="out"]{display:none!important}`;
}

/** Mark every card `in`/`out`. Returns the counts and whether anything changed. */
export function syncGroupMarks(root, group, readChannel) {
  const cards = root?.querySelectorAll?.('ytd-rich-item-renderer, ytd-video-renderer') ?? [];
  let total = 0;
  let visible = 0;
  let changed = false;
  for (const card of cards) {
    if (card.closest?.('[data-yp-ui]')) continue;
    const state = cardGroupState(readChannel(card), group);
    if (!state) {
      if (card.hasAttribute(GROUP_ATTR)) {
        card.removeAttribute(GROUP_ATTR);
        changed = true;
      }
      continue;
    }
    total += 1;
    if (state === 'in') visible += 1;
    if (card.getAttribute(GROUP_ATTR) !== state) {
      card.setAttribute(GROUP_ATTR, state);
      changed = true;
    }
  }
  return { total, visible, changed };
}

/** Remove every group mark; returns whether any existed. */
export function clearGroupMarks(root) {
  let changed = false;
  for (const card of root?.querySelectorAll?.(`[${GROUP_ATTR}]`) ?? []) {
    card.removeAttribute(GROUP_ATTR);
    changed = true;
  }
  return changed;
}
