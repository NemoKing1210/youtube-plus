import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { createButton, createHint } from '../settings/controls.js';
import { collectChannels } from '../channels/collect.js';
import {
  GROUP_COLORS,
  NAME_MAX,
  channelKey,
  groupItems,
  normalizeGroups,
  sameChannel,
  slug,
  toggleChannel,
} from './groups.js';
import { collectCardChannels } from './identity.js';
import { playlistFoldersEditor } from '../playlists/folders-editor.js';
import { groupFeedPanel } from './group-feed-panel.js';
import { organizeFeedControls } from './settings.js';

/**
 * Settings → Organize: create, rename, recolour and delete groups, and assign
 * channels to them. Channels come from the groups themselves plus whatever
 * the current page renders (the channels page or the subscriptions feed), so
 * the editor works without a network request.
 */

const DELETE_ARM_MS = 4000;

const channelLabel = (channel) => channel.name || channel.handle || channel.id;

function discoverChannels(items) {
  const map = new Map();
  const add = (channel) => {
    const key = channelKey(channel);
    if (!key) return;
    const known = map.get(key);
    if (!known) {
      map.set(key, {
        id: String(channel.id ?? '').trim(),
        handle: String(channel.handle ?? '').trim(),
        name: String(channel.name ?? '').trim(),
      });
    } else if (!known.name && channel.name) {
      known.name = String(channel.name).trim();
    }
  };
  for (const group of items) {
    for (const channel of group.channels) add(channel);
  }
  for (const channel of collectCardChannels(document)) add(channel);
  for (const channel of collectChannels(document)) add(channel);
  return [...map.values()].sort((a, b) => channelLabel(a).localeCompare(channelLabel(b)));
}

function groupCard(ctx, group, write, repaint) {
  const card = el('section', 'yp-group-card');
  const head = el('div', 'yp-group-card__head');

  const color = el('input', 'yp-group-color');
  color.type = 'color';
  color.value = group.color;
  color.setAttribute('aria-label', t('organize.color'));
  color.addEventListener('change', () => {
    const items = groupItems(ctx.draft.organize?.groups).map((entry) =>
      entry.id === group.id ? { ...entry, color: color.value } : entry);
    write(items);
  });

  const name = el('input', 'yp-group-name');
  name.type = 'text';
  name.value = group.name;
  name.maxLength = NAME_MAX;
  name.setAttribute('aria-label', t('organize.name'));
  name.addEventListener('change', () => {
    const value = name.value.replace(/\s+/gu, ' ').trim().slice(0, NAME_MAX);
    if (!value) {
      name.value = group.name;
      return;
    }
    name.value = value;
    const items = groupItems(ctx.draft.organize?.groups).map((entry) =>
      entry.id === group.id ? { ...entry, name: value } : entry);
    write(items);
  });

  const count = el('span', 'yp-group-card__count', t('organize.channelCount', {
    count: group.channels.length,
  }));

  let timer = 0;
  const remove = createButton({
    label: t('organize.delete'),
    variant: 'danger',
    onClick: () => {
      if (!remove.classList.contains('is-armed')) {
        remove.classList.add('is-armed');
        remove.textContent = t('organize.deleteConfirm');
        timer = setTimeout(() => {
          remove.classList.remove('is-armed');
          remove.textContent = t('organize.delete');
        }, DELETE_ARM_MS);
        return;
      }
      clearTimeout(timer);
      const items = groupItems(ctx.draft.organize?.groups).filter((entry) => entry.id !== group.id);
      write(items);
      repaint();
    },
  });

  head.append(color, name, count, remove);

  const details = el('details', 'yp-group-channels');
  details.append(el('summary', 'yp-group-channels__summary', t('organize.channels')));

  const search = el('input', 'yp-group-search');
  search.type = 'search';
  search.autocomplete = 'off';
  search.spellcheck = false;
  search.placeholder = t('organize.searchChannels');
  search.setAttribute('aria-label', t('organize.searchChannels'));

  const list = el('div', 'yp-group-channel-list');
  const candidates = discoverChannels(groupItems(ctx.draft.organize?.groups));
  if (!candidates.length) {
    list.append(el('p', 'yp-group-channel-empty', t('organize.noChannels')));
  }
  for (const channel of candidates) {
    const row = el('label', 'yp-group-channel');
    const input = el('input');
    input.type = 'checkbox';
    input.checked = group.channels.some((entry) => sameChannel(entry, channel));
    input.addEventListener('change', () => {
      const items = groupItems(ctx.draft.organize?.groups).map((entry) =>
        entry.id === group.id ? toggleChannel(entry, channel, input.checked) : entry);
      write(items);
      const updated = groupItems(ctx.draft.organize?.groups).find((entry) => entry.id === group.id);
      count.textContent = t('organize.channelCount', { count: updated?.channels.length ?? 0 });
    });
    row.append(input, el('span', 'yp-group-channel__name', channelLabel(channel)),
      el('span', 'yp-group-channel__id', channel.handle || channel.id));
    row.dataset.search = `${channelLabel(channel)} ${channel.handle} ${channel.id}`.toLowerCase();
    list.append(row);
  }
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    for (const row of list.querySelectorAll('.yp-group-channel')) {
      row.hidden = Boolean(query) && !row.dataset.search.includes(query);
    }
  });

  details.append(search, list);
  card.append(head, details);
  return card;
}

function groupsEditor(ctx) {
  const root = el('div', 'yp-groups');
  const list = el('div', 'yp-groups__list');
  const empty = el('p', 'yp-groups__empty', t('organize.noGroups'));

  const current = () => normalizeGroups(ctx.draft.organize?.groups);
  const write = (items) => ctx.setPath('groups', normalizeGroups({ items }));

  const newRow = el('div', 'yp-groups__new');
  const input = el('input', 'yp-groups__new-name');
  input.type = 'text';
  input.maxLength = NAME_MAX;
  input.placeholder = t('organize.newPlaceholder');
  input.setAttribute('aria-label', t('organize.newPlaceholder'));
  const create = createButton({
    label: t('organize.create'),
    variant: 'primary',
    onClick: () => {
      const name = input.value.replace(/\s+/gu, ' ').trim().slice(0, NAME_MAX);
      if (!name) {
        input.focus();
        return;
      }
      const items = groupItems(ctx.draft.organize?.groups);
      write([...items, {
        id: slug(name),
        name,
        color: GROUP_COLORS[items.length % GROUP_COLORS.length],
        channels: [],
      }]);
      input.value = '';
    },
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      create.click();
    }
  });
  newRow.append(input, create);
  root.append(empty, list, newRow, createHint(t('organize.nameHint')));

  const signatureOf = (items) =>
    items.map((group) => `${group.id}|${group.name}|${group.color}`).join('~');
  let painted = '';

  function repaint(force = false) {
    const items = groupItems(ctx.draft.organize?.groups);
    const signature = signatureOf(items);
    if (!force && signature === painted) return;
    painted = signature;
    empty.hidden = items.length > 0;
    list.replaceChildren(...items.map((group) => groupCard(ctx, group, write, repaint)));
  }

  ctx.watchDraft(() => repaint());
  repaint(true);
  return root;
}

export function organizeTab() {
  return {
    id: 'organize',
    titleKey: 'organize.title',
    icon: 'grid',
    sections: [
      {
        titleKey: 'organize.groupsTitle',
        descKey: 'organize.groupsDesc',
        open: true,
        collapsible: true,
        controls: [{ type: 'custom', render: groupsEditor }],
      },
      {
        titleKey: 'organize.feedTitle',
        descKey: 'organize.feedDesc',
        collapsible: true,
        controls: [
          ...organizeFeedControls(),
          {
            type: 'custom',
            render: groupFeedPanel,
            showIf: (section) => section.groupFeed === true,
          },
          { type: 'hint', textKey: 'organize.feed.privacy' },
        ],
      },
      {
        titleKey: 'organize.playlistsTitle',
        descKey: 'organize.playlistsDesc',
        collapsible: true,
        controls: [
          { type: 'custom', featureId: 'playlists', render: playlistFoldersEditor },
        ],
      },
    ],
  };
}
