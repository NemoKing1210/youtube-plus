/**
 * YouTube's own unsubscribe path on the channels page.
 *
 * The action is destructive, so it goes through the same menu and confirmation
 * the user would click: internal endpoints need session state and can act on
 * channels that are not on screen. Labels are localized, so the matcher accepts
 * the common spellings of every bundled locale; when the action is missing the
 * driver throws and the caller stops the run.
 */

const UNSUBSCRIBE_TEXT =
  /(?:unsubscribe|отписаться|取消订阅|取消訂閱|quitar la suscripción|cancelar suscripción|cancelar inscrição|cancelar subscrição|abbestellen|deabonnieren|se désabonner|désabonner|登録解除)/iu;

const MENU_ITEM =
  'ytd-menu-service-item-renderer, tp-yt-paper-item, ytd-menu-navigation-item-renderer';
const MENU_BUTTON =
  'ytd-menu-renderer #button, #menu ytd-menu-renderer #button, #menu button, ytd-menu-renderer button';
const CONFIRM_SCOPE =
  'ytd-confirm-dialog-renderer, ytd-popup-container ytd-confirm-dialog-renderer, ytd-popup-container tp-yt-paper-dialog';
const CONFIRM_BUTTON = 'yt-button-renderer, button, tp-yt-paper-button';
const SNACKBAR =
  'yt-notification-action-renderer, ytd-notification-action-renderer, tp-yt-paper-toast';

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Whether a menu or dialog label is the unsubscribe action. */
export function isUnsubscribeLabel(text) {
  return UNSUBSCRIBE_TEXT.test(String(text || ''));
}

/** The first visible unsubscribe action below `root`, or null. */
export function findUnsubscribeAction(root = document) {
  for (const item of root.querySelectorAll?.(MENU_ITEM) || []) {
    if (isUnsubscribeLabel(item.textContent)) return item;
  }
  return null;
}

/** The confirmation button inside YouTube's dialog, or null. */
export function findUnsubscribeConfirm(root = document) {
  for (const scope of root.querySelectorAll?.(CONFIRM_SCOPE) || []) {
    for (const button of scope.querySelectorAll?.(CONFIRM_BUTTON) || []) {
      if (isUnsubscribeLabel(button.textContent)) return button;
    }
  }
  return null;
}

/** The undo snackbar YouTube shows when it unsubscribes without a dialog. */
export function findUnsubscribeSnackbar(root = document) {
  return root.querySelector?.(SNACKBAR) || null;
}

/** A snackbar that appeared (or changed) after the click, not a stale one. */
export function isFreshSnackbar(before, after) {
  if (!after) return false;
  if (after !== before) return true;
  return String(after.textContent ?? '') !== String(before?.textContent ?? '');
}

/** The channel card's own menu button, or null. */
export function findChannelMenuButton(card) {
  return card?.querySelector?.(MENU_BUTTON) || null;
}

async function waitFor(find, { timeout, sleep }) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeout) {
    const found = find();
    if (found) return found;
    await sleep(50);
  }
  return null;
}

/**
 * Drive one card's native unsubscribe flow. Throws when the menu or the action
 * never appears, so the caller can stop instead of pretending it worked. The
 * confirmation dialog is optional: some surfaces unsubscribe immediately and
 * show an undo snackbar instead.
 */
export async function unsubscribeCard(card, { timeout = 2500, sleep = defaultSleep } = {}) {
  const button = findChannelMenuButton(card);
  if (!button) throw new Error('channel card has no menu button');
  const before = findUnsubscribeSnackbar(document);
  button.click();

  const action = await waitFor(
    () => findUnsubscribeAction(card.querySelector?.('ytd-menu-popup-renderer') || document),
    { timeout, sleep },
  );
  if (!action) throw new Error('unsubscribe action did not appear');
  action.click();

  const confirm = await waitFor(
    () => findUnsubscribeConfirm(document),
    { timeout: Math.min(timeout, 1200), sleep },
  );
  if (confirm) {
    confirm.click();
    await sleep(120);
    return;
  }
  // Some surfaces unsubscribe immediately and show an undo snackbar instead of
  // a dialog. Without a new signal the click cannot be trusted, so stop.
  if (!isFreshSnackbar(before, findUnsubscribeSnackbar(document))) {
    throw new Error('unsubscribe confirmation did not appear');
  }
  await sleep(120);
}
