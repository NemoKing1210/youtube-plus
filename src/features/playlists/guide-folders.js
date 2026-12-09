import { Codes, logError } from '../../core/debug.js';
import { updateFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { debounce, el } from '../../utils/dom.js';
import { ensureStyle } from '../../utils/style.js';
import { iconNode } from '../../ui/icons.js';
import {
  GROUPED_ATTR,
  buildFoldersCss,
  collectPlaylists,
  folderItems,
  playlistIdFromHref,
  resolveFolders,
} from './folders.js';

/**
 * Playlist folders in the left guide.
 *
 * One host row per folder is inserted right after YouTube's Playlists section;
 * each folder expands to plain links to `/playlist?list=<id>`. Native rows are
 * never removed: the opt-in hide marks the rows that belong to a folder with
 * `data-yp-grouped` and one generated sheet hides the marked rows. An id
 * YouTube no longer returns still renders, labelled unavailable, until the
 * user removes it in Settings.
 */

const HOST_CLASS = 'yp-guide-folders';
const STYLE_ID = 'yp-playlist-folders-style';

let cfg = null;
const state = { host: null, signature: '' };

function guideRoot() {
  return document.querySelector('ytd-guide-renderer');
}

function playlistsSection(root) {
  if (!root) return null;
  const sections = [...root.querySelectorAll('ytd-guide-section-renderer')];
  return sections.find((section) => section.querySelector(
    'a[href="/feed/playlists"], a[href*="/feed/playlists"], a[href^="/playlist?list="]',
  )) ?? sections[sections.length - 1] ?? null;
}

function dropHost() {
  state.host?.remove();
  state.host = null;
  state.signature = '';
}

function renderSheet(active) {
  const sheet = document.getElementById(STYLE_ID);
  if (!active) {
    sheet?.remove();
    return;
  }
  const node = sheet || ensureStyle(STYLE_ID);
  const css = buildFoldersCss();
  if (node.textContent !== css) node.textContent = css;
}

function syncNativeMarks(root, folders) {
  const assigned = new Set();
  for (const folder of folders) {
    for (const id of folder.playlistIds) assigned.add(id);
  }
  for (const link of root.querySelectorAll('a[href*="list="]')) {
    const id = playlistIdFromHref(link.getAttribute?.('href') ?? '');
    const entry = link.closest?.('ytd-guide-entry-renderer');
    if (!entry) continue;
    if (id && assigned.has(id)) entry.setAttribute(GROUPED_ATTR, '1');
    else entry.removeAttribute(GROUPED_ATTR);
  }
}

function linkFor(playlist) {
  const link = el('a', 'yp-guide-folder__link');
  link.href = `/playlist?list=${encodeURIComponent(playlist.id)}`;
  link.textContent = playlist.available
    ? playlist.title || playlist.id
    : t('playlists.folders.unavailable');
  if (!playlist.available) {
    link.classList.add('is-unavailable');
    link.title = t('playlists.folders.unavailable');
  }
  return link;
}

function folderRow(folder) {
  const row = el('div', 'yp-guide-folder');
  const open = !(cfg?.collapsedFolders ?? []).includes(folder.id);

  const toggle = el('button', 'yp-guide-folder__toggle');
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', String(open));
  const chevron = el('span', 'yp-guide-folder__chevron');
  chevron.append(iconNode('chevronRight', 16));
  toggle.append(chevron, el('span', 'yp-guide-folder__name', folder.name),
    el('span', 'yp-guide-folder__count', String(folder.playlists.length)));

  const list = el('div', 'yp-guide-folder__list');
  list.hidden = !open;
  for (const playlist of folder.playlists) list.append(linkFor(playlist));

  toggle.addEventListener('click', () => {
    const collapsed = new Set(cfg?.collapsedFolders ?? []);
    if (collapsed.has(folder.id)) collapsed.delete(folder.id);
    else collapsed.add(folder.id);
    const next = !list.hidden;
    list.hidden = next;
    toggle.setAttribute('aria-expanded', String(!next));
    updateFeatureSettings('playlists', { collapsedFolders: [...collapsed] });
  });

  row.append(toggle, list);
  return row;
}

function renderGuide() {
  const root = guideRoot();
  const folders = folderItems(cfg?.folders);
  if (!root || !folders.length) {
    dropHost();
    renderSheet(false);
    return;
  }
  const section = playlistsSection(root);
  const resolved = resolveFolders(cfg.folders, collectPlaylists(root));
  syncNativeMarks(root, folders);
  renderSheet(cfg?.hideGroupedInGuide === true);
  if (!section) {
    dropHost();
    return;
  }

  const signature = JSON.stringify(resolved);
  if (state.host?.isConnected && signature === state.signature) return;

  const host = el('div', HOST_CLASS);
  for (const folder of resolved) host.append(folderRow(folder));
  if (state.host?.isConnected) state.host.replaceWith(host);
  else section.after(host);
  state.host = host;
  state.signature = signature;
}

function teardown() {
  dropHost();
  renderSheet(false);
  for (const entry of document.querySelectorAll(`[${GROUPED_ATTR}]`)) {
    entry.removeAttribute(GROUPED_ATTR);
  }
}

function runNow() {
  if (!cfg) return;
  if (cfg.enabled !== true) {
    teardown();
    return;
  }
  try {
    renderGuide();
  } catch (error) {
    logError(Codes.PLAYLIST_FOLDERS, 'playlist folders in the guide failed', { error });
  }
}

const schedule = debounce(runNow, 200);

export function applyGuideFolders(next) {
  cfg = next;
  state.signature = '';
  runNow();
}

export function guideFoldersScan() {
  if (!cfg) return;
  if (!guideRoot()) return;
  schedule();
}

export function guideFoldersNavigate() {
  dropHost();
  runNow();
}

/** Test hook: remove every injected node and mark. */
export function resetGuideFolders() {
  cfg = null;
  teardown();
}
