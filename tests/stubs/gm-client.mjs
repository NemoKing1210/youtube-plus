const store = new Map();

export function GM_getValue(key, fallback) {
  return store.has(key) ? store.get(key) : fallback;
}

export function GM_setValue(key, value) {
  store.set(key, value);
}

export function GM_registerMenuCommand() {}

export function GM_xmlhttpRequest() {
  throw new Error('network is not stubbed');
}

export function __reset() {
  store.clear();
}

export function __get(key) {
  return store.get(key);
}
