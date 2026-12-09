/**
 * Remove-watched orchestration.
 *
 * Destructive and opt-in: the caller must pass a `confirm` that resolves true
 * before anything is clicked, and a `removeOne` that drives YouTube's own
 * remove control. This module only sequences the calls and reports what
 * happened; it never decides that a removal is safe on its own.
 */

/** Finished items only: a partially watched row is never included. */
export function selectFinished(items) {
  return (Array.isArray(items) ? items : []).filter((item) => item?.watched === true);
}

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * @param {unknown[]} targets        rows to remove, in page order
 * @param {object} options
 * @param {(count: number) => boolean | Promise<boolean>} options.confirm
 * @param {(target: unknown) => unknown | Promise<unknown>} options.removeOne
 * @param {() => boolean} [options.isCancelled]
 * @param {number} [options.delayMs]
 * @param {(ms: number) => Promise<unknown>} [options.sleep]
 * @returns {Promise<{confirmed: boolean, removed: number, total: number, stopped: boolean}>}
 */
export async function runRemovals(targets, {
  confirm,
  removeOne,
  isCancelled = () => false,
  delayMs = 200,
  sleep = defaultSleep,
} = {}) {
  const list = Array.isArray(targets) ? targets : [];
  const total = list.length;
  if (!total) return { confirmed: false, removed: 0, total: 0, stopped: false };
  const ok = await confirm(total);
  if (!ok) return { confirmed: false, removed: 0, total, stopped: false };

  let removed = 0;
  for (const target of list) {
    if (isCancelled()) return { confirmed: true, removed, total, stopped: true };
    try {
      await removeOne(target);
    } catch {
      return { confirmed: true, removed, total, stopped: true };
    }
    removed += 1;
    if (delayMs > 0) await sleep(delayMs);
  }
  return { confirmed: true, removed, total, stopped: false };
}
