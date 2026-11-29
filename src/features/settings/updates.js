/**
 * Release highlights behind the Updates tab.
 *
 * Only milestones a user notices belong here — a new feature, a redesign, a
 * behaviour change people asked for. Fixes, refactors and docs stay in
 * CHANGELOG.md; the tab links there for the full history.
 *
 * Newest first. Each item is an i18n key, so the page is translated with the
 * rest of the UI. `upcoming: true` marks work that is in the script but has
 * not been released yet: the tab shows a chip instead of a date.
 */
export const RELEASES = [
  {
    version: '0.20.0',
    upcoming: true,
    items: ['updates.v0200.appearance'],
  },
  {
    version: '0.19.0',
    upcoming: true,
    items: ['updates.v0190.cards'],
  },
  {
    version: '0.17.0',
    upcoming: true,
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
export function newestVersion() {
  return RELEASES.find((release) => !release.upcoming)?.version || '';
}

/**
 * Released versions newer than the one the user has seen, newest first. An
 * empty or unknown value (first run, a rewritten list) means every release is
 * new. The upcoming block stays out: it gets its dot when it ships.
 */
export function unseenReleases(seenVersion = '') {
  const seen = String(seenVersion || '');
  const released = RELEASES.filter((release) => !release.upcoming);
  if (!seen) return released;
  return released.filter((release) => compareVersions(release.version, seen) > 0);
}
