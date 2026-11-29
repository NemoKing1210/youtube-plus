import { getPath } from '../../core/schema.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { NAV_GROUPS, navGroupTitleKey, ruleId, ruleLabelKey } from './rules.js';

/**
 * A miniature YouTube surface for one group of hiding rules.
 *
 * The mock lists every rule of the group as the element it hides (a sidebar
 * entry, a feed card, a watch-page block). A rule that is on is ghosted, so the
 * card previews the result, and hovering its switch outlines the element.
 * Decorative (`aria-hidden`), built from spans, and redrawn from the draft.
 */

const NAV_ICONS = {
  home: 'play',
  shorts: 'play',
  subscriptions: 'grid',
  history: 'clock',
  playlists: 'filter',
  watchLater: 'clock',
  liked: 'thumbUp',
  downloads: 'download',
  explore: 'search',
  premium: 'check',
  youtubeMusic: 'play',
  youtubeKids: 'sparkles',
  storefront: 'grid',
  footer: 'info',
};

const FEED_CARDS = [
  ['posts', 'post'],
  ['live', 'live'],
  ['upcoming', 'upcoming'],
  ['watched', 'watched'],
  ['mixes', 'mix'],
];

const WATCH_TILES = [
  ['related', 'grid'],
  ['comments', 'chat'],
  ['chat', 'chat'],
  ['merch', 'download'],
  ['playlist', 'filter'],
  ['description', 'info'],
  ['transcript', 'chat'],
];

export function createRulePreview(ctx, groupRules) {
  const board = el('div', 'yp-rule-demo');
  board.setAttribute('aria-hidden', 'true');
  board.append(el('p', 'yp-rule-demo__legend', t('interface.previewLegend')));

  const targets = new Map();
  const groups = new Set(groupRules.map((rule) => rule.group));
  const byKey = (group, key) => groupRules.find((rule) => rule.group === group && rule.key === key);
  const label = (rule) => (rule ? t(ruleLabelKey(rule)) : '');
  const register = (rule, ...nodes) => {
    if (!rule) return;
    const id = ruleId(rule);
    targets.set(id, [...(targets.get(id) || []), ...nodes]);
  };

  function media(kind) {
    const node = el('span', 'yp-rule-demo__media');
    if (kind === 'live') node.append(el('span', 'yp-rule-demo__dot'));
    else if (kind === 'upcoming') {
      const glyph = el('span', 'yp-rule-demo__media-icon');
      glyph.append(iconNode('clock', 11));
      node.append(glyph);
    } else if (kind === 'mix') node.append(el('span', 'yp-rule-demo__mix'));
    else if (kind === 'watched') {
      const progress = el('span', 'yp-rule-demo__watched');
      progress.append(el('span'));
      node.append(progress);
    }
    return node;
  }

  function card(rule, kind) {
    const box = el('div', 'yp-rule-demo__card');
    box.append(media(kind), el('span', 'yp-rule-demo__tag', label(rule)), el('span', 'yp-rule-demo__skeleton'));
    register(rule, box);
    return box;
  }

  function shelf(rule, count, tall = false) {
    const box = el('div', 'yp-rule-demo__shelf');
    const head = el('div', 'yp-rule-demo__shelf-head');
    head.append(el('span', 'yp-rule-demo__shelf-mark'), el('span', 'yp-rule-demo__tag', label(rule)));
    const thumbs = el('div', `yp-rule-demo__thumbs${tall ? ' is-tall' : ''}`);
    for (let index = 0; index < count; index++) thumbs.append(media('normal'));
    box.append(head, thumbs);
    register(rule, box);
    return box;
  }

  function buildHeader() {
    const masthead = el('div', 'yp-rule-demo__masthead');

    const start = el('div', 'yp-rule-demo__masthead-start');
    const menu = byKey('header', 'menu');
    if (menu) {
      const button = el('span', 'yp-rule-demo__icon-btn');
      button.append(iconNode('menu', 12));
      register(menu, button);
      start.append(button);
    }
    const logo = byKey('header', 'logo');
    if (logo) {
      const brand = el('span', 'yp-rule-demo__brand');
      const mark = el('span', 'yp-rule-demo__brand-mark');
      mark.append(iconNode('play', 9));
      brand.append(mark, el('span', '', 'YouTube'));
      register(logo, brand);
      start.append(brand);
    }
    const country = byKey('header', 'country');
    if (country) {
      const code = el('span', 'yp-rule-demo__country', 'US');
      register(country, code);
      start.append(code);
    }

    const center = el('div', 'yp-rule-demo__masthead-center');
    const search = byKey('header', 'search');
    if (search) {
      const box = el('span', 'yp-rule-demo__searchbox');
      const go = el('span', 'yp-rule-demo__searchgo');
      go.append(iconNode('search', 9));
      box.append(el('span', 'yp-rule-demo__searchline'), go);
      register(search, box);
      center.append(box);
    }
    const voice = byKey('header', 'voice');
    if (voice) {
      const button = el('span', 'yp-rule-demo__icon-btn');
      button.append(iconNode('microphone', 11));
      register(voice, button);
      center.append(button);
    }
    const ai = byKey('header', 'ai');
    if (ai) {
      const button = el('span', 'yp-rule-demo__icon-btn');
      button.append(iconNode('sparkles', 11));
      register(ai, button);
      center.append(button);
    }

    const end = el('div', 'yp-rule-demo__masthead-end');
    const create = byKey('header', 'create');
    if (create) {
      const button = el('span', 'yp-rule-demo__create');
      button.append(iconNode('plus', 9));
      register(create, button);
      end.append(button);
    }
    const notifications = byKey('header', 'notifications');
    if (notifications) {
      const button = el('span', 'yp-rule-demo__icon-btn yp-rule-demo__bell');
      button.append(iconNode('bell', 11));
      register(notifications, button);
      end.append(button);
    }
    const avatar = byKey('header', 'avatar');
    if (avatar) {
      const picture = el('span', 'yp-rule-demo__masthead-avatar');
      register(avatar, picture);
      end.append(picture);
    }

    masthead.append(start, center, end);
    board.append(masthead);
  }

  function buildNav() {
    const sidebar = el('div', 'yp-rule-demo__sidebar');
    for (const group of NAV_GROUPS) {
      const section = el('div', 'yp-rule-demo__section');
      const sectionRule = group.section ? byKey('nav', group.section) : null;
      if (sectionRule) register(sectionRule, section);
      section.append(
        el('span', 'yp-rule-demo__section-title', t(navGroupTitleKey(group))),
      );
      for (const key of group.items) {
        const rule = byKey('nav', key);
        if (!rule) continue;
        const row = el('div', 'yp-rule-demo__entry');
        const glyph = el('span', 'yp-rule-demo__glyph');
        glyph.append(iconNode(NAV_ICONS[key] || 'play', 12));
        row.append(glyph, el('span', 'yp-rule-demo__label', label(rule)));
        register(rule, row);
        section.append(row);
      }
      sidebar.append(section);
    }
    board.append(sidebar);
  }

  function buildFeed() {
    const feed = el('div', 'yp-rule-demo__feed');
    const chips = byKey('feed', 'chips');
    if (chips) {
      const row = el('div', 'yp-rule-demo__chips');
      for (let index = 0; index < 5; index++) row.append(el('span', 'yp-rule-demo__chip'));
      register(chips, row);
      feed.append(row);
    }
    const shorts = byKey('feed', 'shorts');
    if (shorts) feed.append(shelf(shorts, 5, true));
    const grid = el('div', 'yp-rule-demo__grid');
    for (const [key, kind] of FEED_CARDS) {
      const rule = byKey('feed', key);
      if (rule) grid.append(card(rule, kind));
    }
    feed.append(grid);
    board.append(feed);
  }

  function buildSubscriptions() {
    const feed = el('div', 'yp-rule-demo__feed');
    const relevant = byKey('subscriptions', 'mostRelevant');
    if (relevant) feed.append(shelf(relevant, 5));
    const grid = el('div', 'yp-rule-demo__grid');
    for (const [key, kind] of FEED_CARDS.slice(1)) {
      const rule = byKey('subscriptions', key);
      if (rule) grid.append(card(rule, kind));
    }
    feed.append(grid);
    board.append(feed);
  }

  function buildSearch() {
    const feed = el('div', 'yp-rule-demo__feed');
    const shelves = byKey('search', 'shelves');
    if (shelves) feed.append(shelf(shelves, 4));
    const rows = el('div', 'yp-rule-demo__rows');
    for (const [key, kind] of [['watched', 'watched'], ['live', 'live'], ['upcoming', 'upcoming']]) {
      const rule = byKey('search', key);
      if (!rule) continue;
      const row = el('div', 'yp-rule-demo__row');
      const picture = media(kind);
      picture.classList.add('yp-rule-demo__row-thumb');
      const body = el('div', 'yp-rule-demo__row-body');
      body.append(el('span', 'yp-rule-demo__tag', label(rule)), el('span', 'yp-rule-demo__skeleton'));
      row.append(picture, body);
      register(rule, row);
      rows.append(row);
    }
    feed.append(rows);
    board.append(feed);
  }

  function buildChannel() {
    const channel = el('div', 'yp-rule-demo__feed');
    const head = el('div', 'yp-rule-demo__channel-head');
    const info = el('div', 'yp-rule-demo__channel-info');
    info.append(el('span', 'yp-rule-demo__skeleton'), el('span', 'yp-rule-demo__skeleton is-short'));
    head.append(el('span', 'yp-rule-demo__avatar'), info);

    const tabs = el('div', 'yp-rule-demo__tabs');
    const shortsTab = byKey('channel', 'shortsTab');
    for (const rule of [null, null, shortsTab, null]) {
      const tab = el('span', `yp-rule-demo__tab${rule ? ' is-rule' : ''}`);
      tab.append(rule ? el('span', 'yp-rule-demo__tag', label(rule)) : el('span', 'yp-rule-demo__tab-mark'));
      if (rule) register(rule, tab);
      tabs.append(tab);
    }
    channel.append(head, tabs);

    const trailer = byKey('channel', 'trailer');
    if (trailer) {
      const banner = el('div', 'yp-rule-demo__banner');
      banner.append(el('span', 'yp-rule-demo__tag', label(trailer)));
      register(trailer, banner);
      channel.append(banner);
    }
    const posts = byKey('channel', 'posts');
    if (posts) channel.append(card(posts, 'post'));
    const grid = el('div', 'yp-rule-demo__grid');
    for (const [key, kind] of [['live', 'live'], ['upcoming', 'upcoming']]) {
      const rule = byKey('channel', key);
      if (rule) grid.append(card(rule, kind));
    }
    channel.append(grid);
    board.append(channel);
  }

  function buildWatch() {
    const watch = el('div', 'yp-rule-demo__watch');

    const stage = el('div', 'yp-rule-demo__stage');
    const endCards = byKey('chrome', 'endCards');
    if (endCards) {
      const grid = el('div', 'yp-rule-demo__endcards');
      for (let index = 0; index < 4; index++) grid.append(el('span'));
      register(endCards, grid);
      stage.append(grid);
    }
    const infoCards = byKey('chrome', 'cards');
    if (infoCards) {
      const teaser = el('span', 'yp-rule-demo__info-card');
      register(infoCards, teaser);
      stage.append(teaser);
    }
    const pause = byKey('chrome', 'pauseOverlay');
    if (pause) {
      const row = el('div', 'yp-rule-demo__pause');
      for (let index = 0; index < 3; index++) row.append(el('span'));
      register(pause, row);
      stage.append(row);
    }
    watch.append(stage);

    const title = el('div', 'yp-rule-demo__title');
    title.append(el('span', 'yp-rule-demo__skeleton'), el('span', 'yp-rule-demo__skeleton is-short'));
    watch.append(title);

    const actions = byKey('watch', 'actions');
    if (actions) {
      const row = el('div', 'yp-rule-demo__actions');
      for (let index = 0; index < 4; index++) row.append(el('span'));
      register(actions, row);
      watch.append(row);
    }

    const tiles = el('div', 'yp-rule-demo__tiles');
    for (const [key, icon] of WATCH_TILES) {
      const rule = byKey('watch', key);
      if (!rule) continue;
      const tile = el('div', 'yp-rule-demo__tile');
      const head = el('div', 'yp-rule-demo__tile-head');
      const glyph = el('span', 'yp-rule-demo__glyph');
      glyph.append(iconNode(icon, 12));
      head.append(glyph, el('span', 'yp-rule-demo__tag', label(rule)));
      const lines = el('div', 'yp-rule-demo__lines');
      lines.append(el('span'), el('span'));
      tile.append(head, lines);
      register(rule, tile);
      tiles.append(tile);
    }
    watch.append(tiles);
    board.append(watch);
  }

  if (groups.has('header')) buildHeader();
  else if (groups.has('nav')) buildNav();
  else if (groups.has('feed')) buildFeed();
  else if (groups.has('subscriptions')) buildSubscriptions();
  else if (groups.has('search')) buildSearch();
  else if (groups.has('channel')) buildChannel();
  else if (groups.has('watch')) buildWatch();

  function render(section) {
    const enabled = section.enabled === true;
    board.classList.toggle('is-off', !enabled);
    for (const rule of groupRules) {
      const hidden = enabled && getPath(section, ruleId(rule)) === true;
      for (const node of targets.get(ruleId(rule)) || []) node.classList.toggle('is-hidden-rule', hidden);
    }
  }

  function sample(id) {
    for (const nodes of targets.values()) {
      for (const node of nodes) node.classList.remove('is-sample');
    }
    if (!id) return;
    for (const node of targets.get(id) || []) node.classList.add('is-sample');
  }

  // The preview stays in view while the group's long list of switches scrolls
  // underneath it.
  const wrap = el('div', 'yp-rule-demo-wrap');
  if (groups.has('nav')) wrap.classList.add('yp-rule-demo-wrap--nav');
  wrap.append(board);

  ctx.watchDraft((draft) => render(draft[ctx.featureId] ?? {}));
  ctx.watchSample(sample);

  return { node: wrap, render, sample };
}
