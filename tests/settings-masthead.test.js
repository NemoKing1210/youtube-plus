import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('./stubs/gm-loader.mjs', import.meta.url);

const {
  applyMastheadState,
  ensureMastheadButton,
  findMastheadButtons,
  mastheadButtonText,
  setMastheadButtonHandler,
} = await import('../src/features/settings/masthead-button.js');
const { SEL } = await import('../src/core/constants.js');

const ATTR = 'data-yp-masthead';
const PREFERRED = `${SEL.masthead} #end #buttons`;
const FALLBACK = `${SEL.masthead} #buttons`;
const END = `${SEL.masthead} #end`;

function makeElement(localName) {
  const attributes = new Map();
  const children = [];
  const listeners = new Map();
  return {
    localName,
    className: '',
    title: '',
    parentElement: null,
    get children() {
      return children;
    },
    append(...nodes) {
      for (const node of nodes) {
        node.parentElement = this;
        children.push(node);
      }
    },
    prepend(node) {
      node.parentElement = this;
      children.unshift(node);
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
    },
    getAttribute(name) {
      return attributes.has(name) ? attributes.get(name) : null;
    },
    hasAttribute(name) {
      return attributes.has(name);
    },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    click() {
      listeners.get('click')?.();
    },
  };
}

const MASTHEAD_ROOTS = new Map([
  [PREFERRED, 'buttons'],
  [FALLBACK, 'buttons'],
  [END, 'end'],
]);

function fakeDocument(available = { end: true, buttons: true }) {
  const nodes = { end: makeElement('div'), buttons: makeElement('div') };
  const created = [];
  const document = {
    querySelector(selector) {
      if (selector === PREFERRED) {
        return available.end && available.buttons ? nodes.buttons : null;
      }
      const key = MASTHEAD_ROOTS.get(selector);
      return key && available[key] ? nodes[key] : null;
    },
    querySelectorAll(selector) {
      if (selector !== `[${ATTR}]`) return [];
      return created.filter((node) => node.hasAttribute(ATTR) && node.parentElement);
    },
    createElement: (tag) => {
      const node = makeElement(tag);
      created.push(node);
      return node;
    },
    createElementNS: (namespace, tag) => {
      const node = makeElement(tag);
      created.push(node);
      return node;
    },
  };
  return { document, nodes, created };
}

function withDocument(fake, run) {
  globalThis.document = fake.document;
  try {
    return run();
  } finally {
    delete globalThis.document;
  }
}

test('the masthead cluster is preferred over its older fallbacks', () => {
  const { document, nodes } = fakeDocument();
  assert.equal(findMastheadButtons(document), nodes.buttons);
});

test('a missing #end falls back to the button cluster, then to #end itself', () => {
  const withoutEnd = fakeDocument({ end: false, buttons: true });
  assert.equal(findMastheadButtons(withoutEnd.document), withoutEnd.nodes.buttons);

  const withoutButtons = fakeDocument({ end: true, buttons: false });
  assert.equal(findMastheadButtons(withoutButtons.document), withoutButtons.nodes.end);

  const absent = fakeDocument({ end: false, buttons: false });
  assert.equal(findMastheadButtons(absent.document), null);
});

test('the button is inserted once, reinserted after a masthead render and removed when gone', () => {
  const fake = fakeDocument();
  withDocument(fake, () => {
    ensureMastheadButton();
    ensureMastheadButton();
    assert.equal(fake.nodes.buttons.children.length, 1);
    const [button] = fake.nodes.buttons.children;
    assert.equal(button.className, 'yp-masthead-button');
    assert.equal(button.getAttribute('aria-expanded'), 'false');
    assert.match(button.getAttribute('aria-label'), /Settings/);
    assert.ok(button.children.some((child) => child.localName === 'svg'));
  });
});

test('the entry is removed when the masthead has no cluster', () => {
  const fake = fakeDocument();
  withDocument(fake, () => {
    ensureMastheadButton();
    fake.document.querySelector = () => null;
    ensureMastheadButton();
    assert.equal(fake.nodes.buttons.children.length, 0);
  });
});

test('a click runs the registered toggle', () => {
  const fake = fakeDocument();
  withDocument(fake, () => {
    let toggles = 0;
    setMastheadButtonHandler(() => {
      toggles += 1;
    });
    ensureMastheadButton();
    fake.nodes.buttons.children[0].click();
    assert.equal(toggles, 1);
    setMastheadButtonHandler(() => {});
  });
});

test('state attributes are only written when they change', () => {
  const button = makeElement('button');
  let writes = 0;
  let titleWrites = 0;
  const setAttribute = button.setAttribute;
  button.setAttribute = (name, value) => {
    writes += 1;
    setAttribute(name, value);
  };
  let title = '';
  Object.defineProperty(button, 'title', {
    get: () => title,
    set: (value) => {
      titleWrites += 1;
      title = value;
    },
  });

  applyMastheadState(button, { expanded: false, label: 'YouTube Plus: Settings', title: 'Title' });
  assert.equal(writes, 2, 'aria-expanded and aria-label');
  assert.equal(titleWrites, 1);
  applyMastheadState(button, { expanded: false, label: 'YouTube Plus: Settings', title: 'Title' });
  assert.equal(writes, 2, 'no redundant attribute writes');
  assert.equal(titleWrites, 1, 'no redundant tooltip writes');
  applyMastheadState(button, { expanded: true, label: 'YouTube Plus: Settings', title: 'Title' });
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(writes, 3);
});

test('the shortcut hint follows the hotkey settings', () => {
  assert.match(mastheadButtonText({ hotkey: true, hotkeyHint: true }).title, /\(Ctrl\+M\)$/);
  assert.equal(mastheadButtonText({ hotkey: false, hotkeyHint: true }).title, 'YouTube Plus: Settings');
  assert.equal(mastheadButtonText({ hotkey: true, hotkeyHint: false }).title, 'YouTube Plus: Settings');
});
