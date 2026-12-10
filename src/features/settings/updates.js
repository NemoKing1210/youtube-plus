/**
 * Release highlights behind the Updates tab.
 *
 * Only milestones a user notices belong here — a new feature, a redesign, a
 * behaviour change people asked for. Fixes, refactors and docs stay in
 * CHANGELOG.md; the tab links there for the full history.
 *
 * Newest first. Each item is an i18n key, so the page is translated with the
 * rest of the UI. `upcoming: true` marks work that is in the script but has
 * not been released yet: the tab shows a chip instead of a date. Feature
 * releases get a card; patch releases stay in CHANGELOG.md.
 */
export const RELEASES = [
  {
    version: '0.68.0',
    date: '2026-12-10',
    items: ['updates.v0680.watchColumns'],
  },
  {
    version: '0.65.0',
    date: '2026-12-09',
    items: ['updates.v0650.settingsOrder'],
  },
  {
    version: '0.64.0',
    date: '2026-12-09',
    items: ['updates.v0640.notifications'],
  },
  {
    version: '0.63.0',
    date: '2026-12-09',
    items: ['updates.v0630.channelActivity'],
  },
  {
    version: '0.62.0',
    date: '2026-12-09',
    items: ['updates.v0620.playlistSelection'],
  },
  {
    version: '0.61.0',
    date: '2026-12-09',
    items: ['updates.v0610.groupFeed'],
  },
  {
    version: '0.60.0',
    date: '2026-12-09',
    items: ['updates.v0600.skipHidden'],
  },
  {
    version: '0.59.0',
    date: '2026-12-09',
    items: ['updates.v0590.quickToggles'],
  },
  {
    version: '0.58.0',
    date: '2026-12-09',
    items: ['updates.v0580.playlistFolders'],
  },
  {
    version: '0.57.0',
    date: '2026-12-09',
    items: ['updates.v0570.groups'],
  },
  {
    version: '0.56.0',
    date: '2026-12-09',
    items: ['updates.v0560.subscriptionExport'],
  },
  {
    version: '0.55.0',
    date: '2026-12-09',
    items: ['updates.v0550.playlistTotals', 'updates.v0550.removeWatched'],
  },
  {
    version: '0.54.0',
    date: '2026-12-09',
    items: ['updates.v0540.manualWatched'],
  },
  {
    version: '0.53.0',
    date: '2026-12-09',
    items: ['updates.v0530.playlistFilters'],
  },
  {
    version: '0.52.0',
    date: '2026-12-09',
    items: ['updates.v0520.feedFilters'],
  },
  {
    version: '0.51.0',
    date: '2026-12-09',
    items: ['updates.v0510.feedSort'],
  },
  {
    version: '0.50.0',
    date: '2026-12-09',
    items: ['updates.v0500.feedColumns'],
  },
  {
    version: '0.49.0',
    date: '2026-12-09',
    items: ['updates.v0490.pageSize'],
  },
  {
    version: '0.48.0',
    date: '2026-12-08',
    items: ['updates.v0480.commentKitFixes'],
  },
  {
    version: '0.45.0',
    date: '2026-12-06',
    items: ['updates.v0450.commentImages', 'updates.v0450.commentSearch', 'updates.v0450.inlineTimes'],
  },
  {
    version: '0.44.0',
    date: '2026-12-06',
    items: ['updates.v0440.timestampLimit'],
  },
  {
    version: '0.43.6',
    date: '2026-12-03',
    items: ['updates.v0436.fullDock'],
  },
  {
    version: '0.41.0',
    date: '2026-12-01',
    items: ['updates.v0410.backup'],
  },
  {
    version: '0.40.0',
    date: '2026-12-01',
    items: ['updates.v0400.about'],
  },
  {
    version: '0.39.0',
    date: '2026-12-01',
    items: ['updates.v0390.cache'],
  },
  {
    version: '0.38.0',
    date: '2026-11-30',
    items: ['updates.v0380.channelTab'],
  },
  {
    version: '0.37.0',
    date: '2026-11-30',
    items: ['updates.v0370.night'],
  },
  {
    version: '0.36.0',
    date: '2026-11-30',
    items: ['updates.v0360.chrome'],
  },
  {
    version: '0.35.0',
    date: '2026-11-30',
    items: ['updates.v0350.buttons'],
  },
  {
    version: '0.34.0',
    date: '2026-11-30',
    items: ['updates.v0340.watched'],
  },
  {
    version: '0.33.0',
    date: '2026-11-30',
    items: ['updates.v0330.viewing'],
  },
  {
    version: '0.32.0',
    date: '2026-11-30',
    items: ['updates.v0320.filters'],
  },
  {
    version: '0.31.0',
    date: '2026-11-30',
    items: ['updates.v0310.screenshot'],
  },
  {
    version: '0.30.0',
    date: '2026-11-30',
    items: ['updates.v0300.shortcuts'],
  },
  {
    version: '0.29.0',
    date: '2026-11-30',
    items: ['updates.v0290.blur'],
  },
  {
    version: '0.28.0',
    date: '2026-11-30',
    items: ['updates.v0280.collapse'],
  },
  {
    version: '0.27.0',
    date: '2026-11-29',
    items: ['updates.v0270.likes'],
  },
  {
    version: '0.26.0',
    date: '2026-11-29',
    items: ['updates.v0260.translation'],
  },
  {
    version: '0.25.0',
    date: '2026-11-29',
    items: ['updates.v0250.fullscreen'],
  },
  {
    version: '0.24.0',
    date: '2026-11-29',
    items: ['updates.v0240.markers'],
  },
  {
    version: '0.23.0',
    date: '2026-11-29',
    items: ['updates.v0230.placeholders'],
  },
  {
    version: '0.22.0',
    date: '2026-11-29',
    items: ['updates.v0220.cards'],
  },
  {
    version: '0.21.0',
    date: '2026-11-29',
    items: ['updates.v0210.switches'],
  },
  {
    version: '0.20.0',
    date: '2026-11-29',
    items: ['updates.v0200.appearance'],
  },
  {
    version: '0.19.0',
    date: '2026-11-29',
    items: ['updates.v0190.cards'],
  },
  {
    version: '0.17.0',
    date: '2026-11-29',
    items: [
      'updates.v0170.dock',
      'updates.v0170.previews',
      'updates.v0170.interface',
      'updates.v0170.header',
      'updates.v0170.comments',
      'updates.v0170.dislikes',
      'updates.v0170.shorts',
      'updates.v0170.updates',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-11-12',
    items: [
      'updates.v020.hiding',
      'updates.v020.layout',
      'updates.v020.custom',
      'updates.v020.player',
      'updates.v020.boot',
    ],
  },
  {
    version: '0.1.0',
    date: '2026-10-20',
    items: [
      'updates.v010.settings',
      'updates.v010.hiding',
      'updates.v010.player',
      'updates.v010.entry',
    ],
  },
];

function parts(version) {
  return String(version)
    .replace(/^v/i, '')
    .split('.')
    .map((part) => Number.parseInt(part, 10) || 0);
}

/** Numeric, part-by-part comparison: `0.16.10` is newer than `0.16.9`. */
export function compareVersions(a, b) {
  const left = parts(a);
  const right = parts(b);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff) return diff > 0 ? 1 : -1;
  }
  return 0;
}

/**
 * Newest released version — what the Updates tab stores once it is read. The
 * upcoming block is skipped: it has not shipped yet, and recording it would
 * swallow the dot when the release is finally cut.
 */
export function newestVersion(releases = RELEASES) {
  return releases.find((release) => !release.upcoming)?.version || '';
}

/**
 * Released versions newer than the one the user has seen, newest first. An
 * empty or unknown value (first run, a rewritten list) means every release is
 * new. The upcoming block stays out: it gets its dot when it ships.
 */
export function unseenReleases(seenVersion = '', releases = RELEASES) {
  const seen = String(seenVersion || '');
  const released = releases.filter((release) => !release.upcoming);
  if (!seen) return released;
  return released.filter((release) => compareVersions(release.version, seen) > 0);
}
