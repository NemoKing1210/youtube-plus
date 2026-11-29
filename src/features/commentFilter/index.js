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
  init() {},
  apply(cfg, prev) {
    configureFilter(cfg);
    if (cfg.language !== prev?.language) clearNative(document);
    syncNative(document);
  },
  scan(root) {
    syncNative(root);
  },
  navigate() {
    syncNative(document);
  },
});
