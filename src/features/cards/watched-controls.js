import { emit } from '../../core/bus.js';
import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';

/**
 * The stored-history row: how many videos are remembered, and a button that
 * forgets them. Clearing writes immediately instead of waiting for Save — the
 * history is not part of the settings draft.
 *
 * The store is injected by `cards/index.js` at init rather than imported here:
 * this module is reachable from the settings spec, which the i18n check and the
 * tab tests import without a userscript manager, and `core/watched.js` pulls in
 * GM storage.
 */

let store = null;

/** Give the controls the runtime store (called once from the cards feature). */
export function useWatchedStore(next) {
  store = next;
}

export function createWatchedHistory() {
  const row = el('div', 'yp-row yp-row--history');
  const text = el('span', 'yp-row__text');
  const label = el('span', 'yp-row__label', t('cards.watched.history'));
  const count = el('span', 'yp-row__hint');
  text.append(label, count);

  const button = el('button', 'yp-btn-ui yp-btn-ui--ghost', t('cards.watched.clear'));
  button.type = 'button';

  const refresh = () => {
    const total = store ? store.size() : 0;
    count.textContent = total
      ? t('cards.watched.historyCount', { count: total })
      : t('cards.watched.historyEmpty');
    button.disabled = total === 0;
  };
  refresh();

  button.addEventListener('click', () => {
    if (!store) return;
    store.clear();
    refresh();
    emit('watched:changed');
    // The toast lives in the feature; this module stays out of the settings
    // import graph (see the note above).
    emit('watched:cleared');
  });

  row.append(text, button);
  return { node: row, refresh };
}
