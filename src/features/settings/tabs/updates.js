import { REPO_URL, UPDATES_SEEN_KEY } from '../../../core/constants.js';
import { getValue, setValue } from '../../../core/storage.js';
import { getLocale, t } from '../../../i18n/index.js';
import { el } from '../../../utils/dom.js';
import { newestVersion, RELEASES, unseenReleases } from '../updates.js';

/**
 * Updates tab: the highlights of each release, newest first. Opening the tab
 * marks the newest release as seen, which clears the dot on the rail until a
 * newer release is added to the release list.
 */

const seenVersion = () => String(getValue(UPDATES_SEEN_KEY, '') || '');

/** `2026-11-22` → "22 Nov 2026" in the UI language; UTC keeps the day stable. */
function formatDate(date) {
  if (!date) return '';
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
      year: 'numeric',
    }).format(new Date(`${date}T12:00:00Z`));
  } catch {
    return date;
  }
}

function releaseCard(release, { latest }) {
  const card = el('section', `yp-release${latest ? ' is-latest' : ''}`);

  const head = el('header', 'yp-release__head');
  head.appendChild(el('h4', 'yp-release__ver', `v${release.version}`));
  if (release.upcoming) {
    head.appendChild(el('span', 'yp-release__tag', t('updates.upcoming')));
  } else if (release.date) {
    const time = el('time', 'yp-release__date', formatDate(release.date));
    time.dateTime = release.date;
    head.appendChild(time);
  }

  const items = el('ul', 'yp-release__items');
  for (const key of release.items) items.appendChild(el('li', 'yp-release__item', t(key)));

  card.append(head, items);
  return card;
}

function render() {
  const root = el('div', 'yp-tab yp-updates');
  root.appendChild(el('p', 'yp-updates__hint', t('updates.hint')));

  RELEASES.forEach((release, index) => {
    root.appendChild(releaseCard(release, { latest: index === 0 }));
  });

  const link = el('a', 'yp-updates__link', t('updates.changelog'));
  link.href = `${REPO_URL}/blob/main/CHANGELOG.md`;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  root.appendChild(link);

  // Reading the page counts as seeing every released version. The upcoming
  // block is deliberately not stored, so it still gets its dot when it ships.
  setValue(UPDATES_SEEN_KEY, newestVersion());
  return root;
}

export const updatesTab = {
  id: 'updates',
  titleKey: 'updates.title',
  icon: 'sparkles',
  /**
   * Rendering marks releases as seen, so it must wait for a real visit — not
   * a hover that only builds the pane.
   */
  prebuild: false,
  /** Rail dot while a release newer than the last visit is listed. */
  navBadge: () => (unseenReleases(seenVersion()).length ? t('updates.new') : ''),
  render,
};
