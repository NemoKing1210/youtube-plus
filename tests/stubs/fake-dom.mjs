/**
 * A tiny DOM good enough for the settings tabs' `el()` and `iconNode()` calls.
 * Elements hold children and text, classList edits the class string,
 * attributes live in a map, and listeners can be dispatched. The real browser
 * checks live in the QA harness; this keeps page structure from drifting.
 */
export function makeElement(localName) {
  const attributes = new Map();
  const classes = new Set();
  const listeners = new Map();
  const node = {
    localName,
    nodeType: 1,
    children: [],
    dataset: {},
    style: {
      setProperty(name, value) {
        this[name] = value;
      },
      removeProperty(name) {
        delete this[name];
      },
    },
    parentElement: null,
    textContent: '',
    hidden: false,
    disabled: false,
    value: '',
    href: '',
    target: '',
    rel: '',
    append(...nodes) {
      for (const child of nodes) {
        if (typeof child === 'string') {
          this.textContent += child;
          continue;
        }
        child.parentElement = this;
        this.children.push(child);
      }
    },
    appendChild(node) {
      this.append(node);
      return node;
    },
    replaceChildren(...nodes) {
      for (const child of this.children) child.parentElement = null;
      this.children.length = 0;
      this.append(...nodes);
    },
    /** Supports comma-separated class selectors (`.a, .b`) only. */
    querySelectorAll(selector) {
      const names = String(selector)
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.startsWith('.'))
        .map((part) => part.slice(1));
      const out = [];
      const visit = (node) => {
        for (const child of node.children || []) {
          if (names.some((name) => child.classList?.contains(name))) out.push(child);
          visit(child);
        }
      };
      visit(this);
      return out;
    },
    remove() {
      const parent = this.parentElement;
      if (!parent) return;
      const index = parent.children.indexOf(this);
      if (index >= 0) parent.children.splice(index, 1);
      this.parentElement = null;
    },
    setAttribute(name, value) {
      attributes.set(name, String(value));
      if (name === 'class') {
        for (const name of String(value).split(/\s+/).filter(Boolean)) classes.add(name);
      }
    },
    getAttribute(name) {
      return attributes.has(name) ? attributes.get(name) : null;
    },
    hasAttribute(name) {
      return attributes.has(name);
    },
    removeAttribute(name) {
      attributes.delete(name);
    },
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    removeEventListener(type, listener) {
      const list = listeners.get(type);
      if (!list) return;
      const index = list.indexOf(listener);
      if (index >= 0) list.splice(index, 1);
    },
    dispatchEvent(event) {
      const list = listeners.get(event.type) || [];
      for (const listener of [...list]) listener.call(this, event);
      return !event.defaultPrevented;
    },
    focus() {},
    select() {},
    click() {},
  };
  Object.defineProperty(node, 'className', {
    get: () => [...classes].join(' '),
    set: (value) => {
      classes.clear();
      for (const name of String(value).split(/\s+/).filter(Boolean)) classes.add(name);
    },
  });
  node.classList = {
    add: (...names) => names.forEach((name) => classes.add(name)),
    remove: (...names) => names.forEach((name) => classes.delete(name)),
    contains: (name) => classes.has(name),
    toggle: (name, force) => {
      const on = force === undefined ? !classes.has(name) : Boolean(force);
      if (on) classes.add(name);
      else classes.delete(name);
      return on;
    },
  };
  return node;
}

/** Install the fake `document` as a global before importing a tab module. */
export function installFakeDom() {
  globalThis.document = {
    createElement: makeElement,
    createElementNS: (_namespace, localName) => makeElement(localName),
  };
}
