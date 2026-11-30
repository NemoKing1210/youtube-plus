import { emit, on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { watchedStore } from '../../core/watched.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { applyCards, relocalizeCards } from './engine.js';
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
    const rescan =
      !prev ||
      prev.enabled !== next.enabled ||
      prev.trackWatched !== next.trackWatched ||
      prev.lastWatched !== next.lastWatched;
    if (rescan) refreshWatched();
  },

  scan(root) {
    refreshWatched(root);
  },
});
