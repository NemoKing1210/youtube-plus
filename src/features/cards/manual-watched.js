import { emit } from '../../core/bus.js';
import { SEL } from '../../core/constants.js';
import { getFeatureSettings } from '../../core/settings.js';
import { videoIdFromHref } from '../../core/video.js';
import { watchedStore } from '../../core/watched.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';

/**
 * Manual watched toggle.
 *
 * A small check button on a card or a playlist row writes the same device-local
 * history the player writes, so the watched styles and the playlist filters
 * react immediately. The button is our own node (never a rebuilt native
 * control) and is skipped on ads, Shorts and live/upcoming cards.
 */

export const TOGGLE_CLASS = 'yp-watched-toggle';
export const HOST_CLASS = 'yp-watched-host';

const CARDS = `${SEL.feedCard}, ytd-playlist-video-renderer, ytd-playlist-panel-video-renderer`;
const LINK = 'a[href*="/watch"], a[href*="youtu.be/"]';
const MAX_CARDS = 240;

/** Whether a card may carry a toggle: a real video, not an ad, live or Short. */
export function shouldOfferToggle({ href = '', ad = false, live = false } = {}) {
  if (ad || live) return false;
  if (/\/shorts\//u.test(href)) return false;
  return videoIdFromHref(href) != null;
}

/** Write the local history and tell every surface to reconcile. */
export function setManualWatched(store, videoId, watched) {
  if (!videoId) return false;
  const ok = watched ? store.mark(videoId) : store.unmark(videoId);
  if (ok) emit('watched:changed');
  return ok;
}

/** Point a button at one video and paint its on/off state. */
export function paintToggle(button, watched, videoId) {
  button.dataset.videoId = videoId;
  button.classList.toggle('is-on', watched);
  button.setAttribute('aria-pressed', watched ? 'true' : 'false');
  const label = t(watched ? 'cards.manual.unmark' : 'cards.manual.mark');
  button.setAttribute('aria-label', label);
  button.title = label;
}

function isLiveCard(card) {
  if (card.querySelector?.('[overlay-style="LIVE"], [overlay-style="UPCOMING"]')) return true;
  const badge = card.querySelector?.('badge-shape, ytd-badge-supported-renderer');
  if (!badge) return false;
  const label = `${badge.getAttribute?.('aria-label') || ''} ${badge.textContent || ''}`;
  return /\bLIVE\b/iu.test(label);
}

function createToggle() {
  const button = el('button', TOGGLE_CLASS);
  button.type = 'button';
  button.append(iconNode('check', 18));
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const videoId = button.dataset.videoId || '';
    const next = button.getAttribute('aria-pressed') !== 'true';
    if (!setManualWatched(watchedStore, videoId, next)) {
      import('../../ui/toast.js')
        .then(({ showToast }) => showToast(t('cards.manual.failed'), { type: 'error' }))
        .catch(() => {});
      return;
    }
    paintToggle(button, next, videoId);
  });
  return button;
}

function removeToggle(card) {
  const button = card.querySelector?.(`.${TOGGLE_CLASS}`);
  card.classList.remove(HOST_CLASS);
  if (!button) return false;
  button.remove();
  return true;
}

/** Remove every toggle and host mark below `root`. */
export function clearManualToggles(root = document) {
  let removed = 0;
  for (const button of root.querySelectorAll?.(`.${TOGGLE_CLASS}`) || []) {
    button.parentElement?.classList.remove(HOST_CLASS);
    button.remove();
    removed += 1;
  }
  for (const card of root.querySelectorAll?.(`.${HOST_CLASS}`) || []) {
    card.classList.remove(HOST_CLASS);
  }
  return removed;
}

/**
 * Reconcile the toggles below `root` with the setting and the store. Returns
 * how many cards carry a toggle and whether anything changed.
 */
export function syncManualToggles(root = document, cfg = getFeatureSettings('cards')) {
  const on = cfg?.enabled === true && cfg?.manualWatched === true;
  if (!on) {
    return { shown: 0, changed: clearManualToggles(root) > 0 };
  }

  let shown = 0;
  let changed = false;
  const cards = [...(root.querySelectorAll?.(CARDS) || [])].slice(0, MAX_CARDS);
  for (const card of cards) {
    const href = card.querySelector?.(LINK)?.getAttribute?.('href') || '';
    const offer = shouldOfferToggle({
      href,
      ad: card.matches?.(SEL.feedAd) === true,
      live: isLiveCard(card),
    });
    if (!offer) {
      if (removeToggle(card)) changed = true;
      continue;
    }

    const videoId = videoIdFromHref(href);
    let button = card.querySelector?.(`.${TOGGLE_CLASS}`);
    if (!button) {
      button = createToggle();
      card.classList.add(HOST_CLASS);
      card.append(button);
      changed = true;
    }
    const watched = watchedStore.has(videoId);
    if (
      button.dataset.videoId !== videoId ||
      button.getAttribute('aria-pressed') !== String(watched)
    ) {
      paintToggle(button, watched, videoId);
      changed = true;
    }
    shown += 1;
  }
  return { shown, changed };
}
