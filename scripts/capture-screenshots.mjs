/**
 * Docs screenshots: the built userscript injected into live YouTube pages with
 * CDP, the way a userscript manager runs it. Writes PNGs into
 * `docs/screenshots/`.
 *
 * Run after `npm run build`:
 *
 *   node scripts/capture-screenshots.mjs             # every capture
 *   node scripts/capture-screenshots.mjs --only cards,comments
 *   node scripts/capture-screenshots.mjs --headed    # watch it happen
 *
 * Every capture runs in the dark theme, muted, against the real site, so the
 * pictures show what the userscript actually looks like.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const outDir = resolve(root, 'docs', 'screenshots');

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : null;
};

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const DEBUG_PORT = process.env.DEBUG_PORT || '9501';
const HEADED = flag('headed');
const WIDTH = 1600;
const HEIGHT = 1000;
const WATCH = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const CHANNEL = 'https://www.youtube.com/@RickAstleyYT/videos';

/* ------------------------------------------------------------------ */
/* Settings the captures run with                                      */
/* ------------------------------------------------------------------ */

const day = 24 * 60 * 60 * 1000;
const now = Date.now();

const SETTINGS = {
  general: {
    language: 'en', navButton: true, toastsEnabled: true, toastDuration: 5,
    toastPosition: 'bottom-center',
  },
  interface: { enabled: true },
  layout: { enabled: true },
  cards: {
    enabled: true,
    hoverPreview: 'mute',
    trackWatched: true,
    lastWatched: true,
    watched: { style: 'badge', strength: 55, blur: 8 },
  },
  player: { enabled: true, filtersEnabled: true, filterPreset: 'cinema' },
  dislikes: { enabled: true, showBar: true, showPercent: true, colorizeBar: true },
  commentKit: {
    enabled: true, openByDefault: false, includeReplies: true, likeAccent: true,
    timedOverlay: true,
  },
  translate: { enabled: true, provider: 'google', targetLang: 'auto', translateMode: 'manual' },
  // Plain defaults for every capture; the theme capture below turns it on.
  appearance: { enabled: false },
};

/**
 * The look the theme capture shows: a green accent and canvas. Appearance
 * repaints YouTube itself, so the page is themed, not just the script's UI.
 * Only the watch-page capture runs with it, so the rest of the README stays
 * in the plain dark theme and the difference reads as the feature it is.
 */
const THEMED = {
  ...SETTINGS,
  appearance: {
    enabled: true,
    theme: 'dark',
    accent: '#2ba640',
    background: 'custom',
    backgroundCustom: '#123a22',
    siteFont: true,
  },
};

/** Dock width remembered for the settings captures. */
const DOCK_WIDTH = 780;

/* ------------------------------------------------------------------ */
/* CDP plumbing                                                        */
/* ------------------------------------------------------------------ */

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (!message.id) {
        if (message.method === 'Runtime.exceptionThrown') {
          const details = message.params.exceptionDetails;
          this.errors.push(details?.exception?.description ?? details?.text ?? 'exception');
        }
        return;
      }
      const request = this.pending.get(message.id);
      if (!request) return;
      this.pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    };
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const { result, exceptionDetails } = await this.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true,
    });
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }
    return result.value;
  }

  async waitFor(expression, tries = 160, step = 250) {
    for (let i = 0; i < tries; i += 1) {
      try {
        if (await this.evaluate(expression)) return true;
      } catch { /* the page is navigating */ }
      await delay(step);
    }
    return false;
  }

  async shot(name, clip) {
    const { data } = await this.send('Page.captureScreenshot', {
      format: 'png',
      ...(clip ? { clip: { ...clip, scale: 1 } } : {}),
    });
    writeFileSync(resolve(outDir, `${name}.png`), Buffer.from(data, 'base64'));
    console.log(`  docs/screenshots/${name}.png`);
  }

  /** Bounding box of the first matching selector, padded, clipped to the viewport. */
  async rect(selector, { pad = 0 } = {}) {
    const box = await this.evaluate(`(() => {
      const node = document.querySelector(${JSON.stringify(selector)});
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    })()`);
    if (!box) throw new Error(`missing ${selector}`);
    return clip(box, pad);
  }

}

function clip(box, pad) {
  const x = Math.max(0, box.x - pad);
  const y = Math.max(0, box.y - pad);
  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(Math.min(WIDTH - x, box.width + pad * 2)),
    height: Math.round(Math.min(HEIGHT - y, box.height + pad * 2)),
  };
}

async function launch() {
  const profile = resolve(root, 'tmp', 'chrome-docs-screenshots');
  await rm(profile, { recursive: true, force: true });
  const chrome = spawn(CHROME, [
    HEADED ? '--headless=false' : '--headless=new',
    '--mute-audio',
    '--lang=en-US',
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--hide-scrollbars',
    `--window-size=${WIDTH},${HEIGHT}`,
    '--force-device-scale-factor=1',
    `--user-data-dir=${profile}`,
    'about:blank',
  ], { windowsHide: !HEADED, stdio: 'ignore' });

  let target;
  for (let i = 0; i < 80 && !target; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
      target = list.find((entry) => entry.type === 'page');
    } catch { await delay(200); }
  }
  if (!target) throw new Error('no Chrome debugging target');

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  return { chrome, page: new Page(ws) };
}

/* ------------------------------------------------------------------ */
/* Userscript injection                                                */
/* ------------------------------------------------------------------ */

const version = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version;
const scriptSource = readFileSync(resolve(root, 'dist', 'youtube-plus.user.js'), 'utf8');

/**
 * The GM_* surface the script uses, with network calls through fetch as
 * GM_xmlhttpRequest would send them. A `yp-seed` query parameter seeds the
 * storage before the userscript boots: `about:blank` has no localStorage to
 * seed, and document-start is the one place that runs before the script.
 */
const GM_SHIMS = `
(() => {
  const KEY = 'yp_gm_store';
  try {
    const seed = new URLSearchParams(location.search).get('yp-seed');
    if (seed) localStorage.setItem(KEY, seed);
  } catch {}
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch {}
  const persist = () => localStorage.setItem(KEY, JSON.stringify(store));
  window.GM_getValue = (key, fallback) => (key in store ? JSON.parse(JSON.stringify(store[key])) : fallback);
  window.GM_setValue = (key, value) => { store[key] = JSON.parse(JSON.stringify(value)); persist(); };
  window.GM_xmlhttpRequest = (options) => {
    const controller = new AbortController();
    fetch(options.url, {
      method: options.method || 'GET',
      headers: options.headers || {},
      body: options.data,
      credentials: options.anonymous ? 'omit' : 'include',
      signal: controller.signal,
    }).then(async (res) => {
      const text = await res.text();
      let response = text;
      if (options.responseType === 'json') { try { response = JSON.parse(text); } catch {} }
      options.onload?.({ status: res.status, statusText: res.statusText, response, responseText: text });
    }).catch((error) => {
      if (error.name === 'AbortError') options.onabort?.();
      else options.onerror?.(error);
    });
    return { abort() { controller.abort(); } };
  };
  window.GM_registerMenuCommand = () => {};
})();
`;

const REJECT_COOKIES = `
(() => {
  const button = [...document.querySelectorAll('button')].find((node) =>
    /Reject all|Accept all/i.test(node.innerText || node.getAttribute('aria-label') || ''));
  if (!button) return false;
  button.click();
  return true;
})()
`;

async function prepare(page) {
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Network.enable');
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false,
    // A screen larger than the window, so the Comment Kit does not mistake the
    // capture window for F11 window fullscreen and hide itself.
    screenWidth: 1920, screenHeight: 1200,
  });
  // Dark theme, the same cookie YouTube's own Appearance switch writes; the
  // English UI keeps every menu label the captures click predictable.
  await page.send('Network.setCookie', {
    name: 'PREF', value: 'f6=400&hl=en&tz=Europe.Moscow', domain: '.youtube.com', path: '/',
  });
  await page.send('Network.setCookie', {
    name: 'SOCS', value: 'CAESFAgDEgoxMDMwMTk1NjUyGgJlbiABGgYIgJy42AY',
    domain: '.youtube.com', path: '/',
  });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `Object.assign(window, { GM_info: { script: ${JSON.stringify({ name: 'YouTube Plus', version })} } });`,
  });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: GM_SHIMS });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: scriptSource });
}

/* ------------------------------------------------------------------ */
/* Page helpers                                                        */
/* ------------------------------------------------------------------ */

/** Seed the userscript's storage, then load a page and wait for it to settle. */
async function open(page, url, { settings = SETTINGS, watched = {}, dock = null } = {}) {
  const seed = {
    yp_settings_v1: settings,
    yp_watched_v1: watched,
    ...(dock ? { yp_settings_dock_v1: dock } : {}),
  };
  const target = new URL(url);
  target.searchParams.set('yp-seed', JSON.stringify(seed));
  await page.send('Page.navigate', { url: target.href });
  const loaded = await page.waitFor(`document.readyState === 'complete'`, 240, 250);
  if (!loaded) throw new Error(`page never loaded: ${url}`);
  await delay(2000);
  if (await page.evaluate(REJECT_COOKIES)) await delay(3000);
  await page.waitFor(`document.documentElement.hasAttribute('dark')`, 80, 250);
  await page.waitFor(`!!document.querySelector('[data-yp-masthead]')`, 160, 250);
  await delay(1500);
}

/** Close the sign-in and history prompts YouTube shows to signed-out visitors. */
async function dismissPrompts(page) {
  for (let i = 0; i < 3; i += 1) {
    const clicked = await page.evaluate(`(() => {
      const labels = ['Leave history off', 'No thanks', 'Dismiss', 'Got it'];
      const buttons = [...document.querySelectorAll('button, yt-button-shape button')];
      const target = buttons.find((node) =>
        labels.some((label) => (node.innerText || '').trim() === label)
        || /dismiss/i.test(node.getAttribute('aria-label') || ''));
      if (!target) return false;
      target.click();
      return true;
    })()`);
    if (!clicked) break;
    await delay(500);
  }
  // A dismissed promo leaves an empty "Got it, message hidden" placeholder
  // where the panel was; it is only noise in a screenshot. Only the promo's
  // own card is hidden (never an ancestor of the whole related list).
  await page.evaluate(`(() => {
    for (const node of document.querySelectorAll('#secondary-inner *')) {
      if (!/^Got it, message hidden$/.test((node.innerText || '').trim())) continue;
      const card = node.closest('ytd-rich-item-renderer, ytd-compact-video-renderer, ytd-mealbar-promo-renderer, ytd-promoted-sparkles-web-renderer');
      if (card) card.style.display = 'none';
    }
  })()`);
  await delay(400);
}

async function openSettings(page, tab) {
  await page.evaluate(`document.querySelector('[data-yp-masthead]')?.click()`);
  await page.waitFor(`document.getElementById('yp-settings-root')?.classList.contains('is-open')`, 80, 200);
  await delay(800);
  if (tab) {
    await page.evaluate(`document.querySelector('[data-yp-tab="${tab}"]')?.click()`);
    await delay(1000);
  }
}

/** Play muted and wait for a real frame, so the player never shows a spinner. */
async function play(page, seconds = 12) {
  await page.evaluate(`(() => {
    const video = document.querySelector('#movie_player video');
    if (!video) return false;
    video.muted = true;
    return video.play().then(() => true).catch(() => false);
  })()`);
  await page.waitFor(`(() => {
    const video = document.querySelector('#movie_player video');
    return video && video.readyState >= 3 && video.currentTime > 0;
  })()`, 80, 250);
  await page.evaluate(`(() => {
    const video = document.querySelector('#movie_player video');
    if (video) video.currentTime = ${seconds};
  })()`);
  await delay(1200);
  await page.evaluate(`document.querySelector('#movie_player')?.classList.remove('ytp-autohide')`);
  await page.send('Input.dispatchMouseEvent', {
    type: 'mouseMoved', x: WIDTH / 2, y: HEIGHT / 2,
  });
  await delay(400);
}

/** Turn YouTube's Ambient mode off: its blurred backdrop darkens the page. */
async function disableAmbient(page) {
  await page.evaluate(`document.querySelector('.ytp-settings-button')?.click()`);
  await delay(1200);
  const toggled = await page.evaluate(`(() => {
    const item = [...document.querySelectorAll('.ytp-menuitem')]
      .find((node) => /ambient mode|Профессиональное освещение/i.test(node.innerText || ''));
    if (!item) return false;
    if (item.getAttribute('aria-checked') !== 'false') item.click();
    return true;
  })()`);
  await delay(800);
  await page.evaluate(`document.querySelector('.ytp-settings-button')?.click()`);
  await delay(600);
  return toggled;
}

/**
 * Hide the "message hidden" card YouTube leaves behind after a promo is
 * dismissed. It is rendered inside a shadow root, so look through them.
 */
async function hidePromoPlaceholder(page) {
  await page.evaluate(`(() => {
    const walk = (root) => {
      for (const node of root.querySelectorAll('*')) {
        if (node.shadowRoot) walk(node.shadowRoot);
        if (node.children.length) continue;
        if (!/^Got it, message hidden$/.test((node.textContent || '').trim())) continue;
        const card = node.closest('ytd-rich-item-renderer, ytd-compact-video-renderer, ytd-mealbar-promo-renderer, ytd-promoted-sparkles-web-renderer, ytd-rich-section-renderer');
        if (card) card.style.display = 'none';
      }
    };
    walk(document);
  })()`);
  await delay(300);
}

/** Video ids of the cards on the page, so a capture can mark them as watched. */
async function cardIds(page, count = 6) {
  return page.evaluate(`(() => {
    const ids = [];
    for (const link of document.querySelectorAll('a[href*="/watch?v="]')) {
      const id = new URL(link.href).searchParams.get('v');
      if (id && !ids.includes(id)) ids.push(id);
      if (ids.length >= ${count}) break;
    }
    return ids;
  })()`);
}

/** Scroll a node into the viewport and return its fresh rectangle. */
async function scrollTo(page, selector) {
  await page.evaluate(`document.querySelector(${JSON.stringify(selector)})
    ?.scrollIntoView({ block: 'center', behavior: 'instant' })`);
  await delay(700);
}

const panelRect = (page) => page.rect('#yp-settings-root .yp-settings');

/* ------------------------------------------------------------------ */
/* Captures                                                            */
/* ------------------------------------------------------------------ */

const captures = {
  async 'settings-panel'(page) {
    await open(page, WATCH, { dock: DOCK_WIDTH });
    await dismissPrompts(page);
    await openSettings(page, 'interface');
    await page.shot('settings-panel', await panelRect(page));
  },

  async 'watch-page'(page) {
    // The one capture that shows Appearance repainting YouTube itself.
    await open(page, WATCH, { settings: THEMED });
    await dismissPrompts(page);
    await play(page, 42);
    await page.waitFor(`!!document.querySelector('.yp-dislike-count') && !!document.querySelector('.yp-rating-bar')`, 100, 250);
    await page.waitFor(`!!document.querySelector('#secondary-inner #related, #related ytd-compact-video-renderer, #related yt-lockup-view-model')`, 60, 250);
    // Ambient mode paints a blurred backdrop over the whole page, which reads
    // as a dark band under any theme; a viewer would switch it off. The history
    // promo only appears once playback starts, so both run after play().
    await disableAmbient(page);
    await dismissPrompts(page);
    await hidePromoPlaceholder(page);
    await page.evaluate(`window.scrollTo({ top: 0, behavior: 'instant' })`);
    await page.waitFor(`!!document.getElementById('yp-appearance-style')`, 40, 250);
    await delay(1500);
    await page.shot('watch-page');
  },

  async 'comments'(page) {
    await open(page, WATCH);
    await dismissPrompts(page);
    await play(page, 75);
    await page.waitFor(`!!document.querySelector('.yp-ck-toggle')`, 120, 250);
    await page.evaluate(`(() => {
      const toggle = document.querySelector('.yp-ck-toggle');
      if (toggle?.getAttribute('aria-expanded') !== 'true') toggle?.click();
    })()`);
    await page.waitFor(`(() => {
      const node = document.getElementById('yp-comment-kit');
      return !!node && node.getClientRects().length > 0;
    })()`, 80, 250);
    await delay(1500);
    await page.waitFor(`document.querySelectorAll('#yp-comment-kit [data-yp-key]').length > 5`, 160, 250);
    await delay(2500);
    await scrollTo(page, '#yp-comment-kit');
    await page.shot('comments', await page.rect('#yp-comment-kit', { pad: 10 }));
  },

  async 'dislikes'(page) {
    await open(page, WATCH);
    await dismissPrompts(page);
    await play(page, 30);
    await page.waitFor(`!!document.querySelector('.yp-dislike-count, .yp-rating-bar')`, 100, 250);
    await delay(800);
    await page.evaluate(`window.scrollTo({ top: 0, behavior: 'instant' })`);
    await delay(900);
    await page.shot('dislikes', await page.rect('ytd-watch-metadata', { pad: 8 }));
  },

  async 'cards'(page) {
    // Two passes: the first learns the grid's video ids, the second seeds the
    // watched history so the cards show the badge and the date chip.
    await open(page, CHANNEL);
    await dismissPrompts(page);
    const ids = await cardIds(page, 6);
    if (!ids.length) throw new Error('no cards on the channel page');
    const watched = Object.fromEntries(ids.map((id, index) => [id, { at: now - (index + 1) * day }]));
    await open(page, CHANNEL, { watched });
    await dismissPrompts(page);
    await page.waitFor(`document.querySelectorAll('ytd-rich-item-renderer').length > 4`, 80, 250);
    await page.waitFor(`document.querySelectorAll('[data-yp-watched]').length > 3`, 80, 250);
    // Scroll past the channel banner, then pin the sort chips just under the
    // sticky tab bar, so the capture is the tabs, the chips and the grid.
    const align = `(() => {
      const first = document.querySelector('ytd-rich-item-renderer');
      if (first) window.scrollTo({ top: first.getBoundingClientRect().top + window.scrollY - 176, behavior: 'instant' });
    })()`;
    await page.evaluate(align);
    await delay(2500);
    // Lazy grids shift the rows after a scroll; align again before the frame.
    await page.evaluate(align);
    await delay(700);
    await page.shot('cards');
  },

};

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */

const only = opt('only')?.split(',').map((name) => name.trim()).filter(Boolean);
const names = Object.keys(captures).filter((name) => !only || only.includes(name));
mkdirSync(outDir, { recursive: true });

const { chrome, page } = await launch();
try {
  await prepare(page);
  for (const name of names) {
    console.log(`capture ${name}`);
    try {
      await captures[name](page);
    } catch (error) {
      console.error(`  failed: ${error.message}`);
    }
  }
  if (page.errors.length) console.error('page errors', page.errors.slice(0, 5));
  console.log('done');
} finally {
  try { page.ws.close(); } catch { /* already closed */ }
  chrome.kill();
}
