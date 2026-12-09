/**
 * Rail order of the settings tabs.
 *
 * A feature's own `order` drives boot order, not how often its tab is needed
 * (Logging must start early to catch the first log lines, yet its tab is
 * maintenance), so the rail keeps a curated ranking here instead: the everyday
 * pages first, the maintenance pages (Backup, Updates, Logging, Cache) after
 * the features, and About last.
 *
 * Tabs missing from the list keep their registration order after the listed
 * ones; add every new tab id here so it does not drift to the end.
 */
export const NAV_ORDER = Object.freeze([
  'general',
  'appearance',
  'interface',
  'dislikes',
  'player',
  'organize',
  'commentKit',
  'commentFilter',
  'translate',
  'backup',
  'updates',
  'logging',
  'cache',
  'about',
]);

const rank = new Map(NAV_ORDER.map((id, index) => [id, index]));

/** Sort tabs by `NAV_ORDER`; ties keep the order the features registered. */
export function orderTabs(tabs) {
  const place = (tab) => rank.get(tab.id) ?? NAV_ORDER.length;
  return [...tabs].sort((a, b) => place(a) - place(b));
}
