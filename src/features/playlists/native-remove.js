/**
 * YouTube's own "Remove from playlist" path.
 *
 * Removal is destructive and must go through the same menu the user would
 * click: internal APIs need session state and can act on items that are not on
 * screen. The menu label is localized, so the matcher accepts the common
 * spellings; when it finds nothing it throws and the caller stops the run.
 */

const REMOVE_TEXT =
  /(?:remove from (?:playlist|watch later|liked videos)|удалить из (?:плейлиста|списка|«посмотреть позже»|видео, которые понравились|видео, которые вам понравились)|从(?:播放列表|稍后观看|喜欢的视频)中?移除|quitar de (?:la lista|ver más tarde|vídeos que me gustan)|remover d[ae] (?:lista|assistir mais tarde|vídeos com gostei)|aus (?:der playlist|der wiedergabeliste|['"„“”]?später ansehen['"„“”]?|den videos, die dir gefallen,|['"„“”]?gefällt mir['"„“”]?-videos) entfernen|retirer de (?:la playlist|regarder plus tard|vidéos aimées)|(?:プレイリスト|後で見る|高く評価した動画)から削除)/iu;

const QUEUE_TEXT =
  /(?:add to queue|добавить в очередь|添加到队列|加入队列|añadir a la cola|adicionar à fila|zur warteschlange hinzufügen|ajouter à la file d[’']attente|キューに追加)/iu;

const MENU_ITEM =
  'ytd-menu-service-item-renderer, tp-yt-paper-item, ytd-menu-navigation-item-renderer';
const MENU_BUTTON = '#menu ytd-menu-renderer #button, #menu button, ytd-menu-renderer #button';
const POPUP = 'ytd-menu-popup-renderer';

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Whether a menu label is the playlist-removal action. */
export function isRemoveLabel(text) {
  return REMOVE_TEXT.test(String(text || ''));
}

/** Whether a menu label is YouTube's "Add to queue" action. */
export function isQueueLabel(text) {
  return QUEUE_TEXT.test(String(text || ''));
}

/** The first visible remove action below `root`, or null. */
export function findRemoveAction(root = document) {
  for (const item of root.querySelectorAll?.(MENU_ITEM) || []) {
    if (isRemoveLabel(item.textContent)) return item;
  }
  return null;
}

/** The first visible add-to-queue action below `root`, or null. */
export function findQueueAction(root = document) {
  for (const item of root.querySelectorAll?.(MENU_ITEM) || []) {
    if (isQueueLabel(item.textContent)) return item;
  }
  return null;
}

/** The row's own menu button, or null. */
export function findMenuButton(row) {
  return row.querySelector?.(MENU_BUTTON) || null;
}

/**
 * Open a row's menu, wait for the matching action and click it. Throws when the
 * menu or the action never appears, so the caller can stop and report.
 */
async function clickMenuAction(row, matcher, { timeout = 2000, sleep = defaultSleep } = {}) {
  const button = findMenuButton(row);
  if (!button) throw new Error('playlist row has no menu button');
  button.click();
  const startedAt = Date.now();
  let action = null;
  while (Date.now() - startedAt < timeout) {
    await sleep(50);
    const scope = row.querySelector?.(POPUP) || document;
    action = [...(scope.querySelectorAll?.(MENU_ITEM) || [])].find((item) =>
      matcher(item.textContent)) || null;
    if (action) break;
  }
  if (!action) throw new Error('playlist menu action did not appear');
  action.click();
  await sleep(80);
}

export function removeRow(row, options = {}) {
  return clickMenuAction(row, isRemoveLabel, options);
}

export function queueRow(row, options = {}) {
  return clickMenuAction(row, isQueueLabel, options);
}
