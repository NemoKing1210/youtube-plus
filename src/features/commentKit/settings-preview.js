import { THEME_ATTR } from '../../core/constants.js';
import { t } from '../../i18n/index.js';
import { iconNode } from '../../ui/icons.js';
import { el } from '../../utils/dom.js';
import { likeAccentLevel } from './like-accent.js';

/**
 * A miniature watch page that shows what the Comments settings do.
 *
 * It is built from plain spans and divs (never buttons or inputs): the board is
 * `aria-hidden`, decorative, and must not look interactive. `update(settings)`
 * redraws it from the draft on every edit, and `sample(id)` lights up the part
 * of the board a hovered or focused control affects. The panel owns the board
 * for one rendered tab, so no listeners or timers outlive it.
 *
 * Layout: a mini player (comment cards, heatmap markers) next to a mini
 * Comments panel (tabs, search, rows, loading footer). Narrow rails wrap the
 * panel below the player through normal flex wrapping.
 */

const SAMPLES = [
  { author: 'Alex', time: '2:14', likes: '1.2K', likeCount: 1200 },
  { author: 'Mika', time: '5:40', likes: '860', likeCount: 860 },
  { author: 'Jo', time: '8:02', likes: '94', likeCount: 94 },
  { author: 'Nina', time: '11:37', likes: '31', likeCount: 31 },
];

const SAMPLE_MAX_LIKES = Math.max(...SAMPLES.map(({ likeCount }) => likeCount));

/** Percent positions of the heatmap markers on the demo progress bar. */
const MARKERS = [8, 18, 27, 42, 63, 74, 88];

const TABS = [
  ['comments', 'commentKit.searchTab'],
  ['timed', 'commentKit.timedTab'],
  ['transcript', 'commentKit.transcript'],
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function avatar(author) {
  const node = el('span', 'yp-ck-demo__avatar', Array.from(author)[0] || '');
  return node;
}

function stamp(text) {
  return el('span', 'yp-ck-demo__stamp', text);
}

/** Mirror the row accent in the miniature list while the switch is on. */
function accentLikes(node, sample, settings) {
  const level = settings.likeAccent === true
    ? likeAccentLevel(sample.likeCount, SAMPLE_MAX_LIKES) : 0;
  if (level > 0) {
    node.classList.add('is-accented');
    node.style.setProperty('--yp-ck-demo-like-level', level.toFixed(3));
  }
  return node;
}

export function createCommentsPreview(ctx) {
  const board = el('div', 'yp-ck-demo yp-tab-demo');
  board.setAttribute('aria-hidden', 'true');

  /* Player ------------------------------------------------------------ */

  const player = el('div', 'yp-ck-demo__player');
  player.append(el('div', 'yp-ck-demo__screen'));

  const cards = el('div', 'yp-ck-demo__cards');
  player.append(cards);

  const controls = el('div', 'yp-ck-demo__controls');
  const play = el('span', 'yp-ck-demo__play');
  play.append(iconNode('play', 12));
  const track = el('span', 'yp-ck-demo__track');
  const fill = el('span', 'yp-ck-demo__fill');
  fill.style.inlineSize = '42%';
  const markers = el('span', 'yp-ck-demo__markers');
  for (const percent of MARKERS) {
    const marker = el('span');
    marker.style.insetInlineStart = `${percent}%`;
    markers.append(marker);
  }
  const knob = el('span', 'yp-ck-demo__knob');
  knob.style.insetInlineStart = '42%';
  track.append(fill, markers, knob);
  const clock = el('span', 'yp-ck-demo__time', '2:14 / 12:08');
  controls.append(play, track, clock);
  player.append(controls);

  /* Panel ------------------------------------------------------------- */

  const panel = el('div', 'yp-ck-demo__panel');

  const head = el('div', 'yp-ck-demo__panel-head');
  head.append(el('strong', '', t('commentKit.comments')));
  const cacheChip = el('span', 'yp-ck-demo__chip');
  cacheChip.title = t('commentKit.cacheHint');
  cacheChip.append(iconNode('clock', 11), el('span', '', t('commentKit.previewCacheChip')));
  head.append(cacheChip);

  const tabs = el('div', 'yp-ck-demo__tabs');
  const tabNodes = new Map();
  for (const [id, key] of TABS) {
    const tab = el('span', 'yp-ck-demo__tab', t(key));
    tabNodes.set(id, tab);
    tabs.append(tab);
  }

  const search = el('div', 'yp-ck-demo__search');
  search.append(iconNode('search', 12), el('span', '', t('commentKit.search')));

  const list = el('div', 'yp-ck-demo__list');

  const foot = el('div', 'yp-ck-demo__foot');
  const footStatus = el('span');
  const footPage = el('span', '', t('commentKit.page', { page: 1, pages: 20 }));
  foot.append(footStatus, footPage);

  const off = el('span', 'yp-ck-demo__off', t('commentKit.previewOff'));

  panel.append(head, tabs, search, list, foot, off);

  const stage = el('div', 'yp-ck-demo__stage');
  stage.append(player, panel);
  board.append(stage);

  /* Rows -------------------------------------------------------------- */

  function textRow(sample, { timestamp = false, reply = false, future = false, textKey } = {}) {
    const row = el('div', `yp-ck-demo__row${reply ? ' is-reply' : ''}${future ? ' is-future' : ''}`);
    row.append(avatar(reply ? 'Jo' : sample.author));
    const body = el('div', 'yp-ck-demo__row-body');
    const meta = el('div', 'yp-ck-demo__row-meta');
    if (timestamp) meta.append(stamp(sample.time));
    meta.append(el('strong', '', reply ? 'Jo' : sample.author));
    if (!timestamp) meta.append(el('span', '', sample.time));
    if (future) meta.append(el('span', 'yp-ck-demo__future', t('commentKit.previewFuture')));
    const text = t(textKey || (reply ? 'commentKit.previewReply' : 'commentKit.previewComment2'));
    const actions = el('div', 'yp-ck-demo__row-actions');
    if (!reply) {
      const likes = accentLikes(el('span', 'yp-ck-demo__likes'), sample, current);
      likes.append(iconNode('thumbUp', 10), el('span', '', sample.likes));
      actions.append(likes);
      const replies = el('span');
      replies.append(iconNode('chat', 10), el('span', '', '3'));
      actions.append(replies);
    }
    body.append(meta, el('p', 'yp-ck-demo__row-text', text));
    if (actions.childElementCount) body.append(actions);
    row.append(body);
    return row;
  }

  function commentRows(count, includeReplies) {
    const rows = [];
    for (let index = 0; index < count; index++) {
      const sample = SAMPLES[index % SAMPLES.length];
      rows.push(textRow(sample, {
        textKey: index === 0 ? 'commentKit.previewComment1' : 'commentKit.previewComment2',
      }));
      if (includeReplies && index === 0) rows.push(textRow(sample, { reply: true }));
    }
    return rows;
  }

  function timedRows(count, hideFuture) {
    return SAMPLES.slice(0, count).map((sample, index) => {
      const future = index > 0;
      if (future && hideFuture) return null;
      return textRow(sample, {
        timestamp: true,
        future,
        textKey: index % 2 === 0 ? 'commentKit.previewComment1' : 'commentKit.previewComment2',
      });
    }).filter(Boolean);
  }

  function transcriptRows(count) {
    return SAMPLES.slice(0, count).map((sample, index) => textRow(sample, {
      timestamp: true,
      textKey: index % 2 === 0 ? 'commentKit.previewComment2' : 'commentKit.previewComment1',
    }));
  }

  /* State and update -------------------------------------------------- */

  let current = {};

  function cardNode(sample, settings, index) {
    const card = el('div', 'yp-ck-demo__card');
    card.append(avatar(sample.author));
    const body = el('div', 'yp-ck-demo__card-body');
    const meta = el('div', 'yp-ck-demo__card-meta');
    meta.append(stamp(sample.time), el('strong', '', sample.author));
    body.append(meta, el('p', 'yp-ck-demo__card-text', t(index === 0
      ? 'commentKit.previewComment1'
      : 'commentKit.previewComment2')));
    const likes = accentLikes(el('span', 'yp-ck-demo__card-likes'), sample, settings);
    likes.append(iconNode('thumbUp', 10), el('span', '', sample.likes));
    body.append(likes);
    card.append(body);
    if (index === 0) {
      const life = el('span', 'yp-ck-demo__card-life');
      life.style.setProperty('--demo-life', `${settings.timedDuration}s`);
      card.append(life);
    }
    return card;
  }

  function resolveTheme(theme) {
    if (theme === 'light' || theme === 'dark') return theme;
    return document.documentElement?.getAttribute(THEME_ATTR) === 'light' ? 'light' : 'dark';
  }

  function render(settings) {
    current = settings;
    const limit = clamp(Number(settings.timedLimit) || 1, 1, 4);
    const duration = clamp(Number(settings.timedDuration) || 5, 2, 20);
    const pageSize = clamp(Math.trunc(Number(settings.pageSize)) || 0, 0, 200);
    // More results per page shows more rows; 0 (no pagination) shows them all.
    const rows = pageSize > 0 ? clamp(Math.round(pageSize / 50), 1, 4) : SAMPLES.length;
    footPage.hidden = pageSize === 0;
    const enabled = settings.enabled === true;

    board.dataset.theme = resolveTheme(settings.theme);
    board.classList.toggle('is-off', !enabled);

    // Player cards. An off switch keeps a faint ghost so the preview still
    // shows where the cards would appear.
    cards.dataset.pos = settings.timedPosition || 'top-right';
    cards.classList.toggle('is-dim', settings.timedOverlay !== true);
    // Rest opacity is a filter so the demo's own stack dimming still compounds.
    const opacity = clamp(Number(settings.timedOpacity) || 100, 20, 100);
    cards.style.setProperty('--yp-ck-demo-opacity', String(opacity / 100));
    // Four full cards do not fit a miniature player, so three or more show
    // their header only: the stack depth is what the setting is about.
    cards.classList.toggle('is-compact', limit >= 3);
    const minLikes = Math.max(0, Math.trunc(Number(settings.timedMinLikes)) || 0);
    cards.replaceChildren(...SAMPLES.slice(0, limit)
      .filter((sample) => minLikes === 0 || sample.likeCount >= minLikes)
      .map((sample, index) => cardNode(sample, { ...settings, timedDuration: duration }, index)));
    if (settings.timedAnimation === true && enabled) cards.dataset.animate = '';
    else delete cards.dataset.animate;
    markers.classList.toggle('is-dim', settings.heatmap !== true);
    const markerLimit = clamp(Math.trunc(Number(settings.heatmapLimit)) || 0, 0, 100);
    [...markers.children].forEach((marker, index) => {
      marker.hidden = markerLimit > 0 && index >= markerLimit;
    });

    // Panel state.
    const height = settings.heightMode === 'manual' && settings.pinned !== true
      ? `${Math.round(120 + ((clamp(Number(settings.panelHeight) || 560, 280, 1200) - 280) / 920) * 80)}px`
      : '';
    panel.style.height = height;
    cacheChip.classList.toggle('is-dim', settings.cache !== true);

    // Tabs and list.
    const requested = settings.defaultTab || 'comments';
    const active = requested === 'transcript' && settings.transcripts !== true ? 'comments' : requested;
    for (const [id, tab] of tabNodes) {
      tab.classList.toggle('is-active', id === active);
      if (id === 'transcript') tab.hidden = settings.transcripts !== true;
    }
    search.hidden = active !== 'comments';
    footStatus.textContent = Number(settings.loadTarget) > 0
      ? t('commentKit.loadedCount', { count: settings.loadTarget })
      : t('commentKit.previewManual');
    if (active === 'timed') list.replaceChildren(...timedRows(rows, settings.hideFutureTimedComments === true));
    else if (active === 'transcript') list.replaceChildren(...transcriptRows(rows));
    else list.replaceChildren(...commentRows(rows, settings.includeReplies === true));
  }

  /* Hover samples ----------------------------------------------------- */

  /** Parts of the board a control explains, keyed by its `sampleId`. */
  const targets = {
    enabled: [panel],
    openByDefault: [panel],
    pinned: [panel],
    theme: [panel],
    heightMode: [panel],
    panelHeight: [panel],
    defaultTab: [tabs],
    pageSize: [list],
    loadTarget: [foot],
    source: [panel],
    cache: [cacheChip],
    includeReplies: [list],
    likeAccent: [list],
    hideFutureTimedComments: [list],
    timestampLimit: [list],
    timestampSort: [list],
    heatmap: [markers],
    heatmapLimit: [markers],
    timedOverlay: [cards],
    timedPosition: [cards],
    timedDuration: [cards],
    timedLimit: [cards],
    timedMinLikes: [cards],
    timedOpacity: [cards],
    timedKeepOnHover: [cards],
    timedAnimation: [cards],
    timedHideFullscreen: [cards],
    transcripts: [tabs],
  };

  function replayCards() {
    if (current.timedAnimation !== true) return;
    delete cards.dataset.animate;
    void cards.offsetWidth;
    cards.dataset.animate = '';
  }

  function sample(id) {
    for (const nodes of Object.values(targets)) {
      for (const node of nodes) node.classList.remove('is-sample');
    }
    if (!id) {
      delete board.dataset.sample;
      return;
    }
    board.dataset.sample = id;
    for (const node of targets[id] || []) node.classList.add('is-sample');
    if (id.startsWith('timed')) replayCards();
  }

  // "Match YouTube" resolves the page theme when the draft changes. The
  // watcher re-reads it on every edit, and a theme flip while the rail is open
  // is repainted by the same subscription via `watchTheme`.
  ctx.watchDraft((draft) => render(draft[ctx.featureId] ?? {}));
  ctx.watchSample(sample);
  ctx.watchTheme?.(() => render(current));

  return { node: board, render, sample };
}
