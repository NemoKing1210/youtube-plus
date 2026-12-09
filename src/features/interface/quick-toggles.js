import { getFeatureSettings, updateFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { iconNode } from '../../ui/icons.js';
import { QUICK_RULES, blockHidden, isWatchPath, nextWatch, shouldMountQuickToggles } from './quick.js';

/**
 * Watch-page quick toggles: one button for comments and one for the
 * suggestions column. They are a second view of the existing `watch.comments`
 * and `watch.related` Interface rules, never a second state, so clicking a
 * button moves the matching Interface switch too.
 *
 * Off by default. With Interface off, the buttons are removed: a control that
 * cannot work is worse than no control.
 */

const CONTAINER_ATTR = 'data-yp-watch-toggles';
const CONTAINER_CLASS = 'yp-watch-toggles';
const BUTTON_CLASS = 'yp-watch-toggle';
const ACTIONS_ANCHOR = [
  'ytd-watch-metadata #actions',
  'ytd-watch-metadata #top-level-buttons-computed',
  '#top-level-buttons-computed',
].join(', ');
const BELOW_ANCHOR = 'ytd-watch-metadata #above-the-fold, ytd-watch-metadata';

const ICONS = { comments: 'chat', related: 'grid' };
const LABELS = {
  comments: ['interface.quick.hideComments', 'interface.quick.showComments'],
  related: ['interface.quick.hideRelated', 'interface.quick.showRelated'],
};

let cfg = null;

const current = () => cfg ?? getFeatureSettings('interface');

function anchorFor(position) {
  return document.querySelector(position === 'below' ? BELOW_ANCHOR : ACTIONS_ANCHOR);
}

function remove() {
  for (const node of document.querySelectorAll(`[${CONTAINER_ATTR}]`)) node.remove();
}

function containerNode() {
  return document.querySelector(`[${CONTAINER_ATTR}]`);
}

function build() {
  const container = el('div', CONTAINER_CLASS);
  container.setAttribute(CONTAINER_ATTR, '');
  container.setAttribute('role', 'group');
  container.setAttribute('aria-label', t('interface.quick.label'));

  for (const key of QUICK_RULES) {
    const button = el('button', BUTTON_CLASS);
    button.type = 'button';
    button.dataset.rule = key;
    const glyph = iconNode(ICONS[key], 18);
    if (glyph) button.append(glyph);
    button.append(el('span', 'yp-watch-toggle__text'));
    button.addEventListener('click', () => {
      updateFeatureSettings('interface', { watch: nextWatch(current(), key) });
    });
    container.append(button);
  }
  return container;
}

function sync(container) {
  const settings = current();
  for (const key of QUICK_RULES) {
    const button = container.querySelector(`[data-rule="${key}"]`);
    if (!button) continue;
    const hidden = blockHidden(settings, key);
    const label = t(hidden ? LABELS[key][1] : LABELS[key][0]);
    button.setAttribute('aria-pressed', String(hidden));
    button.setAttribute('aria-label', label);
    button.title = label;
    button.classList.toggle('is-on', hidden);
    const text = button.querySelector('.yp-watch-toggle__text');
    if (text) text.textContent = label;
  }
}

function mount() {
  const settings = current();
  const position = settings?.quick?.position === 'below' ? 'below' : 'actions';
  const anchor = isWatchPath(location.pathname) ? anchorFor(position) : null;
  if (!shouldMountQuickToggles({
    pathname: location.pathname,
    enabled: settings?.enabled === true,
    quickEnabled: settings?.quick?.enabled === true,
    anchor,
  })) {
    remove();
    return;
  }

  let container = containerNode();
  const wrongPlace = container && container.classList.contains('is-below') !== (position === 'below');
  if (wrongPlace) {
    remove();
    container = null;
  }
  if (!container) {
    container = build();
    if (position === 'below') {
      container.classList.add('is-below');
      anchor.after(container);
    } else {
      anchor.append(container);
    }
  } else if (container.parentElement !== anchor) {
    // YouTube re-rendered the actions row: keep the same nodes, new parent.
    if (position === 'below') anchor.after(container);
    else anchor.append(container);
  }
  sync(container);
}

export function applyQuickToggles(next) {
  cfg = next;
  mount();
}

export function quickTogglesScan(root) {
  if (!cfg) cfg = getFeatureSettings('interface');
  if (!root?.querySelector?.('ytd-watch-metadata') && !containerNode()) return;
  mount();
}

export function quickTogglesNavigate() {
  remove();
  mount();
}

/** Test hook: forget the cached settings and the mounted pair. */
export function resetQuickToggles() {
  cfg = null;
  remove();
}
