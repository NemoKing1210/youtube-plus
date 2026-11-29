import { emit } from '../../core/bus.js';
import { updateFeatureSettings } from '../../core/settings.js';
import { normalizeAuthor } from './detector.js';
import { getFilterConfig, withAllowedAuthor } from './filter.js';

/**
 * Persistently allow an author from an in-page action (native notice or panel
 * row). Kept out of `filter.js` so the facade stays importable from plain Node.
 */
export function allowAuthor(name) {
  updateFeatureSettings('commentFilter', {
    allowAuthors: withAllowedAuthor(getFilterConfig()?.allowAuthors || [], name),
  });
  emit('commentFilter:allowed', normalizeAuthor(name).normalized);
}
