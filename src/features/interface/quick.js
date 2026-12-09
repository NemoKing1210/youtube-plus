/**
 * Pure state rules for the watch-page quick toggles. The buttons never keep
 * their own copy of the state: they read and write the `watch` rules, so the
 * settings switches and the buttons can never drift.
 */

export const QUICK_RULES = ['comments', 'related'];

export function isWatchPath(pathname) {
  return typeof pathname === 'string' && pathname.replace(/\/+$/u, '') === '/watch';
}

/** Only mount on a watch page with an anchor, with both switches on. */
export function shouldMountQuickToggles({ pathname, enabled, quickEnabled, anchor } = {}) {
  return Boolean(anchor)
    && enabled === true
    && quickEnabled === true
    && isWatchPath(pathname);
}

/** `true` means the block is hidden by its Interface rule. */
export function blockHidden(cfg, key) {
  return cfg?.watch?.[key] === true;
}

/** The next watch-rules object with one rule flipped, others untouched. */
export function nextWatch(cfg, key) {
  const watch = { ...(cfg?.watch ?? {}) };
  watch[key] = !(watch[key] === true);
  return watch;
}
