import { field } from '../../core/schema.js';
import { WATCHED_MODES } from './filter.js';
import { FOLDERS_VERSION, normalizeFolders } from './folders.js';

/**
 * Playlist filter settings. They render in the Interface tab's **Playlists**
 * section, like the feed tools next to it.
 */

export const WATCHED_OPTIONS = WATCHED_MODES.map((mode) => ({
  value: mode,
  labelKey: `playlists.watched.${mode}`,
}));

export function playlistsFields() {
  return {
    enabled: field.bool(true),
    /** Show the title search box in the toolbar. */
    search: field.bool(true),
    /** Watched selection a playlist starts with. */
    defaultWatched: field.enum(WATCHED_MODES, 'all'),
    /** Show the loaded item count and total duration in the toolbar. */
    summary: field.bool(true),
    /** Offer the destructive remove-watched action (always confirmed). */
    removeWatched: field.bool(false),
    /** Per-row checkboxes and the bulk bar on eligible playlists. */
    multiSelect: field.bool(false),
    /** Local guide folders: a playlist belongs to at most one folder. */
    folders: field.custom(normalizeFolders, { version: FOLDERS_VERSION, items: [] }),
    /** Folder ids whose rows start collapsed in the guide. */
    collapsedFolders: field.list(field.string('', { maxLength: 64 }), { maxItems: 100 }),
    /** Mark native guide rows that belong to a folder instead of removing them. */
    hideGroupedInGuide: field.bool(false),
  };
}

const showPlaylists = (section) => section.enabled === true;
const control = (spec) => ({ ...spec, featureId: 'playlists' });

export function playlistsSection() {
  return {
    titleKey: 'playlists.title',
    descKey: 'playlists.sectionDesc',
    collapsible: true,
    showIf: null,
    controls: [
      control({
        type: 'switch',
        path: 'enabled',
        labelKey: 'playlists.enabled',
        hintKey: 'playlists.enabledHint',
      }),
      control({
        type: 'switch',
        path: 'search',
        labelKey: 'playlists.search',
        hintKey: 'playlists.searchHint',
        showIf: showPlaylists,
      }),
      control({
        type: 'select',
        path: 'defaultWatched',
        labelKey: 'playlists.defaultWatched',
        hintKey: 'playlists.defaultWatchedHint',
        options: () => WATCHED_OPTIONS,
        showIf: showPlaylists,
      }),
      control({
        type: 'switch',
        path: 'summary',
        labelKey: 'playlists.summary',
        hintKey: 'playlists.summaryHint',
        showIf: showPlaylists,
      }),
      control({
        type: 'switch',
        path: 'removeWatched',
        labelKey: 'playlists.removeWatched',
        hintKey: 'playlists.removeWatchedHint',
        showIf: showPlaylists,
      }),
      control({
        type: 'switch',
        path: 'multiSelect',
        labelKey: 'playlists.multi.enabled',
        hintKey: 'playlists.multi.enabledHint',
        showIf: showPlaylists,
      }),
      control({
        type: 'switch',
        path: 'hideGroupedInGuide',
        labelKey: 'playlists.folders.hideGrouped',
        hintKey: 'playlists.folders.hideGroupedHint',
        showIf: showPlaylists,
      }),
    ],
  };
}
