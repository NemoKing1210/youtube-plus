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
  // The fallback is returned, never cached: the page's own scripts can appear
  // after the first call, and caching the guess would pin it for the session.
  return cachedClientVersion || FALLBACK_CLIENT_VERSION;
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

// A feed that hands out the same continuation twice is looping; a page that
// grows the list by nothing but keeps a token is a stall. Both end the load
// instead of spending requests forever. The absolute cap is a last resort.
const MAX_PAGES = 100;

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
  // A cursor with records but no token is a feed that ended in an earlier
  // load: continuing from the top would download it all again.
  const resumedEnd = Boolean(resume) && !token && (resume.loaded || 0) > 0;
  let lastPage = null;
  let started = false;
  let done = false;
  let stopped = false;
  // The server returned the last token it has: a later "Load more" must stop
  // instead of downloading the feed from the top again.
  let exhausted = resumedEnd;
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
    if (exhausted) {
      done = true;
      return;
    }
    // A load starts (or resumes) with a cursor; the initial token is built
    // only for a feed that has never been read.
    token ||= continuationToken(videoId, sort);
    controller = new AbortController();
    const { signal } = controller;
    const seen = new Set();
    let pages = 0;
    try {
      while (token && loaded < target && pages < MAX_PAGES) {
        // The same continuation twice would fetch the same page forever.
        if (seen.has(token)) break;
        seen.add(token);
        const before = { comments: loaded, replies: replyTokens.size };
        let json;
        try {
          json = await call(token, signal);
        } catch (cause) {
          if (stopped && !done) return;
          throw cause;
        }
        if (stopped && !done) return;
        pages += 1;
        const page = parsePage(json);
        if (page.malformed) throw new Error('malformed page');
        lastPage = page;
        for (const [id, replyToken] of page.replyTokens) replyTokens.set(id, replyToken);
        // Advance the cursor before reporting the page: `onPage` persists the
        // resume point, and the page just received is already consumed.
        token = page.next;
        loaded += page.comments.filter((comment) => !comment.isReply).length;
        source.onPage(page);
        // A page that neither grew the list nor added a reply thread but still
        // hands out a token is the feed re-serving its tail: stop instead of
        // asking again. The next "Load more" can still try once more.
        if (token && loaded === before.comments && replyTokens.size === before.replies) break;
      }
      // Running out of token is what makes the feed finished; a request cap or
      // a detected loop leaves the cursor in place for a later load.
      exhausted = !token;
      done = true;
    } finally {
      controller = null;
    }
  };

  source.stop = () => {
    if (started && !done) stopped = true;
    controller?.abort();
  };

  source.reply = async (parentId, { signal } = {}) => {
    const replyToken = replyTokens.get(parentId);
    if (!replyToken) return { comments: [], more: '', malformed: false };
    const json = await call(replyToken, signal);
    return parseReplies(json, parentId);
  };

  source.page = () => lastPage;
  // Where the next load should continue: the token after the last fetched
  // page, and the thread count already delivered. An empty token means the
  // feed is finished; a later load must not restart it from the top.
  source.nextToken = () => token;

  Object.defineProperties(source, {
    started: { get: () => started },
    done: { get: () => done },
    exhausted: { get: () => exhausted },
    replyTokens: { get: () => replyTokens },
    count: { get: () => loaded },
  });

  return source;
}
