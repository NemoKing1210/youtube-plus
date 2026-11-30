import { emit, on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { getFeatureSettings } from '../../core/settings.js';
import { watchedStore } from '../../core/watched.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { applyCards, relocalizeCards } from './engine.js';
import {
  disableAnimatedThumbnails,
  restoreAnimatedThumbnails,
  shouldSwapAnimated,
  syncPreviewMode,
  unwatchAnimatedThumbnails,
  watchAnimatedThumbnails,
} from './preview.js';
import { cardsFields } from './settings.js';
import { useWatchedStore } from './watched-controls.js';
import { scanWatched } from './watched-scan.js';

/**
 * Video card appearance: avatar, full titles, metadata, hover preview and the
 * watched mark (including collapsing or hiding watched cards). It owns its
 * settings section and emits CSS only; the Interface tab renders its controls
 * through `interface/settings.js`.
 *
 * The opt-in watched history is the exception: it lives in storage, so a
 * bounded scan reconciles `data-yp-watched` and asks the interface finders to
 * re-run when a mark appears or disappears.
 */

/** Scan and tell the interface pass when a mark changed. */
function refreshWatched(root = document) {
  if (scanWatched(root).changed) emit('watched:marks');
}

registerFeature({
  id: 'cards',
  order: 26,
  fields: cardsFields(),

  init() {
    // The settings row shows the stored count and clears the history.
    useWatchedStore(watchedStore);
    // The collapsed strip's label is drawn from the generated sheet, so a new
    // UI language must rewrite it.
    on('settings:general', (next, prev) => {
      if (next?.language !== prev?.language) relocalizeCards();
    });
    // Marked, cleared or expired history: reconcile the cards on screen.
    on('watched:changed', () => refreshWatched());
    on('watched:cleared', () => {
      showToast(t('cards.watched.cleared'), { type: 'success' });
    });
  },

  apply(next, prev) {
    applyCards(next);
    // The mute listeners exist only in the `mute` preview mode; a new page or
    // a saved change toggles them here. Static thumbnails replace themselves
    // again as YouTube re-renders, through `scan` and the `src` observer.
    syncPreviewMode(next.enabled === false ? 'off' : next.hoverPreview);
    const swapping = shouldSwapAnimated(next);
    if (!swapping) {
      // The feature or the option is off: undo a previous swap and stop the
      // observer, or a disabled feature keeps rewriting thumbnails.
      unwatchAnimatedThumbnails();
      restoreAnimatedThumbnails(document);
    } else {
      disableAnimatedThumbnails(document);
      watchAnimatedThumbnails();
    }
    const rescan =
      !prev ||
      prev.enabled !== next.enabled ||
      prev.trackWatched !== next.trackWatched ||
      prev.lastWatched !== next.lastWatched;
    if (rescan) refreshWatched();
  },

  scan(root) {
    if (shouldSwapAnimated(getFeatureSettings('cards'))) {
      disableAnimatedThumbnails(root);
    }
    refreshWatched(root);
  },
});
