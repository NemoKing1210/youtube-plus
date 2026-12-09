import { on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { applyInterface, previewRule, runFind } from './engine.js';
import { applyQuickToggles, quickTogglesNavigate, quickTogglesScan } from './quick-toggles.js';
import { interfaceFields, interfaceTab } from './settings.js';

/**
 * Interface clean-up: declarative rules rendered as switches, applied as one
 * generated stylesheet. Previewing a rule (hover in settings) temporarily
 * un-hides its targets and outlines them.
 */
registerFeature({
  id: 'interface',
  order: 20,
  fields: interfaceFields(),
  tabs: [interfaceTab()],

  init() {
    on('interface:preview', previewRule);
    // A tracked-history mark can make a card "watched" after the interface pass
    // already ran (cards scans after this feature), so re-run the finders.
    on('watched:marks', () => runFind(document));
  },

  apply(cfg) {
    applyInterface(cfg);
    applyQuickToggles(cfg);
  },

  scan(root) {
    runFind(root);
    quickTogglesScan(root);
  },

  navigate() {
    runFind(document);
    quickTogglesNavigate();
  },
});
