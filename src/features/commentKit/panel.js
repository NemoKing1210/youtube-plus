import { THEME_ATTR } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { createHeightControl } from './panel-height.js';
import { maxLikeCount } from './like-accent.js';
import { COMMENT_TABS } from './settings.js';
import { button, iconButton } from './ui.js';

const PANEL_ID = 'yp-comment-kit';

export function createToggle(onToggle) {
  const node = button('commentKit.title', onToggle, 'yp-ck-toggle');
  node.prepend(iconNode('chat', 16));
  node.setAttribute('aria-controls', PANEL_ID);
  return node;
}

export function createPanel({ close, makeView, refresh, loadMore, openSettings, setHeight, setPinned }) {
  const node = el('section', 'yp-comment-kit');
  node.id = PANEL_ID;
  node.setAttribute('aria-labelledby', 'yp-ck-title');
  const header = el('header', 'yp-ck-header');
  const identity = el('div', 'yp-ck-identity');
  const title = el('h2', '', t('commentKit.title'));
  title.id = 'yp-ck-title';
  const loaded = el('span', 'yp-ck-loaded');
  loaded.setAttribute('role', 'status');
  identity.append(title, loaded);
  const actions = el('div', 'yp-ck-header-actions');
  const refreshButton = iconButton('commentKit.refresh', 'refresh', refresh);
  refreshButton.classList.add('yp-ck-refresh');
  const settingsButton = iconButton('menu.settings', 'settings', openSettings);
  const closeButton = iconButton('commentKit.close', 'close', close);
  actions.append(refreshButton, settingsButton, closeButton);
  header.append(identity, actions);
  const tabs = el('div', 'yp-ck-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', t('commentKit.tabsLabel'));
  const content = el('div', 'yp-ck-content');
  content.id = 'yp-ck-content';
  const footer = el('footer', 'yp-ck-footer');
  const loadButton = button('commentKit.loadMore', loadMore);
  const progress = el('div', 'yp-ck-progress');
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-label', t('commentKit.loading'));
  progress.setAttribute('aria-valuemin', '0');
  const progressFill = el('span', 'yp-ck-progress-fill');
  progressFill.setAttribute('aria-hidden', 'true');
  progress.append(progressFill);
  const loadStatus = el('span', 'yp-ck-load-status');
  loadStatus.setAttribute('role', 'status');
  const count = el('span', 'yp-ck-count');
  count.setAttribute('aria-live', 'polite');
  count.setAttribute('aria-atomic', 'true');
  footer.append(progress, loadStatus, count, loadButton);
  const height = createHeightControl(node, setHeight);
  const pin = iconButton('commentKit.pin', 'pin', () => setPinned(!(data?.settings.pinned === true)));
  pin.classList.add('yp-ck-pin');
  pin.setAttribute('aria-pressed', 'false');
  const bottom = el('div', 'yp-ck-bottom');
  bottom.append(height.handle, pin);
  node.append(header, tabs, content, footer, bottom);

  const tabButtons = new Map();
  const views = new Map();
  let source = 'comments';
  let options = [];
  let data;
  let showFiltered = false;

  /** Reveal filtered rows without leaving the panel (owned here so it survives tab switches). */
  function setShowFiltered(value) {
    const next = Boolean(value);
    if (next === showFiltered) return;
    showFiltered = next;
    data = { ...data, showFiltered };
    views.get(source)?.update(data);
  }

  function closePopover(event) {
    if (typeof HTMLElement.prototype.showPopover !== 'function') return;
    const open = node.querySelector('.yp-ck-popover:popover-open');
    if (open && !(event?.target instanceof Node && open.contains(event.target))) open.hidePopover();
  }

  content.addEventListener('scroll', closePopover, { passive: true, capture: true });
  window.addEventListener('scroll', closePopover, { passive: true });
  window.addEventListener('resize', closePopover, { passive: true });
  // A floating panel sits over the page at the top of the stacking order; a
  // keyboard user should not have to Tab through its header to dismiss it.
  node.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (node.querySelector('.yp-ck-popover:popover-open')) return;
    event.preventDefault();
    close();
  });

  function updateFooter() {
    const relevant = source === 'comments' || source === 'timed';
    loadButton.hidden = !relevant && !data.loading && !data.loadStalled;
    footer.hidden = source === 'timed' && !data.canLoadComments && !data.loading && !data.loadStalled;
  }

  function announce(total) {
    const text = total === null ? '' : t('commentKit.count', { count: total });
    if (count.textContent !== text) count.textContent = text;
  }

  function select(id, focus = false) {
    const previous = views.get(source);
    if (previous && id === source) {
      if (focus) tabButtons.get(id)?.focus();
      return;
    }
    closePopover();
    previous?.setActive?.(false);
    source = id;
    for (const [key, tab] of tabButtons) {
      tab.setAttribute('aria-selected', String(key === source));
      tab.tabIndex = key === source ? 0 : -1;
    }
    if (!views.has(source)) {
      const view = makeView(source, (total) => { if (source === id) announce(total); });
      view.node.id = `yp-ck-view-${source}`;
      view.node.setAttribute('role', 'tabpanel');
      view.node.setAttribute('aria-labelledby', `yp-ck-tab-${source}`);
      content.append(view.node);
      views.set(source, view);
      tabButtons.get(source)?.setAttribute('aria-controls', view.node.id);
    }
    for (const [key, view] of views) view.node.hidden = key !== source;
    content.classList.toggle('yp-ck-content-timeline', source === 'timed');
    updateFooter();
    content.scrollTop = 0;
    announce(null);
    const view = views.get(source);
    view.update(data);
    view.setActive?.(true);
    const selected = tabButtons.get(id);
    const viewport = tabs.getBoundingClientRect();
    const chip = selected.getBoundingClientRect();
    if (chip.left < viewport.left) tabs.scrollLeft += chip.left - viewport.left - 8;
    else if (chip.right > viewport.right) tabs.scrollLeft += chip.right - viewport.right + 8;
    if (focus) selected.focus();
  }

  for (const { id, labelKey } of COMMENT_TABS) {
    const tab = button(labelKey, () => select(id));
    tab.id = `yp-ck-tab-${id}`;
    tab.setAttribute('role', 'tab');
    // The tab panel is created with the first view, so `aria-controls` is set
    // in `select()` where the id exists; pointing at a missing id until then
    // would leave the tabs describing nothing.
    tabButtons.set(id, tab);
    tabs.append(tab);
  }

  tabs.addEventListener('keydown', (event) => {
    const current = options.indexOf(source);
    const positions = {
      ArrowLeft: (current + options.length - 1) % options.length,
      ArrowRight: (current + 1) % options.length,
      Home: 0,
      End: options.length - 1,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    select(options[positions[event.key]], true);
  });

  return {
    node,
    focus() { tabButtons.get(source)?.focus(); },
    setHeight: height.update,
    update(next) {
      data = { ...next, showFiltered, setShowFiltered, likeAccentMax: maxLikeCount(next.comments) };
      const pinned = next.settings.pinned === true;
      node.classList.toggle('yp-ck-pinned', pinned);
      if (pin.getAttribute('aria-pressed') !== String(pinned)) pin.setAttribute('aria-pressed', String(pinned));
      const pinLabel = t(pinned ? 'commentKit.unpin' : 'commentKit.pin');
      if (pin.title !== pinLabel) {
        pin.title = pinLabel;
        pin.setAttribute('aria-label', pinLabel);
      }
      node.classList.toggle('yp-ck-loading', next.loading);
      if (next.settings.theme === 'auto') node.removeAttribute(THEME_ATTR);
      else if (node.getAttribute(THEME_ATTR) !== next.settings.theme) node.setAttribute(THEME_ATTR, next.settings.theme);
      options = COMMENT_TABS.filter(({ id }) => id === 'comments'
        || next.watch && (id !== 'transcript' || next.settings.transcripts))
        .map(({ id }) => id);
      const label = t('commentKit.loadedCount', { count: next.comments.length });
      if (loaded.textContent !== label) loaded.textContent = label;
      refreshButton.disabled = next.loading || !next.commentsAvailable;
      loadButton.disabled = !next.loading && !next.canLoadComments;
      const action = t(next.loading ? 'commentKit.stopLoading' : 'commentKit.loadMore');
      if (loadButton.textContent !== action) loadButton.textContent = action;
      progress.hidden = !next.loading;
      if (next.loading) {
        const ratio = next.loadingTarget > 0 ? next.loadingCount / next.loadingTarget : 0;
        progress.setAttribute('aria-valuemax', String(next.loadingTarget));
        progress.setAttribute('aria-valuenow', String(next.loadingCount));
        progressFill.style.setProperty('--yp-ck-progress-value', Math.min(1, Math.max(ratio, 0.03)).toFixed(3));
      }
      const status = next.loading
        ? t('commentKit.loadingProgress', { count: next.loadingCount, total: next.loadingTarget })
        : next.loadStalled ? t('commentKit.loadStalled') : '';
      if (loadStatus.textContent !== status) loadStatus.textContent = status;
      for (const [id, tab] of tabButtons) tab.hidden = !options.includes(id);
      if (!views.size) select(options.includes(next.settings.defaultTab) ? next.settings.defaultTab : 'comments');
      else if (!options.includes(source)) select('comments');
      else views.get(source).update(data);
      updateFooter();
    },
    destroy() {
      showFiltered = false;
      window.removeEventListener('scroll', closePopover);
      window.removeEventListener('resize', closePopover);
      closePopover();
      for (const view of views.values()) view.destroy?.();
      node.remove();
    },
  };
}
