const store = new Map();

export function GM_getValue(key, fallback) {
  return store.has(key) ? store.get(key) : fallback;
}

export function GM_setValue(key, value) {
  store.set(key, value);
}

export function GM_registerMenuCommand() {}

let request = null;

export function GM_xmlhttpRequest(options) {
  if (request) return request(options);
  throw new Error('network is not stubbed');
}

export function __setRequest(fn) {
  request = fn;
}

export function __reset() {
  store.clear();
}

export function __get(key) {
  return store.get(key);
}
