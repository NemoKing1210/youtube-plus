import { SEL } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { debounce, el } from '../../utils/dom.js';
import { createMarkerPreview } from './marker-preview.js';
import { timeLabel } from './parse.js';
import { timedOverlayEnabled } from './settings.js';
import { createTimedOverlay } from './timed-overlay.js';
import { buildTimedIndex, findTimedComments, heatmapBuckets, seekTo } from './timestamps.js';

const PROGRESS = '.ytp-progress-bar-container';
const MARKER_SIZE = 24;

export function createPlayerOverlays(page, onDuration) {
  let video;
  let player;
  let progress;
  let settings;
  let comments;
  let index = [];
  let duration = NaN;
  let overlay;
  let heatmap;
  let heatmapWidth = 0;
  let shown = [];
  let dismissed = false;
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

  function isFullscreen() {
    const fullscreen = document.fullscreenElement || document.webkitFullscreenElement;
    const fullscreenPlayer = video.webkitDisplayingFullscreen
      || fullscreen && (fullscreen.contains(player) || player.contains(fullscreen));
    return !!fullscreenPlayer;
  }

  function updateTimed(force = false) {
    if (!video || !Number.isFinite(duration) || !timedOverlayEnabled(settings, isFullscreen())) {
      removeTimed();
      return;
    }
    if (dismissed || video.paused || video.ended || video.seeking) {
      hideTimed();
      return;
    }
    const now = performance.now();
    if (!force && now - last < 250) return;
    last = now;
    const matches = findTimedComments(index, video.currentTime, settings.timedDuration, 0)
      .slice(0, settings.timedLimit);
    if (!matches.length) {
      hideTimed();
      return;
    }
    const same = matches.length === shown.length && matches.every(({ comment, seconds }, i) =>
      comment === shown[i].comment && seconds === shown[i].seconds);
    if (same && !force) return;
    overlay ||= createTimedOverlay(player, () => {
      dismissed = true;
      hideTimed();
    });
    overlay.show(same ? null : matches, settings);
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
    const slots = Math.max(1, Math.min(100, Math.floor(width / MARKER_SIZE)));
    const buckets = heatmapBuckets(index, duration, slots);
    if (!buckets.length) return hideHeatmap();
    const focused = heatmap?.contains(document.activeElement) ? Number(document.activeElement.dataset.ypTime) : NaN;
    const focusIndex = Math.max(0, buckets.findLastIndex(({ start }) => start <= focused));
    preview.hide();
    if (!heatmap) {
      heatmap = el('div', 'yp-ck-heatmap');
      heatmap.setAttribute('role', 'group');
      heatmap.setAttribute('aria-label', t('commentKit.heatmap'));
      heatmap.addEventListener('keydown', (event) => {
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
    }
    const maxCount = Math.max(...buckets.map(({ entries }) => entries.length));
    const markers = buckets.map(({ start, percent, entries }, markerIndex) => {
      const marker = el('button', 'yp-ck-marker');
      marker.type = 'button';
      marker.dataset.ypTime = String(start);
      marker.tabIndex = markerIndex === focusIndex ? 0 : -1;
      marker.setAttribute('aria-label', t('commentKit.marker', { count: entries.length, time: timeLabel(start) }));
      marker.style.left = `${percent}%`;
      marker.style.setProperty('--yp-marker-dot', `${8 + 3 * entries.length / maxCount}px`);
      const show = () => preview.show(player, marker, entries, settings.theme);
      marker.addEventListener('pointerenter', show);
      marker.addEventListener('pointerleave', preview.scheduleHide);
      marker.addEventListener('focus', show);
      marker.addEventListener('blur', preview.scheduleHide);
      marker.addEventListener('click', () => seekTo(page, start));
      return marker;
    });
    heatmap.replaceChildren(...markers);
    if (heatmap.parentElement !== progress) progress.append(heatmap);
    if (Number.isFinite(focused)) markers[focusIndex].focus({ preventScroll: true });
  }

  const timeUpdate = () => updateTimed();

  function refresh(force = false) {
    const next = video?.duration ?? NaN;
    const changed = !Object.is(duration, next);
    if (!force && !changed) return;
    duration = next;
    index = Number.isFinite(duration) && (settings.heatmap
      || timedOverlayEnabled(settings, false) || timedOverlayEnabled(settings, true))
      ? buildTimedIndex(comments || [], duration) : [];
    renderHeatmap();
    updateTimed(true);
    if (changed) onDuration(duration);
  }

  const durationChange = () => refresh();
  const fullscreenChange = () => updateTimed(true);
  const binding = [
    ['timeupdate', timeUpdate], ['pause', hideTimed], ['play', fullscreenChange], ['ended', hideTimed],
    ['seeking', hideTimed], ['seeked', fullscreenChange],
    ['loadedmetadata', durationChange], ['durationchange', durationChange], ['emptied', durationChange],
    ['webkitbeginfullscreen', fullscreenChange], ['webkitendfullscreen', fullscreenChange],
  ];
  const onResize = debounce(() => {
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
