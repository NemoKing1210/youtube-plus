/**
 * Measures what hiding the comments and the suggestions column actually saves.
 *
 * The watch page ships its first suggestions page inside the document, so the
 * only chance to save bytes is YouTube's later `/youtubei/v1/next` calls. This
 * probe records those calls and their payload markers for five states and
 * prints one table per state. It never plays audio.
 *
 *   npm run build
 *   node scripts/probe-hidden-load.mjs           # headless, muted
 *   node scripts/probe-hidden-load.mjs --headed
 *
 * The numbers it prints belong in TODO.md (YP-T-104) and ARCHITECTURE.md; they
 * are a measurement, not a promise. Nothing here patches the page world.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const args = process.argv.slice(2);
const HEADED = args.includes('--headed');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const DEBUG_PORT = process.env.DEBUG_PORT || '9503';
const WATCH = process.env.PROBE_URL || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

const version = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version;
const scriptSource = readFileSync(resolve(root, 'dist', 'youtube-plus.user.js'), 'utf8');

/* ------------------------------------------------------------------ */
/* CDP plumbing (same shape as scripts/capture-screenshots.mjs)        */
/* ------------------------------------------------------------------ */

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    ws.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (!message.id) {
        this.events.push(message);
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
      } catch { /* navigating */ }
      await delay(step);
    }
    return false;
  }
}

async function launch() {
  const profile = resolve(root, 'tmp', 'chrome-probe-hidden-load');
  await rm(profile, { recursive: true, force: true });
  const chrome = spawn(CHROME, [
    HEADED ? '--headless=false' : '--headless=new',
    '--mute-audio',
    '--lang=en-US',
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    `--window-size=1400,1000`,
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

async function prepare(page) {
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Network.enable');
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false,
    screenWidth: 1920, screenHeight: 1200,
  });
  await page.send('Network.setCookie', {
    name: 'PREF', value: 'f6=400&hl=en&tz=Europe.Moscow', domain: '.youtube.com', path: '/',
  });
  await page.send('Network.setCookie', {
    name: 'SOCS', value: 'CAESFAgDEgoxMDM1MTk1NjUyGgJlbiABGgYIgJy42AY',
    domain: '.youtube.com', path: '/',
  });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `Object.assign(window, { GM_info: { script: ${JSON.stringify({ name: 'YouTube Plus', version })} } });`,
  });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: GM_SHIMS });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: scriptSource });
}

const REJECT_COOKIES = `
(() => {
  const button = [...document.querySelectorAll('button')].find((node) =>
    /Reject all|Accept all/i.test(node.innerText || node.getAttribute('aria-label') || ''));
  if (!button) return false;
  button.click();
  return true;
})()
`;

/* ------------------------------------------------------------------ */
/* Measurement                                                         */
/* ------------------------------------------------------------------ */

function networkCollector(page) {
  const wanted = new Map();
  const bodies = new Map();
  page.events = [];
  page.send('Network.enable');

  // Events arrive asynchronously on the same socket; poll the buffer.
  const timer = setInterval(async () => {
    const events = page.events.splice(0);
    for (const event of events) {
      if (event.method === 'Network.responseReceived') {
        const { requestId, response } = event.params;
        if (response.url.includes('/youtubei/v1/next')) {
          wanted.set(requestId, { url: response.url, status: response.status, encoded: 0 });
        }
      } else if (event.method === 'Network.loadingFinished' && wanted.has(event.params.requestId)) {
        wanted.get(event.params.requestId).encoded = event.params.encodedDataLength;
      }
    }
  }, 100);

  async function readBodies() {
    await delay(400);
    const ids = [...wanted.keys()];
    for (const requestId of ids) {
      try {
        const { body, base64Encoded } = await page.send('Network.getResponseBody', { requestId });
        const text = base64Encoded ? Buffer.from(body, 'base64').toString('utf8') : body;
        bodies.set(requestId, {
          comment: text.includes('commentEntityPayload'),
          lockup: text.includes('lockupViewModel'),
          bytes: Buffer.byteLength(text),
        });
      } catch { /* body already evicted */ }
    }
  }

  return {
    stop() { clearInterval(timer); },
    async summary() {
      await readBodies();
      let comments = 0, commentBytes = 0, lockups = 0, lockupBytes = 0, total = 0;
      for (const [id, entry] of wanted) {
        total += bodies.get(id)?.bytes ?? entry.encoded ?? 0;
        const body = bodies.get(id);
        if (body?.comment) { comments += 1; commentBytes += body.bytes; }
        if (body?.lockup) { lockups += 1; lockupBytes += body.bytes; }
      }
      return { requests: wanted.size, total, comments, commentBytes, lockups, lockupBytes };
    },
  };
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`;

async function scrollProbe(page) {
  await page.evaluate(`(async () => {
    const related = document.querySelector('#related');
    for (let i = 0; i < 4 && related; i += 1) {
      related.scrollIntoView({ block: 'end' });
      window.scrollBy(0, 1200);
      await new Promise((r) => setTimeout(r, 1200));
    }
    document.querySelector('#comments')?.scrollIntoView({ block: 'start' });
    await new Promise((r) => setTimeout(r, 2500));
    document.querySelector('#related')?.scrollIntoView({ block: 'end' });
    window.scrollBy(0, 2000);
    await new Promise((r) => setTimeout(r, 2500));
  })()`);
}

const SETTINGS = (watch, loading = {}) => ({
  general: { language: 'en', toastsEnabled: false },
  interface: {
    enabled: true,
    quick: { enabled: true, position: 'actions' },
    watch,
    loading,
  },
});

const STATES = [
  { name: 'defaults', settings: SETTINGS({}), reveal: false },
  { name: 'comments hidden', settings: SETTINGS({ comments: true }), reveal: false },
  { name: 'related hidden', settings: SETTINGS({ related: true }), reveal: false },
  { name: 'both hidden', settings: SETTINGS({ comments: true, related: true }), reveal: false },
  {
    name: 'both hidden + skip',
    settings: SETTINGS({ comments: true, related: true }, { skipComments: true, skipRelatedPages: true }),
    reveal: false,
  },
  {
    name: 'related shown + skip pages',
    settings: SETTINGS({}, { skipRelatedPages: true }),
    reveal: false,
  },
  { name: 'both revealed', settings: SETTINGS({ comments: true, related: true }), reveal: true },
];

async function open(page, settings) {
  const seed = { yp_settings_v1: settings };
  const target = new URL(WATCH);
  target.searchParams.set('yp-seed', JSON.stringify(seed));
  await page.send('Page.navigate', { url: target.href });
  await page.waitFor(`document.readyState === 'complete'`, 240, 250);
  await delay(2000);
  if (await page.evaluate(REJECT_COOKIES)) await delay(3000);
  await page.waitFor(`!!document.querySelector('ytd-watch-metadata, ytd-watch-flexy')`, 160, 250);
  await delay(1500);
}

async function reveal(page) {
  const clicked = await page.evaluate(`(() => {
    const buttons = [...document.querySelectorAll('[data-yp-watch-toggles] [data-rule]')];
    for (const button of buttons) button.click();
    return buttons.length;
  })()`);
  await delay(1200);
  return clicked;
}

async function main() {
  const { chrome, page } = await launch();
  try {
    await prepare(page);
    const rows = [];
    for (const state of STATES) {
      const collector = networkCollector(page);
      await open(page, state.settings);
      if (state.reveal) await reveal(page);
      await scrollProbe(page);
      const summary = await collector.summary();
      collector.stop();
      rows.push({ state: state.name, ...summary });
      console.log(`\n${state.name}`);
      console.log(`  /next requests: ${summary.requests} (${kb(summary.total)})`);
      console.log(`  comment payloads: ${summary.comments} (${kb(summary.commentBytes)})`);
      console.log(`  lockup payloads: ${summary.lockups} (${kb(summary.lockupBytes)})`);
    }
    console.log('\n| state | /next | total | comment payloads | lockups |');
    console.log('| --- | --- | --- | --- | --- |');
    for (const row of rows) {
      console.log(`| ${row.state} | ${row.requests} | ${kb(row.total)} | ${row.comments} (${kb(row.commentBytes)}) | ${row.lockups} (${kb(row.lockupBytes)}) |`);
    }
  } finally {
    chrome.kill();
  }
}

await main();
