// Network adapter for the InnerTube comment source: same-origin POSTs to
// `/youtubei/v1/next`, a continuation cursor, abortable loads and reply pages.
// Runs in the userscript sandbox: no page globals, no extra grants. The
// request function is injectable so the cursor logic stays Node-testable.

import { logHttp } from '../../core/http-log.js';
import { continuationToken, parsePage, parseReplies } from './innertube.js';

const CLIENT_NAME = 'WEB';
// Used only if the page does not expose its own client version.
const FALLBACK_CLIENT_VERSION = '2.20261203.03.00';

/** `ru-RU` -> `ru`; anything missing falls back to `en`. */
export function pageLanguage(doc) {
  const lang = doc?.documentElement?.lang;
  const base = typeof lang === 'string' ? lang.split('-')[0].trim() : '';
  return base || 'en';
}

let cachedClientVersion = '';

/** The page's WEB client version, read from script text (sandbox-safe). */
export function clientVersion(doc = document, { refresh = false } = {}) {
  if (!refresh && cachedClientVersion) return cachedClientVersion;
  for (const script of doc?.scripts || []) {
    const match = /"INNERTUBE_CLIENT_VERSION":"([^"]+)"/u.exec(script?.textContent || '');
    if (match) {
      cachedClientVersion = match[1];
      return cachedClientVersion;
    }
  }
  if (!cachedClientVersion) cachedClientVersion = FALLBACK_CLIENT_VERSION;
  return cachedClientVersion;
}

/**
 * POST one continuation. `fetch` is same-origin on a YouTube page, so cookies
 * ride along; any non-2xx or unparsable body throws with a stable shape.
 */
export async function requestNext(token, { language = 'en', signal, doc = document, retry = true } = {}) {
  const started = Date.now();
  let response;
  try {
    response = await fetch('/youtubei/v1/next?prettyPrint=false', {
      method: 'POST',
      credentials: 'include',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        context: { client: { clientName: CLIENT_NAME, clientVersion: clientVersion(doc), hl: language } },
        continuation: token,
      }),
    });
  } catch (error) {
    logHttp({
      method: 'POST',
      url: '/youtubei/v1/next',
      status: 0,
      started,
      outcome: error?.name === 'AbortError' ? 'abort' : 'network',
    });
    throw error;
  }
  logHttp({
    method: 'POST',
    url: '/youtubei/v1/next',
    status: response.status,
    started,
    outcome: response.ok ? 'ok' : 'http-error',
  });
  if (!response.ok) {
    // A rejected client version is the usual cause of a first-call 400 on a
    // page that was already open when YouTube shipped a new build: re-read the
    // version once and retry.
    if (response.status === 400 && retry) {
      clientVersion(doc, { refresh: true });
      return requestNext(token, { language, signal, doc, retry: false });
    }
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  try {
    return await response.json();
  } catch (cause) {
    const error = new Error('malformed response');
    error.cause = cause;
    throw error;
  }
}

const aborted = () => {
  const error = new Error('aborted');
  error.aborted = true;
  return error;
};

/**
 * The API comment source. `start({ target })` walks continuation pages until
 * the target count, the end of the feed, or `stop()`. `onPage` receives each
 * parsed page; `page()` is the latest parsed page (total and reply tokens);
 * `reply(parentId)` fetches that thread's replies.
 */
export function createInnerTubeSource({
  videoId, request = requestNext, language = () => 'en', sort = 0, tokens = new Map(), resume = null,
}) {
  // A resumed session starts at the continuation an earlier load stopped on,
  // so "Load more" fetches only the pages it does not already hold.
  let token = resume?.token || '';
  let lastPage = null;
  let started = false;
  let done = false;
  let stopped = false;
  let loaded = resume?.loaded || 0;
  // Shared with the page session so a later load or a reply still finds the
  // token collected by an earlier page set.
  const replyTokens = tokens;
  let controller = null;
  const source = { onPage: () => {} };

  const call = async (continuation, signal) => {
    const json = await request(continuation, { language: language(), signal });
    if (signal?.aborted) throw aborted();
    return json;
  };

  source.start = async ({ target = Infinity } = {}) => {
    if (started) return;
    started = true;
    controller = new AbortController();
    const { signal } = controller;
    // A fresh load starts at the top of the feed; a resumed one keeps the
    // continuation the earlier load stopped on.
    token ||= continuationToken(videoId, sort);
    try {
      while (token && loaded < target) {
        let json;
        try {
          json = await call(token, signal);
        } catch (cause) {
          if (stopped && !done) return;
          throw cause;
        }
        if (stopped && !done) return;
        const page = parsePage(json);
        if (page.malformed) throw new Error('malformed page');
        lastPage = page;
        for (const [id, replyToken] of page.replyTokens) replyTokens.set(id, replyToken);
        // Advance the cursor before reporting the page: `onPage` persists the
        // resume point, and the page just received is already consumed.
        token = page.next;
        loaded += page.comments.filter((comment) => !comment.isReply).length;
        source.onPage(page);
      }
      done = true;
    } finally {
      controller = null;
    }
  };

  source.stop = () => {
    if (started && !done) stopped = true;
    controller?.abort();
  };

  source.reply = async (parentId) => {
    const replyToken = replyTokens.get(parentId);
    if (!replyToken) return { comments: [], more: '', malformed: false };
    const json = await call(replyToken, null);
    return parseReplies(json);
  };

  source.page = () => lastPage;
  // Where the next load should continue: the token after the last fetched
  // page, and the thread count already delivered.
  source.nextToken = () => token;

  Object.defineProperties(source, {
    started: { get: () => started },
    done: { get: () => done },
    replyTokens: { get: () => replyTokens },
    count: { get: () => loaded },
  });

  return source;
}
