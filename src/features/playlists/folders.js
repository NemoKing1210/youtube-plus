/**
 * Local playlist folders: a mapping from YouTube playlist ids to named
 * folders. The playlists themselves are never touched; a playlist belongs to
 * at most one folder, and an id that YouTube no longer returns stays stored
 * until the user removes it.
 */

export const FOLDERS_VERSION = 1;
export const MAX_FOLDERS = 100;
export const MAX_ENTRIES = 5000;
export const NAME_MAX = 40;

export function slug(name) {
  const base = String(name ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 40);
  return base || 'folder';
}

const cleanName = (value) =>
  String(value ?? '').replace(/\s+/gu, ' ').trim().slice(0, NAME_MAX);

const cleanPlaylistId = (value) => String(value ?? '').trim().slice(0, 64);

/** The opt-in hide marks native rows; the sheet is the only thing that hides. */
export const GROUPED_ATTR = 'data-yp-grouped';

export function buildFoldersCss() {
  return `[${GROUPED_ATTR}="1"]{display:none!important}`;
}

/** The `list` parameter of a playlist or watch URL, or ''. */
export function playlistIdFromHref(href) {
  if (!href) return '';
  try {
    return new URL(href, 'https://www.youtube.com').searchParams.get('list')?.trim() ?? '';
  } catch {
    return '';
  }
}

export function folderItems(state) {
  return Array.isArray(state?.items) ? state.items : [];
}

export function folderOf(state, playlistId) {
  const id = cleanPlaylistId(playlistId);
  if (!id) return null;
  return folderItems(state).find((folder) => folder.playlistIds.includes(id)) ?? null;
}

/**
 * Validate an imported/stored blob: names are trimmed and capped, ids and
 * playlist entries are de-duplicated (first folder wins), and both counts are
 * bounded. Always returns a fresh object.
 */
export function normalizeFolders(raw) {
  const source = Array.isArray(raw) ? raw : raw?.items;
  const list = Array.isArray(source) ? source : [];
  const items = [];
  const usedIds = new Set();
  const usedPlaylists = new Set();
  let entries = 0;

  for (const value of list) {
    if (items.length >= MAX_FOLDERS) break;
    if (!value || typeof value !== 'object') continue;
    const name = cleanName(value.name);
    if (!name) continue;

    const stem = String(value.id ?? '').trim().slice(0, 64) || slug(name);
    let id = stem;
    for (let n = 2; usedIds.has(id); n += 1) id = `${stem}-${n}`;
    usedIds.add(id);

    const playlistIds = [];
    for (const candidate of Array.isArray(value.playlistIds) ? value.playlistIds : []) {
      if (entries >= MAX_ENTRIES) break;
      const playlistId = cleanPlaylistId(candidate);
      if (!playlistId || usedPlaylists.has(playlistId)) continue;
      usedPlaylists.add(playlistId);
      playlistIds.push(playlistId);
      entries += 1;
    }

    items.push({ id, name, playlistIds });
  }

  return { version: FOLDERS_VERSION, items };
}

/**
 * The folder list with each stored id resolved against the playlists the page
 * currently shows. An unknown id is kept with `available: false`, so the guide
 * can say "Unavailable" instead of silently dropping it.
 */
export function resolveFolders(state, playlists) {
  const known = new Map(
    (Array.isArray(playlists) ? playlists : [])
      .filter((playlist) => playlist?.id)
      .map((playlist) => [playlist.id, playlist.title ?? '']),
  );
  return folderItems(state).map((folder) => ({
    ...folder,
    playlists: folder.playlistIds.map((id) => ({
      id,
      title: known.get(id) ?? '',
      available: known.has(id),
    })),
  }));
}

/** Assign (or unassign) a playlist, moving it out of any other folder. */
export function assignPlaylist(state, folderId, playlistId, assigned) {
  const id = cleanPlaylistId(playlistId);
  if (!id) return normalizeFolders(state);
  const items = folderItems(state).map((folder) => {
    const playlistIds = folder.playlistIds.filter((entry) => entry !== id);
    if (assigned && folder.id === folderId) playlistIds.push(id);
    return { ...folder, playlistIds };
  });
  return normalizeFolders({ items });
}

/** Add a folder to the normalized state. */
export function createFolder(state, name) {
  const items = folderItems(state);
  return normalizeFolders({
    items: [...items, { id: slug(name), name, playlistIds: [] }],
  });
}

export function removeFolder(state, folderId) {
  return normalizeFolders({
    items: folderItems(state).filter((folder) => folder.id !== folderId),
  });
}

export function renameFolder(state, folderId, name) {
  return normalizeFolders({
    items: folderItems(state).map((folder) =>
      folder.id === folderId ? { ...folder, name } : folder),
  });
}

/** The playlists the page shows, in guide order: `{ id, title }`. */
export function collectPlaylists(root) {
  const outlets = root?.querySelectorAll?.('a[href*="list="]') ?? [];
  const seen = new Set();
  const out = [];
  for (const link of outlets) {
    const id = playlistIdFromHref(link.getAttribute?.('href') ?? '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const title = (
      link.querySelector?.('#title, yt-formatted-string, #text')?.textContent
      ?? link.getAttribute?.('title')
      ?? link.textContent
      ?? ''
    ).replace(/\s+/gu, ' ').trim();
    out.push({ id, title });
  }
  return out;
}
