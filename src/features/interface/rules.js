import { findWatched, findMostRelevant } from './finders.js';

/**
 * Declarative clean-up rules. A rule hides something on YouTube and is
 * toggled by one boolean in settings (`interface[group][key]`).
 *
 * A rule supplies `css` (a selector or a list) — hidden by one generated
 * stylesheet — or `find(root)` for targets that cannot be expressed as a
 * selector (mark matches with `data-yp-hide~="<id>"`).
 *
 * To add a rule: append an entry here and add its label to the locales
 * (`interface.rule.<group>.<key>` plus `<…>Hint` when `hint` is set).
 *
 * @typedef {object} Rule
 * @property {'header'|'nav'|'feed'|'subscriptions'|'search'|'watch'|'channel'|'chrome'} group
 * @property {string} key
 * @property {boolean} [on]      - enabled by default
 * @property {boolean} [hint]    - has a `<label>Hint` locale string
 * @property {boolean} [experimental] - off by default; hint falls back to `interface.experimentalHint`
 * @property {boolean} [masterOnly] - hidden by the sidebar group toggle, never its own switch
 * @property {string[]} [css]
 * @property {(root: ParentNode) => Element[]} [find]
 */

export const GROUPS = ['header', 'nav', 'feed', 'subscriptions', 'search', 'watch', 'channel', 'chrome'];

/**
 * The guide in the order YouTube renders it. Each group is one block in the
 * Sidebar settings: its `section` rule hides the whole block (including the
 * header) when the group switch is on, while `items` are the individual entries.
 * `interfaceTab` and the sidebar preview both read this list, so the toggles
 * and the miniature always keep the real order.
 */
export const NAV_GROUPS = [
  { key: 'main', items: ['home', 'shorts', 'subscriptions'] },
  {
    key: 'you',
    items: ['history', 'playlists', 'watchLater', 'liked', 'downloads'],
    section: 'youSection',
  },
  { key: 'explore', items: ['explore'] },
  {
    key: 'more',
    items: ['premium', 'youtubeMusic', 'youtubeKids', 'storefront'],
    section: 'moreFromYouTube',
  },
  { key: 'footer', items: ['footer'] },
];

export const navGroupTitleKey = (group) => `interface.nav.${group.key}`;
export const navGroupDescKey = (group) => `interface.nav.${group.key}Desc`;

/** Shorts shelves shared by feed rules (Task 8 wires them into the feed Shorts rule). */
export const SHORTS_SELECTORS = [
  'ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])',
  'ytd-reel-shelf-renderer',
  'grid-shelf-view-model:has(a[href^="/shorts/"])',
  'shorts-lockup-view-model:has(a[href^="/shorts/"])',
  'ytd-video-renderer:has(ytd-thumbnail-overlay-time-status-renderer[overlay-style="SHORTS"])',
  'ytd-rich-item-renderer:has(a[href^="/shorts/"])',
];

export const RULES = [
  /* Header: the masthead on every page, left to right. */
  {
    group: 'header',
    key: 'menu',
    hint: true,
    css: ['ytd-masthead #guide-button'],
  },
  {
    // The anchor holds the visual logo; the country code is its sibling and
    // keeps its own switch.
    group: 'header',
    key: 'logo',
    hint: true,
    css: ['ytd-masthead a#logo'],
  },
  {
    group: 'header',
    key: 'country',
    hint: true,
    css: ['ytd-masthead #country-code'],
  },
  {
    group: 'header',
    key: 'search',
    hint: true,
    css: [
      'ytd-masthead yt-searchbox',
      'ytd-masthead ytd-searchbox',
      'ytd-masthead #search-button-narrow',
    ],
  },
  {
    group: 'header',
    key: 'voice',
    hint: true,
    css: ['ytd-masthead #voice-search-button'],
  },
  {
    // New and A/B-tested, so it stays off until asked for.
    group: 'header',
    key: 'ai',
    experimental: true,
    hint: true,
    css: ['ytd-masthead #ai-companion-button'],
  },
  {
    group: 'header',
    key: 'create',
    hint: true,
    css: [
      // Signed in, Create is the plain button-renderer in the right cluster;
      // the signed-out alternative is an anchor to accounts.google.com.
      'ytd-masthead #end #buttons > ytd-button-renderer:not(:has(a[href*="accounts.google.com"]))',
      // Older markup wraps it in a text topbar menu button.
      'ytd-masthead #end #buttons > ytd-topbar-menu-button-renderer:not([has-no-text]):not(:has(#avatar-btn))',
      // Older builds used a dedicated element.
      'ytd-masthead ytd-creator-button-renderer',
    ],
  },
  {
    group: 'header',
    key: 'notifications',
    hint: true,
    css: ['ytd-masthead ytd-notification-topbar-button-renderer'],
  },
  {
    group: 'header',
    key: 'avatar',
    hint: true,
    css: [
      'ytd-masthead #end #buttons > ytd-topbar-menu-button-renderer:has(#avatar-btn)',
      'ytd-masthead #avatar-btn',
    ],
  },
  {
    group: 'feed',
    key: 'shorts',
    on: true,
    hint: true,
    css: SHORTS_SELECTORS,
  },
  {
    group: 'feed',
    key: 'posts',
    hint: true,
    css: [
      'ytd-browse[page-subtype="home"] ytd-rich-section-renderer:has(ytd-post-renderer)',
      'ytd-browse[page-subtype="home"] ytd-rich-item-renderer:has(ytd-post-renderer)',
    ],
  },
  {
    group: 'feed',
    key: 'live',
    hint: true,
    css: [
      'ytd-browse[page-subtype="home"] ytd-rich-item-renderer:has(ytd-thumbnail-overlay-time-status-renderer[overlay-style="LIVE"])',
    ],
  },
  {
    group: 'feed',
    key: 'upcoming',
    hint: true,
    css: [
      'ytd-browse[page-subtype="home"] ytd-rich-item-renderer:has(ytd-thumbnail-overlay-time-status-renderer[overlay-style="UPCOMING"])',
    ],
  },
  {
    group: 'feed',
    key: 'watched',
    hint: true,
    find: (root) => {
      const page = root.querySelector?.('ytd-browse[page-subtype="home"]');
      return page ? findWatched(page) : [];
    },
  },
  {
    group: 'feed',
    key: 'mixes',
    hint: true,
    css: [
      'ytd-browse[page-subtype="home"] ytd-rich-item-renderer:has(a[href*="start_radio=1"])',
      'ytd-browse[page-subtype="home"] ytd-radio-renderer',
    ],
  },
  {
    group: 'feed',
    key: 'chips',
    hint: true,
    css: ['ytd-feed-filter-chip-bar-renderer'],
  },
  {
    group: 'nav',
    key: 'home',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href="/"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/"])',
    ],
  },
  {
    group: 'nav',
    key: 'shorts',
    on: true,
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a[href="/shorts"], a[href^="/shorts/"])',
      'ytd-guide-entry-renderer:has(a#endpoint[title="Shorts"]:not([href]))',
      'ytd-mini-guide-entry-renderer:has(a[href="/shorts"], a[href^="/shorts/"])',
    ],
  },
  {
    group: 'nav',
    key: 'subscriptions',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href="/feed/subscriptions"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/feed/subscriptions"])',
    ],
  },
  {
    group: 'nav',
    key: 'history',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href="/feed/history"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/feed/history"])',
    ],
  },
  {
    group: 'nav',
    key: 'playlists',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href="/feed/playlists"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/feed/playlists"])',
    ],
  },
  {
    group: 'nav',
    key: 'watchLater',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href*="list=WL"])',
      'ytd-mini-guide-entry-renderer:has(a[href*="list=WL"])',
    ],
  },
  {
    group: 'nav',
    key: 'liked',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href*="list=LL"])',
      'ytd-mini-guide-entry-renderer:has(a[href*="list=LL"])',
    ],
  },
  {
    group: 'nav',
    key: 'downloads',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href="/feed/downloads"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/feed/downloads"])',
    ],
  },
  {
    // Whole "You" block, toggled by the group switch. The individual rules
    // above hide the entries; this one also removes the section header.
    group: 'nav',
    key: 'youSection',
    masterOnly: true,
    css: [
      'ytd-guide-section-renderer:has(a#endpoint[href="/feed/history"])',
      'ytd-guide-section-renderer:has(a#endpoint[href="/feed/playlists"])',
      'ytd-guide-section-renderer:has(a#endpoint[href*="list=WL"])',
      'ytd-guide-section-renderer:has(a#endpoint[href*="list=LL"])',
      'ytd-guide-section-renderer:has(a#endpoint[href="/feed/downloads"])',
    ],
  },
  {
    group: 'nav',
    key: 'explore',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href="/feed/explore"])',
      'ytd-guide-entry-renderer:has(a#endpoint[href="/feed/trending"])',
      'ytd-guide-entry-renderer:has(a#endpoint[href="/feed/music"])',
      'ytd-guide-entry-renderer:has(a#endpoint[href="/feed/shopping"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/feed/explore"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/feed/trending"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/feed/music"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/feed/shopping"])',
    ],
  },
  {
    group: 'nav',
    key: 'premium',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href="/premium"])',
      'ytd-mini-guide-entry-renderer:has(a[href="/premium"])',
    ],
  },
  {
    group: 'nav',
    key: 'youtubeMusic',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href^="https://music.youtube.com"])',
      'ytd-mini-guide-entry-renderer:has(a[href^="https://music.youtube.com"])',
    ],
  },
  {
    group: 'nav',
    key: 'youtubeKids',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href^="https://www.youtubekids.com"])',
      'ytd-mini-guide-entry-renderer:has(a[href^="https://www.youtubekids.com"])',
    ],
  },
  {
    group: 'nav',
    key: 'storefront',
    hint: true,
    css: [
      'ytd-guide-entry-renderer:has(a#endpoint[href^="/feed/storefront"])',
      'ytd-mini-guide-entry-renderer:has(a[href^="/feed/storefront"])',
    ],
  },
  {
    // Whole "More from YouTube" block, toggled by the group switch.
    group: 'nav',
    key: 'moreFromYouTube',
    masterOnly: true,
    css: [
      'ytd-guide-section-renderer:has(a#endpoint[href="/premium"])',
      'ytd-guide-section-renderer:has(a#endpoint[href^="https://music.youtube.com"])',
      'ytd-guide-section-renderer:has(a#endpoint[href^="https://www.youtubekids.com"])',
      'ytd-guide-section-renderer:has(a#endpoint[href^="/feed/storefront"])',
    ],
  },
  {
    group: 'nav',
    key: 'footer',
    hint: true,
    css: ['ytd-guide-renderer #footer'],
  },
  {
    group: 'subscriptions',
    key: 'mostRelevant',
    experimental: true,
    hint: true,
    find: (root) => {
      const page = root.querySelector?.('ytd-browse[page-subtype="subscriptions"]');
      return page ? findMostRelevant(page) : [];
    },
  },
  {
    group: 'subscriptions',
    key: 'watched',
    hint: true,
    find: (root) => {
      const page = root.querySelector?.('ytd-browse[page-subtype="subscriptions"]');
      return page ? findWatched(page) : [];
    },
  },
  {
    group: 'subscriptions',
    key: 'live',
    hint: true,
    css: [
      'ytd-browse[page-subtype="subscriptions"] ytd-rich-item-renderer:has(ytd-thumbnail-overlay-time-status-renderer[overlay-style="LIVE"])',
    ],
  },
  {
    group: 'subscriptions',
    key: 'upcoming',
    hint: true,
    css: [
      'ytd-browse[page-subtype="subscriptions"] ytd-rich-item-renderer:has(ytd-thumbnail-overlay-time-status-renderer[overlay-style="UPCOMING"])',
    ],
  },
  {
    group: 'subscriptions',
    key: 'mixes',
    hint: true,
    css: [
      'ytd-browse[page-subtype="subscriptions"] ytd-rich-item-renderer:has(a[href*="start_radio=1"])',
      'ytd-browse[page-subtype="subscriptions"] ytd-radio-renderer',
    ],
  },
  {
    group: 'search',
    key: 'shelves',
    hint: true,
    css: ['ytd-search ytd-shelf-renderer', 'ytd-search ytd-horizontal-card-list-renderer'],
  },
  {
    group: 'search',
    key: 'watched',
    hint: true,
    find: (root) => {
      const page = root.querySelector?.('ytd-search');
      return page ? findWatched(page) : [];
    },
  },
  {
    group: 'search',
    key: 'live',
    hint: true,
    css: [
      'ytd-search ytd-video-renderer:has(ytd-thumbnail-overlay-time-status-renderer[overlay-style="LIVE"])',
    ],
  },
  {
    group: 'search',
    key: 'upcoming',
    hint: true,
    css: [
      'ytd-search ytd-video-renderer:has(ytd-thumbnail-overlay-time-status-renderer[overlay-style="UPCOMING"])',
    ],
  },
  { group: 'watch', key: 'related', hint: true, css: ['#secondary-inner #related'] },
  { group: 'watch', key: 'comments', hint: true, css: ['ytd-comments#comments'] },
  { group: 'watch', key: 'chat', hint: true, css: ['#chat-container'] },
  {
    group: 'watch',
    key: 'merch',
    hint: true,
    css: ['#donation-shelf', 'ytd-merch-shelf-renderer', 'ytd-product-list'],
  },
  {
    group: 'watch',
    key: 'playlist',
    hint: true,
    css: ['ytd-playlist-panel-renderer', '#playlist'],
  },
  {
    group: 'watch',
    key: 'description',
    hint: true,
    css: [
      '#description-inline-expander',
      'ytd-text-inline-expander#description',
      'ytd-watch-metadata #description',
    ],
  },
  {
    group: 'watch',
    key: 'actions',
    hint: true,
    css: ['ytd-watch-metadata #actions', '#actions-inner'],
  },
  {
    group: 'watch',
    key: 'transcript',
    hint: true,
    css: ['ytd-transcript-renderer', '#panels ytd-transcript-renderer'],
  },
  {
    group: 'channel',
    key: 'shortsTab',
    experimental: true,
    hint: true,
    css: [
      'yt-tab-shape[tab-title="Shorts"]',
      'tp-yt-paper-tab:has(.tab-title[title="Shorts"])',
    ],
  },
  {
    group: 'channel',
    key: 'posts',
    hint: true,
    css: [
      'ytd-browse[page-subtype="channels"] ytd-rich-section-renderer:has(ytd-post-renderer)',
      'ytd-backstage-post-thread-renderer',
    ],
  },
  {
    group: 'channel',
    key: 'trailer',
    hint: true,
    css: ['ytd-channel-video-player-renderer', '#channel-trailer'],
  },
  {
    group: 'channel',
    key: 'live',
    hint: true,
    css: [
      'ytd-browse[page-subtype="channels"] ytd-rich-item-renderer:has([overlay-style="LIVE"])',
    ],
  },
  {
    group: 'channel',
    key: 'upcoming',
    hint: true,
    css: [
      'ytd-browse[page-subtype="channels"] ytd-rich-item-renderer:has([overlay-style="UPCOMING"])',
    ],
  },
  { group: 'chrome', key: 'endCards', hint: true, css: ['.html5-endscreen'] },
  { group: 'chrome', key: 'cards', hint: true, css: ['.ytp-cards-teaser', '.ytp-cards-button'] },
  { group: 'chrome', key: 'pauseOverlay', hint: true, css: ['.ytp-pause-overlay'] },
];

export function ruleId(rule) {
  return `${rule.group}.${rule.key}`;
}

export function ruleLabelKey(rule) {
  return `interface.rule.${rule.group}.${rule.key}`;
}
