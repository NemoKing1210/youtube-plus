import { getFeatureSettings } from '../../core/settings.js';
import { cfg } from './config.js';
import { createTarget } from './controller.js';

/**
 * Comment Kit adapter: decorate a row built by the panel instead of a native
 * YouTube comment. The row owns the returned target and must dispose it when
 * the row is rebuilt or removed.
 */

export function kitTranslationEnabled() {
  return getFeatureSettings('translate')?.enabled === true && cfg().commentKit === true;
}

/**
 * @param {{
 *   key: string,
 *   text: string,
 *   anchor: Element,
 *   buttonHost: Element,
 * }} options
 * @returns {{ target: object, button: HTMLButtonElement } | null}
 */
export function createKitTranslation({ key, text, anchor, buttonHost }) {
  if (!kitTranslationEnabled() || !key || !text || !anchor || !buttonHost) return null;
  const target = createTarget({
    key: `ck:${key}`,
    text,
    anchor,
    buttonHost,
    hideRoot: anchor,
    className: 'yp-ck-quiet yp-tr-button--kit',
    kind: 'kit',
  });
  return { target, button: target.button };
}
