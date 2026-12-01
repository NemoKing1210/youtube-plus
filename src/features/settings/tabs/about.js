import {
  AUTHOR_HANDLE,
  AUTHOR_URL,
  REPO_URL,
  SCRIPT_NAME,
  SCRIPT_VERSION,
} from '../../../core/constants.js';
import { t } from '../../../i18n/index.js';
import { iconNode } from '../../../ui/icons.js';
import { el } from '../../../utils/dom.js';
import { createSection } from '../renderer.js';

/**
 * About tab: identity, what the script does, project links, privacy and the
 * non-affiliation note. The feature list reuses each feature's own section
 * title so the About page and the settings rail always name them the same way.
 */

const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;
const ISSUES_URL = `${REPO_URL}/issues`;
const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;

/** Native names, so the list reads the same in every UI language. */
const LANGUAGES = [
  'English',
  'Русский',
  '中文',
  'Español',
  'Português',
  'Deutsch',
  'Français',
  '日本語',
];

const FEATURES = [
  { icon: 'eyeOff', title: 'interface.title', desc: 'about.feature.interface.desc' },
  { icon: 'play', title: 'player.title', desc: 'about.feature.player.desc' },
  { icon: 'chat', title: 'commentKit.title', desc: 'about.feature.comments.desc' },
  { icon: 'translate', title: 'translate.title', desc: 'about.feature.translation.desc' },
  { icon: 'palette', title: 'appearance.title', desc: 'about.feature.appearance.desc' },
  { icon: 'grid', title: 'cards.title', desc: 'about.feature.cards.desc' },
];

function externalLink(text, href, className = 'yp-link') {
  const link = el('a', className, text);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

function action(label, href, variant) {
  return externalLink(label, href, `yp-btn-ui yp-btn-ui--${variant} yp-about__action`);
}

function detailRow(label, value) {
  const row = el('div', 'yp-row yp-about__row');
  row.append(el('span', 'yp-row__label', label), value);
  return row;
}

function hero() {
  const section = el('section', 'yp-about');

  const mark = el('div', 'yp-about__mark');
  mark.append(iconNode('settings', 30));

  const text = el('div', 'yp-about__text');
  const name = el('h4', 'yp-about__name');
  name.append(
    el('span', 'yp-about__name-text', SCRIPT_NAME),
    el('span', 'yp-about__version', `v${SCRIPT_VERSION}`),
  );

  // `about.by` carries the author as `{author}`, so each language can put the
  // name where its grammar expects it and the name itself stays a real link.
  const by = el('p', 'yp-about__by');
  const [before, after = ''] = t('about.by').split('{author}');
  by.append(before, externalLink(AUTHOR_HANDLE, AUTHOR_URL, 'yp-about__author'), after);

  const actions = el('div', 'yp-about__actions');
  actions.append(
    action(t('about.repo'), REPO_URL, 'primary'),
    action(t('about.issues'), ISSUES_URL, 'ghost'),
  );

  const shortcut = el('p', 'yp-about__shortcut', t('about.shortcut', { combo: 'Ctrl+M' }));

  text.append(name, el('p', 'yp-about__desc', t('about.description')), by);
  section.append(mark, text, actions, shortcut);
  return section;
}

function features() {
  const section = el('section', 'yp-about__features');
  section.append(el('h4', 'yp-about__section-title', t('about.section.features')));

  const grid = el('div', 'yp-about__feature-grid');
  for (const feature of FEATURES) {
    const tile = el('article', 'yp-about__feature');

    const icon = el('span', 'yp-about__feature-icon');
    icon.append(iconNode(feature.icon, 18));

    const body = el('div', 'yp-about__feature-text');
    body.append(
      el('h5', 'yp-about__feature-title', t(feature.title)),
      el('p', 'yp-about__feature-desc', t(feature.desc)),
    );

    tile.append(icon, body);
    grid.append(tile);
  }
  section.append(grid);
  return section;
}

function details() {
  const card = createSection(t('about.section.details'));
  card.classList.add('yp-about__details');

  const languages = el('div', 'yp-about__langs');
  for (const language of LANGUAGES) {
    languages.append(el('span', 'yp-about__lang', language));
  }

  card.append(
    detailRow(t('about.version'), el('span', 'yp-row__value', `v${SCRIPT_VERSION}`)),
    detailRow(t('about.author'), externalLink(AUTHOR_HANDLE, AUTHOR_URL)),
    detailRow(t('about.license'), externalLink('MIT', LICENSE_URL)),
    detailRow(t('about.languages'), languages),
    detailRow(t('about.changelog'), externalLink('CHANGELOG.md', CHANGELOG_URL)),
  );
  return card;
}

function privacy() {
  const card = el('section', 'yp-card yp-about__privacy');

  const head = el('div', 'yp-about__privacy-head');
  const icon = el('span', 'yp-about__privacy-icon');
  icon.append(iconNode('eyeOff', 20));
  const text = el('div', 'yp-about__privacy-text');
  text.append(
    el('h4', 'yp-about__privacy-title', t('about.privacy.title')),
    el('p', 'yp-about__privacy-desc', t('about.privacy.text')),
  );
  head.append(icon, text);

  const list = el('ul', 'yp-about__privacy-list');
  for (const key of [
    'about.privacy.settings',
    'about.privacy.analytics',
    'about.privacy.translate',
  ]) {
    const item = el('li', 'yp-about__privacy-item');
    item.append(iconNode('check', 14), el('span', '', t(key)));
    list.append(item);
  }

  card.append(head, list);
  return card;
}

export const aboutTab = {
  id: 'about',
  titleKey: 'about.title',
  icon: 'info',
  render() {
    const root = el('div', 'yp-tab yp-about-tab');
    root.append(
      hero(),
      features(),
      details(),
      privacy(),
      el('p', 'yp-about__disclaimer', t('about.disclaimer')),
    );
    return root;
  },
};
