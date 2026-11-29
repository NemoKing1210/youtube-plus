/**
 * Which tab the docked panel opens on, kept away from the DOM so it can be
 * unit-tested. An explicit request always wins, then the tab that was open
 * last time, then the first tab of the rail. Unknown ids are ignored, so a tab
 * from a feature that no longer exists falls back instead of opening blank.
 */
export function resolveActiveTab(tabs, requested, remembered) {
  const ids = (Array.isArray(tabs) ? tabs : [])
    .map((tab) => tab?.id)
    .filter((id) => typeof id === 'string' && id);
  if (!ids.length) return null;
  if (ids.includes(requested)) return requested;
  if (ids.includes(remembered)) return remembered;
  return ids[0];
}
