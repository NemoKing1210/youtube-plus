import './styles/tokens.css';
import './styles/base.css';
import './styles/settings.css';
import './styles/interface.css';
import './styles/player.css';
import './styles/dislikes.css';
import './styles/appearance.css';
import './features/shorts/countdown.css';
import './features/commentKit/panel.css';
import './features/commentFilter/filter.css';
import './features/playlists/filter.css';
import './features/playlists/folders.css';
import './features/channels/channels.css';
import './features/organize/organize.css';
import './features/feed/feed.css';
import './features/cards/manual-watched.css';
import './features/logging/logs.css';
import './features/translate/translate.css';

import { emit, on } from './core/bus.js';
import { ROOT_ATTR } from './core/constants.js';
import { getFeatures, runFeatureHook, runHook } from './core/features.js';
import { startNavigationWatch, startScanning, scanNow } from './core/scan.js';
import { getFeatureSettings, loadSettings } from './core/settings.js';
import { observeTheme } from './core/theme.js';
import { whenReady } from './utils/dom.js';

/*
 * Feature modules register themselves on import (core/features.js). Order of
 * these imports does not matter: execution order follows each feature's
 * `order`. To add a feature, create features/<name>/index.js and import it here.
 */

import './features/general/index.js';
import './features/logging/index.js';
import './features/appearance/index.js';
import './features/interface/index.js';
import './features/layout/index.js';
import './features/cards/index.js';
import './features/dislikes/index.js';
import './features/feed/index.js';
import './features/playlists/index.js';
import './features/channels/index.js';
import './features/organize/index.js';
import './features/player/index.js';
import './features/shorts/index.js';
import './features/commentKit/index.js';
import './features/commentFilter/index.js';
import './features/translate/index.js';
import './features/cache/index.js';
import './features/settings/index.js';

function boot() {
  const root = document.documentElement;
  if (root.hasAttribute(ROOT_ATTR)) return;
  root.setAttribute(ROOT_ATTR, '1');

  loadSettings();
  observeTheme((theme) => emit('theme', theme));

  // Feature by feature: one-time init, then the initial apply. `general`
  // (order 0) therefore configures the UI language before anything renders.
  for (const feature of getFeatures()) {
    runFeatureHook(feature.id, 'init');
    runFeatureHook(feature.id, 'apply', getFeatureSettings(feature.id), null);
    on(`settings:${feature.id}`, (cfg, prev) => runFeatureHook(feature.id, 'apply', cfg, prev));
  }

  on('scan', (rootNode) => runHook('scan', rootNode));
  on('navigate', (url) => runHook('navigate', url));

  startScanning();
  startNavigationWatch();
  scanNow();
}

// Run at document-start so hiding styles exist before the page paints. A
// manager that injects before <html> exists falls back to DOM readiness.
if (document.documentElement) boot();
else whenReady(boot);
