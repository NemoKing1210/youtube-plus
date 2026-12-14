import { SEL } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { debounce, el } from '../../utils/dom.js';
import { isPlayerFullscreen } from './fullscreen.js';
import { maxLikeCount } from './like-accent.js';
import { createMarkerPreview } from './marker-preview.js';
import { timeLabel } from '../../core/parse.js';
import { timedCardHeld, timedCardsVisible, timedOverlayEnabled } from './settings.js';
import { createTimedOverlay } from './timed-overlay.js';
import { isTimecodePreviewActive } from './timecode-preview.js';
import { findTimedComments, heatmapBuckets, heatmapSlots, seekTo, timedIndexFor } from './timestamps.js';

const PROGRESS = '.ytp-progress-bar-container';

export function createPlayerOverlays(page, onDuration) {
  let video;
  let player;
  let progress;
  let settings;
  let comments;
  let likeAccentMax = 0;
  let index = [];
  let duration = NaN;
  let overlay;
  let heatmap;
  let heatmapWidth = 0;
  let shown = [];
  // The signature of the card set the close button dismissed. Playback that
  // reaches a different set shows cards again; the same set stays hidden.
  let dismissed = null;
  let last = -Infinity;
  const preview = createMarkerPreview();

  function hideTimed() {
    overlay?.hide();
    shown = [];
  }

  function removeTimed() {
    overlay?.remove();
    overlay = null;
    shown = [];
  }

  function updateTimed(force = false) {
    // A held timestamp seeks and plays elsewhere for a moment. Its playback
    // must not swap or dismiss the cards; they refresh from the restored
    // position once the preview ends.
    if (isTimecodePreviewActive()) return;
    const fullscreen = settings?.timedHideFullscreen === true && isPlayerFullscreen({ player, video });
    if (!video || !Number.isFinite(duration) || !timedCardsVisible(settings, fullscreen)) {
      removeTimed();
      return;
    }
    // A card under the pointer or keyboard focus stays put while the viewer
    // reads it, even when playback pauses or moves past its timestamp.
    if (!force && shown.length && timedCardHeld(settings) && overlay?.isHeld()) return;
    if (video.paused || video.ended || video.seeking) {
      hideTimed();
      return;
    }
    const now = performance.now();
    if (!force && now - last < 250) return;
    last = now;
    const minLikes = Math.max(0, Math.trunc(Number(settings.timedMinLikes)) || 0);
    const matches = findTimedComments(index, video.currentTime, settings.timedDuration, 0)
      .filter(({ comment }) => minLikes === 0 || (comment.likeCount || 0) >= minLikes)
      .slice(0, settings.timedLimit);
    if (!matches.length) {
      hideTimed();
      return;
    }
    const signature = matches.map(({ comment, seconds }) => `${comment.id}@${seconds}`).join('|');
    if (dismissed) {
      if (dismissed === signature) {
        hideTimed();
        return;
      }
      // A different set of cards arrived: the dismissal was for the old set.
      dismissed = null;
    }
    const same = matches.length === shown.length && matches.every(({ comment, seconds }, i) =>
      comment === shown[i].comment && seconds === shown[i].seconds);
    if (same && !force) return;
    overlay ||= createTimedOverlay(player, () => {
      dismissed = shown.map(({ comment, seconds }) => `${comment.id}@${seconds}`).join('|');
      hideTimed();
    }, () => updateTimed(true), page);
    overlay.show(same ? null : matches, settings, likeAccentMax);
    shown = matches;
  }

  function hideHeatmap() {
    preview.hide();
    heatmap?.remove();
    heatmap = null;
  }

  function renderHeatmap() {
    const width = progress?.clientWidth || 0;
    heatmapWidth = width;
    if (!settings?.heatmap || !width || !index.length) return hideHeatmap();
    const slots = heatmapSlots(width, settings.heatmapLimit);
    const buckets = heatmapBuckets(index, duration, slots);
    if (!buckets.length) return hideHeatmap();
    const hadFocus = heatmap?.contains(document.activeElement) === true;
    const focused = hadFocus ? Number(document.activeElement.dataset.ypTime) : NaN;

    const focusIndex = Math.max(0, buckets.findLastIndex(({ start }) => start <= focused));
    // A rebuild replaces the markers the preview and keyboard focus were tied
    // to; a signature match below keeps the current set and hides nothing.
    const signature = buckets.map(({ start, entries }) => `${start}:${entries.length}`).join('|');
    const unchanged = Boolean(heatmap && heatmap.dataset.ypSignature === signature
      && heatmap.childElementCount === buckets.length);
    if (!unchanged) preview.hide();
    if (unchanged) {
      if (heatmap.parentElement !== progress) progress.append(heatmap);
      return;
    }
    heatmap ??= (() => {
      const node = el('div', 'yp-ck-heatmap');
      node.setAttribute('role', 'group');
      node.setAttribute('aria-label', t('commentKit.heatmap'));
      node.addEventListener('keydown', (event) => {
        const { target, key } = event;
        if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
        event.preventDefault();
        const sibling = key === 'ArrowLeft' ? target.previousElementSibling : target.nextElementSibling;
        if (sibling) {
          target.tabIndex = -1;
          sibling.tabIndex = 0;
          sibling.focus();
        }
      });
      return node;
    })();
    heatmap.dataset.ypSignature = signature;
    const maxCount = Math.max(...buckets.map(({ entries }) => entries.length));
    const markers = buckets.map(({ start, percent, entries }, markerIndex) => {
      const marker = el('button', 'yp-ck-marker');
      marker.type = 'button';
      marker.dataset.ypTime = String(start);
      marker.tabIndex = markerIndex === focusIndex ? 0 : -1;
      marker.setAttribute('aria-label', t('commentKit.marker', { count: entries.length, time: timeLabel(start) }));
      marker.style.left = `${percent}%`;
      marker.style.setProperty('--yp-marker-dot', `${8 + 3 * entries.length / maxCount}px`);
      const show = () => preview.show(player, marker, entries, settings.theme, {
        accent: settings.likeAccent === true,
        maxLikes: likeAccentMax,
      });
      marker.addEventListener('pointerenter', show);
      marker.addEventListener('pointerleave', preview.scheduleHide);
      marker.addEventListener('focus', show);
      marker.addEventListener('blur', preview.scheduleHide);
      marker.addEventListener('click', () => {
        if (!seekTo(page, start)) showToast(t('commentKit.seekFailed'), { type: 'error' });
      });
      return marker;
    });
    heatmap.replaceChildren(...markers);
    if (heatmap.parentElement !== progress) progress.append(heatmap);
    // Focus is only meaningful on a node still in the document: the markers
    // were just replaced, so restore it to the matching new one.
    if (Number.isFinite(focused)) markers[focusIndex]?.focus({ preventScroll: true });
  }

  const timeUpdate = () => updateTimed();

  function refresh(force = false) {
    const next = video?.duration ?? NaN;
    const changed = !Object.is(duration, next);
    if (!force && !changed) return;
    duration = next;
    index = Number.isFinite(duration) && (settings.heatmap || timedOverlayEnabled(settings))
      ? timedIndexFor(comments || [], duration, settings) : [];
    renderHeatmap();
    updateTimed(true);
    if (changed) onDuration(duration);
  }

  const durationChange = () => refresh();
  const fullscreenChange = () => updateTimed(true);
  const binding = [
    ['timeupdate', timeUpdate], ['pause', timeUpdate], ['play', fullscreenChange], ['ended', timeUpdate],
    ['seeking', timeUpdate], ['seeked', fullscreenChange],
    ['loadedmetadata', durationChange], ['durationchange', durationChange], ['emptied', durationChange],
    ['webkitbeginfullscreen', fullscreenChange], ['webkitendfullscreen', fullscreenChange],
  ];
  const onResize = debounce(() => {
    // Window fullscreen (F11) has no fullscreenchange event; a resize is the
    // signal that the fullscreen opt-out may need to hide or restore the cards.
    updateTimed(true);
    if (progress?.clientWidth !== heatmapWidth) renderHeatmap();
    else preview.position();
  }, 150);
  const sizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(onResize) : null;
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('fullscreenchange', fullscreenChange);
  document.addEventListener('webkitfullscreenchange', fullscreenChange);

  return {
    update(nextComments, nextSettings) {
      const nextPlayer = page.querySelector(SEL.player);
      const nextVideo = nextPlayer?.querySelector('video');
      const nextProgress = nextPlayer?.querySelector(PROGRESS);
      const inputsChanged = comments !== nextComments || settings !== nextSettings;
      const bindingsChanged = player !== nextPlayer || video !== nextVideo || progress !== nextProgress;
      comments = nextComments;
      settings = nextSettings;
      likeAccentMax = maxLikeCount(nextComments);
      if (bindingsChanged) {
        if (player !== nextPlayer || video !== nextVideo) removeTimed();
        for (const [event, listener] of binding) video?.removeEventListener(event, listener);
        if (progress !== nextProgress) {
          sizeObserver?.disconnect();
          if (nextProgress) sizeObserver?.observe(nextProgress);
        }
        video = nextVideo;
        player = nextPlayer;
        progress = nextProgress;
        for (const [event, listener] of binding) video?.addEventListener(event, listener, { passive: true });
      }
      refresh(inputsChanged || bindingsChanged);
    },
    destroy() {
      for (const [event, listener] of binding) video?.removeEventListener(event, listener);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('fullscreenchange', fullscreenChange);
      document.removeEventListener('webkitfullscreenchange', fullscreenChange);
      onResize.cancel();
      sizeObserver?.disconnect();
      removeTimed();
      hideHeatmap();
    },
  };
}
