export function createPanelState(read, write) {
  let open = read() === true;
  return {
    get open() { return open; },
    // A settings-driven sync (`persist: false`) already owns the value in the
    // settings core, so writing it back would persist someone's preview.
    setOpen(next, { persist = true } = {}) {
      if (next === open) return;
      open = next;
      if (persist) write(open);
    },
  };
}
