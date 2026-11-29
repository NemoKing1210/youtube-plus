import { GM_registerMenuCommand } from '$';
import { on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { t } from '../../i18n/index.js';
import { syncHotkey } from './hotkey.js';
import {
  ensureMastheadButton,
  setMastheadButtonHandler,
} from './masthead-button.js';
import { ensureNavButton, setNavButtonHandler } from './nav-button.js';
import { closeSettings, isSettingsOpen, openSettings } from './panel.js';
import { aboutTab } from './tabs/about.js';
import { backupTab } from './tabs/backup.js';
import { updatesTab } from './tabs/updates.js';

export { openSettings } from './panel.js';

/**
 * The settings UI itself is a feature: it owns no settings, but contributes
 * the Backup / Updates / About tabs, the userscript-manager menu command, the
 * masthead and guide entries and the Ctrl+M hotkey.
 */
registerFeature({
  id: 'settings',
  order: 900,
  fields: {},
  tabs: [backupTab, updatesTab, aboutTab],

  init() {
    // The guide row and the masthead button both toggle the dock, so a second
    // click closes it.
    const toggle = () => (isSettingsOpen() ? closeSettings() : openSettings());
    setNavButtonHandler(toggle);
    setMastheadButtonHandler(toggle);
    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand(t('menu.settings'), () => openSettings());
    }
    // Language, the guide entry and the hotkey live in the "general" section.
    on('settings:general', syncChrome);
    on('panel:state', syncEntrances);
    syncChrome();
  },

  scan() {
    syncEntrances();
  },
});

function syncEntrances() {
  ensureNavButton();
  ensureMastheadButton();
}

function syncChrome() {
  syncEntrances();
  syncHotkey();
}
