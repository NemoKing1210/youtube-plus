import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import {
  ACTIONS,
  DEFAULT_BINDINGS,
  actionLabelKey,
  conflicts,
  formatChord,
} from './keymap.js';

/**
 * Settings helpers for the keymap. The rows themselves are declarative
 * `shortcut` controls; these two pieces are the live conflict warning and the
 * reset action, which have to read the whole draft rather than one path.
 */

/** A warning line that names every chord bound to more than one action. */
export function createHotkeyConflicts(ctx) {
  const node = el('p', 'yp-hotkeys__conflict');
  node.hidden = true;

  ctx.watchDraft((draft) => {
    const found = conflicts(draft.player?.hotkeys);
    node.hidden = found.length === 0;
    node.textContent = found
      .map(({ chord, actions }) =>
        t('player.hotkey.conflict', {
          chord: formatChord(chord),
          actions: actions.map((id) => t(actionLabelKey(id))).join(', '),
        }))
      .join(' ');
  });
  return node;
}

/** Bound every action back to its shipped default. */
export function resetHotkeys(ctx) {
  for (const action of ACTIONS) ctx.setPath(`hotkeys.${action.id}`, DEFAULT_BINDINGS[action.id]);
}
