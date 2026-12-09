import { t } from '../../i18n/index.js';
import { el } from '../../utils/dom.js';
import { createButton, createHint } from '../settings/controls.js';
import {
  NAME_MAX,
  assignPlaylist,
  collectPlaylists,
  folderItems,
  normalizeFolders,
  slug,
} from './folders.js';

/**
 * Settings → Organize: playlist folders. Folders can be created, renamed and
 * deleted here, and every playlist the guide or the Playlists page currently
 * shows gets one select for its folder. A playlist belongs to one folder at a
 * time, so choosing a folder moves it.
 */

const DELETE_ARM_MS = 4000;

function catalogue(folders) {
  const seen = new Map();
  for (const playlist of collectPlaylists(document)) seen.set(playlist.id, playlist.title);
  for (const folder of folders) {
    for (const id of folder.playlistIds) {
      if (!seen.has(id)) seen.set(id, '');
    }
  }
  return [...seen].map(([id, title]) => ({
    id,
    title: title || t('playlists.folders.unavailable'),
  })).sort((a, b) => a.title.localeCompare(b.title));
}

export function playlistFoldersEditor(ctx) {
  const root = el('div', 'yp-folders');
  const list = el('div', 'yp-folders__list');
  const empty = el('p', 'yp-folders__empty', t('organize.noFolders'));
  const assignments = el('div', 'yp-folders__assignments');

  const current = () => normalizeFolders(ctx.draft.playlists?.folders);
  const write = (state) => ctx.setPath('folders', normalizeFolders(state));

  const newRow = el('div', 'yp-folders__new');
  const input = el('input', 'yp-folders__new-name');
  input.type = 'text';
  input.maxLength = NAME_MAX;
  input.placeholder = t('organize.newFolder');
  input.setAttribute('aria-label', t('organize.newFolder'));
  const create = createButton({
    label: t('organize.createFolder'),
    variant: 'primary',
    onClick: () => {
      const name = input.value.replace(/\s+/gu, ' ').trim().slice(0, NAME_MAX);
      if (!name) {
        input.focus();
        return;
      }
      write({ items: [...folderItems(current()), { id: slug(name), name, playlistIds: [] }] });
      input.value = '';
      repaint(true);
    },
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      create.click();
    }
  });
  newRow.append(input, create);
  root.append(empty, list, assignments, newRow, createHint(t('organize.folderHint')));

  function folderCard(folder) {
    const card = el('section', 'yp-folder-card');
    const head = el('div', 'yp-folder-card__head');

    const name = el('input', 'yp-folder-name');
    name.type = 'text';
    name.value = folder.name;
    name.maxLength = NAME_MAX;
    name.setAttribute('aria-label', t('organize.folderName'));
    name.addEventListener('change', () => {
      const value = name.value.replace(/\s+/gu, ' ').trim().slice(0, NAME_MAX);
      if (!value) {
        name.value = folder.name;
        return;
      }
      name.value = value;
      write({
        items: folderItems(current()).map((entry) =>
          entry.id === folder.id ? { ...entry, name: value } : entry),
      });
    });

    const count = el('span', 'yp-folder-card__count',
      t('organize.folderPlaylistCount', { count: folder.playlistIds.length }));

    let timer = 0;
    const remove = createButton({
      label: t('organize.deleteFolder'),
      variant: 'danger',
      onClick: () => {
        if (!remove.classList.contains('is-armed')) {
          remove.classList.add('is-armed');
          remove.textContent = t('organize.deleteFolderConfirm');
          timer = setTimeout(() => {
            remove.classList.remove('is-armed');
            remove.textContent = t('organize.deleteFolder');
          }, DELETE_ARM_MS);
          return;
        }
        clearTimeout(timer);
        write({ items: folderItems(current()).filter((entry) => entry.id !== folder.id) });
        repaint(true);
      },
    });

    head.append(name, count, remove);
    card.append(head);
    return card;
  }

  function assignmentRow(playlist, folders) {
    const row = el('label', 'yp-folder-assign');
    const title = el('span', 'yp-folder-assign__title', playlist.title);
    const select = el('select', 'yp-folder-assign__select');
    select.setAttribute('aria-label', t('organize.folderFor', { title: playlist.title }));
    const none = el('option', '', t('organize.noFolder'));
    none.value = '';
    select.append(none);
    let selected = '';
    for (const folder of folders) {
      const option = el('option', '', folder.name);
      option.value = folder.id;
      if (folder.playlistIds.includes(playlist.id)) selected = folder.id;
      select.append(option);
    }
    select.value = selected;
    select.addEventListener('change', () => {
      write(assignPlaylist(current(), select.value, playlist.id, Boolean(select.value)));
      repaint(true);
    });
    row.append(title, select);
    return row;
  }

  const signatureOf = (state, playlistList) =>
    `${state.items.map((folder) => `${folder.id}|${folder.name}|${folder.playlistIds.join(',')}`).join('~')}`
    + `#${playlistList.map((playlist) => `${playlist.id}|${playlist.title}`).join('~')}`;
  let painted = '';

  function repaint(force = false) {
    const state = current();
    const playlists = catalogue(state.items);
    const signature = signatureOf(state, playlists);
    if (!force && signature === painted) return;
    painted = signature;
    empty.hidden = state.items.length > 0;
    list.replaceChildren(...state.items.map(folderCard));
    if (!state.items.length) {
      assignments.replaceChildren();
      return;
    }
    if (!playlists.length) {
      assignments.replaceChildren(el('p', 'yp-folders__empty', t('organize.noPlaylists')));
      return;
    }
    assignments.replaceChildren(...playlists.map((playlist) =>
      assignmentRow(playlist, state.items)));
  }

  ctx.watchDraft(() => repaint());
  repaint(true);
  return root;
}
