import { registerFeature } from '../../core/features.js';
import { commentFilterFields } from './fields.js';
import { configureFilter } from './filter.js';
import { commentFilterTab } from './settings.js';

registerFeature({
  id: 'commentFilter',
  order: 45,
  fields: commentFilterFields(),
  tabs: [commentFilterTab()],
  init() {},
  apply(cfg) {
    configureFilter(cfg);
  },
  scan() {},
  navigate() {},
});
