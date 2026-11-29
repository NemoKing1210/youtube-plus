import { on } from '../../core/bus.js';
import { registerFeature } from '../../core/features.js';
import { commentFilterFields } from './fields.js';
import { configureFilter } from './filter.js';
import { clearNative, syncNative } from './native.js';
import { commentFilterTab } from './settings.js';

registerFeature({
  id: 'commentFilter',
  order: 45,
  fields: commentFilterFields(),
  tabs: [commentFilterTab()],
  init() {
    on('settings:general', (next, prev) => {
      if (next.language !== prev?.language) {
        clearNative(document);
        syncNative(document);
      }
    });
  },
  apply(cfg) {
    configureFilter(cfg);
    syncNative(document);
  },
  scan(root) {
    syncNative(root);
  },
  navigate() {
    syncNative(document);
  },
});
