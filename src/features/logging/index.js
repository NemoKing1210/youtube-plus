import { logInfo } from '../../core/debug.js';
import { registerFeature } from '../../core/features.js';
import { configure } from '../../core/logger.js';
import { installBreadcrumbs } from './breadcrumbs.js';
import { getContext } from './context.js';
import { loggingFields } from './fields.js';
import { loggingTab } from './tab.js';

let booted = false;

registerFeature({
  id: 'logging',
  order: 5,
  fields: loggingFields,
  tabs: [loggingTab],
  init() {
    installBreadcrumbs();
  },
  apply(cfg) {
    configure({ level: cfg.level, console: cfg.console, limit: cfg.limit });
    if (!booted) {
      booted = true;
      logInfo('boot', 'script started', getContext());
    }
  },
});
