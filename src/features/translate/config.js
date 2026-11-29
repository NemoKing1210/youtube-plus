import { getFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';

/** Current translation settings (always the live, normalized section). */
export const cfg = () => getFeatureSettings('translate');

/** Translation-scoped `t()`: `tr('button')` → `t('translate.button')`. */
export const tr = (key, vars) => t(`translate.${key}`, vars);

/** DOM markers (all prefixed `yp-tr-` / `data-yp-tr-`). */
export const ATTR = Object.freeze({
  /** Set on the native comment / description wrapper we decorated. */
  item: 'data-yp-tr-item',
  /** Our Translate action inside a native action row. */
  button: 'data-yp-tr-button',
  /** Our result block. */
  result: 'data-yp-tr-result',
  /** Our bar under the description. */
  bar: 'data-yp-tr-bar',
  /** Set on the element whose content replace mode hides. */
  original: 'data-yp-tr-original',
  /** Text signature captured when the target was decorated. */
  signature: 'data-yp-tr-sig',
  /** Marks a Comment Kit row action (styling hook only). */
  kit: 'data-yp-tr-kit',
  /** Hidden YouTube translate control replaced by ours. */
  native: 'data-yp-tr-native',
});

/** Long inputs are sent to the provider in paragraph-sized chunks. */
export const MAX_CHUNK_CHARS = 4000;

/** Max parallel automatic translations while scrolling. */
export const AUTO_MAX_INFLIGHT = 2;

/**
 * After a failed automatic translation, wait this long before retrying the
 * same target: the visibility pass would otherwise hammer the provider on
 * every scan while the comment stays on screen.
 */
export const AUTO_RETRY_MS = 60_000;

/** In-memory session entries kept for targets that scrolled out of view. */
export const SESSION_LIMIT = 600;
