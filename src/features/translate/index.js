import { on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { getLocale } from '../../i18n/index.js';
import { persistCacheNow } from './cache.js';
import { cfg } from './config.js';
import {
  clearTranslationSessions,
  relabelTargets,
  stopAuto,
} from './controller.js';
import { createNativeTranslator } from './native.js';
import { resolveTargetLang } from './languages.js';
import { translateFields, translateTabs } from './settings.js';

/**
 * Translation feature.
 *
 * One shared controller decorates three surfaces — native comments, the video
 * description and Comment Kit rows — with the same button and result block.
 * All network work goes through `api.js` (provider registry, chunking, cache).
 */

let settings = null;
/** @type {ReturnType<typeof createNativeTranslator> | null} */
let native = null;

function release() {
  native?.destroy();
  native = null;
  clearTranslationSessions();
}

function resetSessions() {
  // Provider / language / filter changes invalidate every stored translation.
  clearTranslationSessions();
}

registerFeature({
  id: 'translate',
  order: 50,
  fields: translateFields(),
  tabs: translateTabs(),

  init() {
    window.addEventListener('pagehide', persistCacheNow);
    on('settings:general', (next, prev) => {
      if (next.language === prev?.language) return;
      // `auto` follows the UI language, so a language switch invalidates the
      // stored results as well as the button labels.
      queueMicrotask(() => {
        if (cfg().enabled !== true) return;
        if (cfg().targetLang === 'auto') resetSessions();
        relabelTargets();
        native?.scan();
      });
    });
  },

  apply(next, prev) {
    settings = next;
    if (!settings.enabled) {
      release();
      return;
    }

    native ||= createNativeTranslator();

    if (prev) {
      const languageChanged = prev.targetLang !== next.targetLang;
      // Only a provider switch invalidates stored translations. Editing the
      // current provider's configuration (an API key field is saved on every
      // change) would otherwise wipe every open session, including the result
      // the user is reading.
      const providerChanged = prev.provider !== next.provider;
      const filtersChanged = JSON.stringify(prev.langAllowlist) !== JSON.stringify(next.langAllowlist)
        || JSON.stringify(prev.langBlocklist) !== JSON.stringify(next.langBlocklist);
      if (languageChanged || providerChanged || filtersChanged) resetSessions();

      if (prev.translateMode === 'auto' && next.translateMode !== 'auto') stopAuto();
      if (prev.displayMode !== next.displayMode || prev.hideErrors !== next.hideErrors) {
        relabelTargets();
      }
    }

    native.scan();
  },

  scan() {
    if (settings?.enabled) native?.scan();
  },

  navigate() {
    if (settings?.enabled) native?.scan();
  },
});

/** Exposed for tests and for a future "translate this page" shortcut. */
export function currentTargetLanguage() {
  return resolveTargetLang(cfg().targetLang, getLocale());
}
