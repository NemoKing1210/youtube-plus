const POLL_MS = 400;
const STALL_POLLS = 25;
const END_POLLS = 4;
const LOAD_ATTR = 'data-yp-ck-load';
const LOAD_OFFSET = '--yp-ck-load-offset';

/** Never show a larger target than the total YouTube reports for the video. */
export function loadTargetFor(limit, total) {
  return total > 0 && total < limit ? total : limit;
}

export function createCommentLoadPlacement() {
  let current;

  function viewportOffset(start, end, size) {
    return start < size && end >= 0 ? 0 : Math.round((size - (end - start)) / 2 - start);
  }

  return function place(node) {
    if (node === current) return;
    if (current) {
      current.removeAttribute(LOAD_ATTR);
      current.style.removeProperty(LOAD_OFFSET);
      current = null;
    }
    if (!node?.isConnected || !node.getClientRects().length) return;
    const root = node.ownerDocument.documentElement;
    const { top, bottom, left, right } = node.getBoundingClientRect();
    const x = viewportOffset(left, right, root.clientWidth);
    const y = viewportOffset(top, bottom, root.clientHeight);
    if (!x && !y) return;
    // Translate the native target without moving its slot or scrolling the page.
    node.style.setProperty(LOAD_OFFSET, `${x}px ${y}px`);
    node.setAttribute(LOAD_ATTR, '');
    current = node;
  };
}

export function createCommentLoader(read, request, onEnd) {
  let target = 0;
  let timer;
  let lastCount;
  let lastNode;
  let idle;

  function stop(reason = 'cancelled') {
    if (!target) return;
    clearTimeout(timer);
    target = 0;
    onEnd(reason);
  }

  function poll() {
    const { count, targetNode, ready = true } = read();
    if (count >= target) return stop('target');
    if (lastCount !== count || lastNode !== targetNode) {
      lastCount = count;
      lastNode = targetNode;
      idle = 0;
      if (targetNode && ready) request(targetNode);
    } else {
      idle++;
    }
    if (ready && !targetNode && count > 0 && idle >= END_POLLS) return stop('end');
    if (idle >= STALL_POLLS) return stop('stalled');
    timer = setTimeout(poll, POLL_MS);
  }

  return {
    start(count) {
      if (target || count <= read().count) return false;
      target = count;
      lastCount = undefined;
      lastNode = undefined;
      poll();
      return true;
    },
    stop,
  };
}
