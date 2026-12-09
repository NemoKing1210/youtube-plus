import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { createButton } from '../settings/controls.js';
import { loadGroupFeed } from './feed-service.js';
import { groupItems } from './groups.js';

/**
 * Settings → Organize → Group feed: one "Load latest videos" button per group.
 * Requests happen only on that click (opt-in, anonymous) and the per-channel
 * cache answers a second click inside the TTL without a request.
 */

const DELETE_NONE = '';

function formatDate(at) {
  if (!Number.isFinite(at) || at <= 0) return '';
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(at));
  } catch {
    return new Date(at).toISOString().slice(0, 10);
  }
}

function videoRow(video) {
  const link = el('a', 'yp-group-feed__item');
  link.href = `/watch?v=${encodeURIComponent(video.id)}`;
  const thumb = el('img', 'yp-group-feed__thumb');
  thumb.src = `https://i.ytimg.com/vi/${encodeURIComponent(video.id)}/mqdefault.jpg`;
  thumb.alt = '';
  thumb.loading = 'lazy';
  thumb.decoding = 'async';
  const text = el('div', 'yp-group-feed__text');
  const meta = [video.channel, formatDate(Number(video.at) || Date.parse(video.published ?? ''))]
    .filter(Boolean)
    .join(' · ');
  text.append(
    el('span', 'yp-group-feed__title', video.title || video.id),
    el('span', 'yp-group-feed__meta', meta),
  );
  link.append(thumb, text);
  return link;
}

function groupRow(ctx, group) {
  const card = el('section', 'yp-group-feed__group');
  const head = el('div', 'yp-group-feed__group-head');
  head.append(
    el('span', 'yp-group-feed__name', group.name),
    el('span', 'yp-group-feed__count', t('organize.channelCount', { count: group.channels.length })),
  );

  const status = el('p', 'yp-group-feed__status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const results = el('div', 'yp-group-feed__results');

  let running = false;
  const load = createButton({
    label: t('organize.feed.load'),
    variant: 'primary',
    onClick: async () => {
      if (running) return;
      running = true;
      load.disabled = true;
      status.textContent = t('organize.feed.loading');
      status.dataset.state = 'loading';
      results.replaceChildren();
      try {
        const settings = { ...(ctx.draft.organize ?? {}), groupFeed: true };
        const result = await loadGroupFeed(group, { settings });
        if (!result.videos.length) {
          status.textContent = result.failed >= result.channels && result.channels > 0
            ? t('organize.feed.error')
            : t('organize.feed.empty');
          status.dataset.state = result.failed >= result.channels && result.channels > 0 ? 'error' : 'empty';
          return;
        }
        status.textContent = t('organize.feed.summary', {
          count: result.videos.length,
          channels: result.channels,
        });
        status.dataset.state = result.failed ? 'partial' : 'ready';
        results.replaceChildren(...result.videos.map(videoRow));
      } catch {
        status.textContent = t('organize.feed.error');
        status.dataset.state = 'error';
      } finally {
        running = false;
        load.disabled = false;
      }
    },
  });

  head.append(load);
  card.append(head, status, results);
  return card;
}

export function groupFeedPanel(ctx) {
  const root = el('div', 'yp-group-feed');
  const list = el('div', 'yp-group-feed__groups');
  const empty = el('p', 'yp-group-feed__empty', t('organize.noGroups'));
  root.append(empty, list);

  const signatureOf = (items) => items
    .map((group) => `${group.id}|${group.name}|${group.channels.length}|${group.color}`)
    .join('~');
  let painted = DELETE_NONE;

  function repaint(force = false) {
    const items = groupItems(ctx.draft.organize?.groups);
    const signature = signatureOf(items);
    if (!force && signature === painted) return;
    painted = signature;
    empty.hidden = items.length > 0;
    list.replaceChildren(...items.map((group) => groupRow(ctx, group)));
  }

  ctx.watchDraft?.(() => repaint());
  repaint(true);
  return root;
}
