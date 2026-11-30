import { SETTINGS_KEY } from './constants.js';
import { emit } from './bus.js';
import { Codes, logError } from './debug.js';
import { getFeatures } from './features.js';
import { defaultsOf, normalizeFields } from './schema.js';
import { getValue, setValue } from './storage.js';
import { ACTIONS, DEFAULT_BINDINGS } from '../features/player/keymap.js';

/**
 * Single source of truth for user settings.
 *
 * The settings object is `{ [featureId]: featureSettings }`; every feature
 * contributes its own schema via the registry. Settings are normalized on
 * load, save and import, persisted to GM storage and announced on the bus.
 */

/** @type {Record<string, any> | null} */
let settings = null;
/**
 * The last saved (normalized) settings. The docked panel previews edits by
 * replacing `settings` without touching this object, so a quick in-page action
 * and a backup always work on what is actually stored, never on an unsaved
 * draft.
 * @type {Record<string, any> | null}
 */
let persisted = null;

function featureFields() {
  const map = {};
  for (const feature of getFeatures()) {
    // Features without settings (e.g. the settings UI itself) own no section.
    if (Object.keys(feature.fields).length) map[feature.id] = feature.fields;
  }
  return map;
}

/** Fresh defaults for every registered feature. */
export function getDefaults() {
  const out = {};
  for (const [id, fields] of Object.entries(featureFields())) out[id] = defaultsOf(fields);
  return out;
}

/** Old layout.compact names → their cards section names. */
const LEGACY_CARD_FIELDS = {
  hideAvatars: 'hideAvatar',
  hideMetadata: 'hideMetadata',
  fullTitles: 'fullTitles',
};

/**
 * Move card options from the old layout.compact section into cards once.
 * Normalization drops unknown keys, so a stored blob or an imported backup from
 * before the Video card block would otherwise lose these choices. Run on every
 * load/save/import; when `cards` already exists the raw blob is returned as-is,
 * so a saved preference is never overwritten by a stale legacy value.
 *
 * @param {unknown} raw
 * @returns {unknown}
 */
function migrateCards(raw) {
  const cards = raw.cards;
  const hasCards =
    cards && typeof cards === 'object' && !Array.isArray(cards) && Object.keys(cards).length > 0;
  if (hasCards) return raw;

  const compact = raw.layout?.compact;
  if (!compact || typeof compact !== 'object' || Array.isArray(compact)) return raw;

  const migrated = {};
  for (const [legacy, next] of Object.entries(LEGACY_CARD_FIELDS)) {
    if (compact[legacy] === true) migrated[next] = true;
  }
  if (!Object.keys(migrated).length) return raw;
  return { ...raw, cards: migrated };
}

/**
 * The hover preview used to be one boolean. It is now an `off | mute | hide`
 * mode, so a stored `true` must keep hiding the preview instead of being
 * normalized back to the default.
 */
function migrateCardsPreview(raw) {
  const cards = raw.cards;
  if (!cards || typeof cards !== 'object' || Array.isArray(cards)) return raw;
  if (typeof cards.hoverPreview !== 'boolean') return raw;
  return { ...raw, cards: { ...cards, hoverPreview: cards.hoverPreview ? 'hide' : 'off' } };
}

/**
 * The player hotkeys setting used to be one boolean for the two built-in
 * shortcuts and is now a record of action → chord plus `hotkeysEnabled`. A
 * stored `true` keeps today's defaults; a stored `false` now means "enabled,
 * nothing bound", so turning the shortcuts off is preserved instead of being
 * reset to defaults.
 */
function migratePlayerHotkeys(raw) {
  const player = raw.player;
  if (!player || typeof player !== 'object' || Array.isArray(player)) return raw;
  if (typeof player.hotkeys !== 'boolean') return raw;

  const enabled = player.hotkeys;
  const hotkeys = Object.fromEntries(
    ACTIONS.map((action) => [action.id, enabled ? DEFAULT_BINDINGS[action.id] : '']),
  );
  return { ...raw, player: { ...player, hotkeys, hotkeysEnabled: enabled } };
}

/**
 * Upgrade a stored or imported blob whose shape predates a schema change.
 * Every migration is idempotent and only touches the keys it owns, so the
 * result can be fed back through it on every load and save.
 *
 * @param {unknown} raw
 * @returns {unknown}
 */
export function migrateSettings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  return migrateCardsPreview(migratePlayerHotkeys(migrateCards(raw)));
}

/** Normalize a raw (stored / imported / edited) settings blob. */
export function normalizeSettings(raw) {
  const source = migrateSettings(raw);
  const input = source && typeof source === 'object' ? source : {};
  const out = {};
  for (const [id, fields] of Object.entries(featureFields())) {
    out[id] = normalizeFields(fields, input[id]);
  }
  return out;
}

export function loadSettings() {
  settings = normalizeSettings(getValue(SETTINGS_KEY, null));
  persisted = settings;
  return settings;
}

export function getSettings() {
  return settings || loadSettings();
}

export function getFeatureSettings(id) {
  return getSettings()[id];
}

function persist() {
  if (!setValue(SETTINGS_KEY, persisted ?? settings)) {
    logError(Codes.SETTINGS_PERSIST, 'failed to persist settings');
  }
}

function announce(prev, next) {
  for (const id of Object.keys(next)) {
    if (JSON.stringify(prev?.[id]) !== JSON.stringify(next[id])) {
      emit(`settings:${id}`, next[id], prev?.[id] ?? null);
    }
  }
  emit('settings:changed', { prev, next });
}

/** Replace all settings with a normalized copy of `next`, persist, announce. */
export function saveSettings(next) {
  const prev = getSettings();
  settings = normalizeSettings(next);
  persisted = settings;
  persist();
  announce(prev, settings);
  return settings;
}

/**
 * Apply settings to the page **without persisting them** — the live preview of
 * the docked settings panel. Features react exactly as they do on a real save
 * (`settings:<id>`), and `getFeatureSettings()` answers with the preview while
 * it runs, so scans and in-page actions see the same values.
 *
 * The caller keeps a snapshot of the settings from before the first edit and
 * hands it back here to undo the preview (Cancel / close); Save calls
 * `saveSettings`, which persists what is already applied.
 */
export function previewSettings(next) {
  const prev = getSettings();
  settings = normalizeSettings(next);
  announce(prev, settings);
  return settings;
}

/** A detached copy of the live settings, for restoring after a preview. */
export function snapshotSettings() {
  return JSON.parse(JSON.stringify(getSettings()));
}

/**
 * Shallow-merge a patch into one feature's section (used by in-page actions).
 *
 * The patch is applied to the **persisted** settings and written now; the live
 * object (which may be a preview draft) only takes the new section, so the
 * rest of an unsaved preview stays on screen. The rest of that same section is
 * rebuilt from the persisted base, which is the accepted preview limitation.
 */
export function updateFeatureSettings(id, patch) {
  const live = getSettings();
  const base = persisted ?? live;
  const next = normalizeSettings({ ...base, [id]: { ...base[id], ...patch } });
  persisted = next;
  persist();
  settings = { ...live, [id]: next[id] };
  announce(live, settings);
  return next[id];
}

/** Settings as pretty JSON for backups (the saved view, not a preview draft). */
export function exportSettings() {
  return JSON.stringify(persisted ?? getSettings(), null, 2);
}

/**
 * Import a JSON backup. Unknown keys are dropped, invalid values fall back to
 * defaults. Throws on malformed JSON.
 */
export function importSettings(json) {
  let parsed;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    logError(Codes.SETTINGS_IMPORT, 'backup is not valid JSON', { error });
    throw error;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup must be a JSON object');
  }
  return saveSettings(parsed);
}
