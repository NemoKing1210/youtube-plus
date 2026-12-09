import { on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { applyPlaylistSettings, playlistNavigate, playlistScan } from './engine.js';
import { applyGuideFolders, guideFoldersNavigate, guideFoldersScan } from './guide-folders.js';
import { initMultiSelect } from './multi-select.js';
import { playlistsFields } from './settings.js';

/**
 * Playlist tools: filter the loaded rows of a playlist or the watch-page
 * queue by title, watched state and length, and group playlists into folders
 * in the guide. Settings render in the Interface tab; nothing here changes the
 * playlist on YouTube's side.
 */

registerFeature({
  id: 'playlists',
  order: 32,
  fields: playlistsFields(),

  init() {
    initMultiSelect();
    // A video finished or its history cleared: the watched filter's result
    // changed even though the DOM did not.
    on('watched:changed', () => playlistScan(document));
  },

  apply(next) {
    applyPlaylistSettings(next);
    applyGuideFolders(next);
  },
  scan(root) {
    playlistScan(root);
    guideFoldersScan();
  },
  navigate() {
    playlistNavigate();
    guideFoldersNavigate();
  },
});
