import { SEL } from '../../core/constants.js';
import { Codes, logError } from '../../core/debug.js';
import { on } from '../../core/bus.js';
import { updateFeatureSettings } from '../../core/settings.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { debounce } from '../../utils/dom.js';
import { nativeRelevantChanges, nativeTextChanges } from './changes.js';
import { getFilterAction, getFilterRevision, isFilterActive } from '../commentFilter/filter.js';
import { openSettings } from '../settings/panel.js';
import { disposeTargetsWithin } from '../translate/controller.js';
import { createCommentsView } from './comments-view.js';
import { commentLoadNode, commentSection, commentTotal, extractComments, nativeReplyTarget } from './extract.js';
import { createCommentLoadPlacement, loadTargetFor } from './load-comments.js';
import { createInnerTubeSource, pageLanguage } from './innertube-source.js';
import { mergeComments } from './merge.js';
import { createNativeSource, fallbackTarget, holdTarget, preferredSource, recordResult, selectSource } from './sources.js';
import { createPanel, createToggle } from './panel.js';
import { panelHeightFor } from './panel-height.js';
import { isPlayerFullscreen } from './fullscreen.js';
import { isLiveStream } from './live.js';
import { createPlayerOverlays } from './player-overlays.js';
import { createReplyThreads } from './reply-threads.js';
import { indexReplies } from './results.js';
import { reuseCommentRecords } from './row-state.js';
import { DEFAULT_LOAD_TARGET } from './settings.js';
import { createTimedView } from './timed-view.js';
import { createTranscriptView } from './transcript-view.js';
import { releaseTimecodePreview } from './timecode-preview.js';
import { nativeTranscriptButton, readTranscript, transcriptRoot } from '../../core/transcript.js';

const WATCH = 'ytd-watch-flexy, ytd-watch-grid';
// `ytd-browse` is already every channel page under the page manager; the
// page-subtype attribute is kept because it names the intent even if a future
// layout splits the renderer.
const CHANNEL = 'ytd-browse[page-subtype="channels"], ytd-browse';
const CHANNEL_PATH = /^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)(?:\/|$)/u;
const COMMENT_HEADER = 'ytd-comments-header-renderer, yt-comments-header-renderer, '
  + 'yt-comments-header-view-model, comments-header-view-model';
const COMMENT_SORT = '#sort-menu, ytd-sort-filter-sub-menu-renderer, yt-sort-filter-sub-menu-renderer';
const WATCH_HEADER = 'ytd-watch-metadata, #above-the-fold';

const VIEWS = { comments: createCommentsView, timed: createTimedView, transcript: createTranscriptView };

function visible(node) {
  return node && !node.closest('[hidden]') && node.getClientRects().length > 0
    && getComputedStyle(node).visibility !== 'hidden';
}

export function resolvePage(root, href) {
  const url = new URL(href);
  const watch = url.pathname === '/watch';
  const id = watch ? url.searchParams.get('v') : url.pathname.match(CHANNEL_PATH)?.[0].replace(/\/$/u, '');
  if (!id) return null;
  const manager = root.querySelector(SEL.pageManager);
  const page = manager && [...manager.querySelectorAll(watch ? WATCH : CHANNEL)].find((node) => {
    if (node.closest('[hidden]')) return false;
    const loaded = watch && node.getAttribute('video-id');
    return !loaded || loaded === id;
  });
  return page ? { page, id, watch } : null;
}

function recordsMatch(previous, next) {
  return previous.length === next.length && previous.every((record, index) => {
    const replacement = next[index];
    return Object.keys(record).every((key) => record[key] === replacement[key]);
  });
}

export function createCommentPage({ page, id, watch }, panelState, cache, transcripts) {
  let settings;
  let comments = [];
  let commentNodes = new Map();
  let repliesByParent = new Map();
  let replyRevision = 0;
  let section;
  let sectionVisible = false;
  let commentsObserver;
  let commentChangesPending = false;
  let transcript;
  let transcriptObserver;
  let segments = [];
  let canOpenTranscript = false;
  let duration = Infinity;
  let overlays;
  let toggle;
  let panel;
  let loadingTarget = 0;
  let loadStalled = false;
  let autoAttempted = false;
  let measuredPlayer;
  let playerObserver;
  let commentError = false;
  let transcriptError = false;
  let cacheError = false;
  let snapshotPending = false;
  let seeded = false;
  let translateRevision = 0;
  // Replies opened under the API keep their own abort controller so a page
  // teardown cancels the network request instead of letting it finish unread.
  const replyController = new AbortController();
  const replySignal = replyController.signal;
  // The active adapter: 'api' reads YouTube's comment API, 'native' drives the
  // page's own list. `apiFailures` is per session (one video page) and stops
  // repeated fallbacks from flickering between sources.
  let sourceKind = 'native';
  let apiSource = null;
  let apiFailures = { failures: 0, forced: false };
  let apiTotal = 0;
  // Reply continuation tokens outlive a load: collected from every API page of
  // the session, so a reply opened after the load ended still resolves.
  const apiReplyTokens = new Map();
  // The top-level cursor too: "Load more" resumes where the last load stopped
  // instead of re-downloading every page it already has. `apiEnded` records
  // that the feed itself was exhausted, so the button does not promise more.
  let apiCursor = null;
  let apiEnded = false;
  // A fallback target that arrived before the native section existed.
  let heldTarget = 0;
  const repliesLoading = new Set();

  // Translation settings change the row action itself, so every row has to be
  // rebuilt: open translations are re-created from their session entry.
  const offTranslate = on('settings:translate', () => {
    translateRevision += 1;
    if (settings) syncPanel();
  });

  function loadState() {
    const ready = sectionVisible;
    // YouTube's own header count and the load target count top-level comments;
    // replies would stop a batch early. The node map is only a fallback for a
    // moment when extraction has produced no records yet.
    const top = comments.filter((comment) => !comment.isReply).length;
    const count = top || (sourceKind === 'native' ? commentNodes.size : 0);
    return { ready, count, targetNode: ready ? commentLoadNode(section, count > 0) : null };
  }

  function flushCommentChanges() {
    if (!commentChangesPending) return;
    scanComments.cancel();
    refreshComments();
  }

  const replyThreads = createReplyThreads((parentId) => {
    flushCommentChanges();
    const records = repliesByParent.get(parentId)?.length || 0;
    // While the API owns the list, only its token can feed the panel; the
    // page's own reply control would load rows the panel never reads. The
    // native path still applies on cached-only records (no token, no API).
    const api = sourceKind === 'api' && apiReplyTokens.has(parentId);
    const targetNode = sourceKind === 'api'
      ? null : nativeReplyTarget(commentNodes.get(parentId));
    return { count: records, targetNode, api };
  }, () => {
    replyRevision++;
    syncPanel();
  }, {
    loadReplies: (parentId) => loadApiReplies(parentId),
  });

  const placeLoadNode = createCommentLoadPlacement();
  const loader = createNativeSource({
    read: () => {
      // Native pagination can replace its continuation before the debounced
      // snapshot is ready.
      flushCommentChanges();
      return loadState();
    },
    request: placeLoadNode,
    onEnd: finishLoading,
    // The section's own MutationObserver already runs for record scans; reuse
    // its growth signal so the loader reads the new page immediately instead
    // of waiting out the poll interval.
    observe: (notify) => {
      const observer = new MutationObserver((records) => {
        if (nativeRelevantChanges(records)) notify();
      });
      if (section) observer.observe(section, { childList: true, subtree: true });
      return () => observer.disconnect();
    },
  });

  function cacheReport(error) {
    if (cacheError) return;
    cacheError = true;
    logError(Codes.COMMENTKIT_CACHE, 'comment cache failed', { error });
    showToast(t('commentKit.cacheFailed'), { type: 'error' });
  }

  function syncPanel() {
    if (!panel) return;
    // Every branch of this function reads layout (the native continuation's
    // position, the player), so compute the load state once per sync instead
    // of once per field below.
    const state = section ? loadState() : { targetNode: null, count: 0 };
    // The header count renders after the section, so resolve the shown target
    // here instead of freezing it when loading starts. The page's own header is
    // authoritative when the native list is feeding the panel; the API header
    // is the fallback when it is not.
    const total = sourceKind === 'api' && apiTotal > 0 ? apiTotal : commentTotal(section);
    const target = loadingTarget > 0 ? loadTargetFor(loadingTarget, total) : 0;
    const count = target > 0 ? Math.min(state.count, target) : state.count;
    panel.update({
      settings, watch, comments, commentNodes, duration, segments, canOpenTranscript,
      repliesByParent, replyRevision,
      filterAction: getFilterAction(), filterRevision: getFilterRevision(),
      filterActive: isFilterActive('panel'),
      translateRevision,
      // A row's reply action is part of its markup; the snapshot reads this to
      // rebuild an open thread whose token arrived after it was rendered.
      replySource: context.replySource,
      video: watch ? page.querySelector(SEL.player)?.querySelector('video') : null,
      commentsAvailable: Boolean(section), canLoadComments: sourceKind === 'api' ? !apiEnded : Boolean(state.targetNode),
      loading: loadingTarget > 0, loadingTarget: target, loadingCount: count, loadStalled, commentError,
    });
  }

  function writeCache() {
    if (!snapshotPending || !settings.cache) return;
    snapshotPending = false;
    try {
      if (cache.put(id, comments) === false) cacheReport('storage unavailable');
    } catch (error) {
      cacheReport(error);
    }
  }

  const saveSnapshot = debounce(writeCache, 5000);

  function refreshComments(force = false) {
    if (!section) return;
    commentChangesPending = false;
    try {
      const previousError = commentError;
      const { comments: next, nodes } = extractComments(section, watch ? id : null, settings.includeReplies);
      commentError = false;
      // A refresh click can land while YouTube is rebuilding the section: an
      // empty extraction with a non-zero header total is a transient state, not
      // a video whose comments were deleted. Keep the loaded list and cache.
      if (!next.length && comments.length && commentTotal(section) > 0) {
        releaseHeldTarget();
        queueMicrotask(maybeAutoLoad);
        return;
      }
      // While the API owns the list, the native section is only a source of
      // nodes for reply controls and translation: comparing its records with
      // API ones would be meaningless (and shorter lists would compare past
      // the end).
      const changed = sourceKind === 'native' && !recordsMatch(comments, next);
      // A section that has not rendered yet never takes over the node map,
      // except to record that a DOM (a source for replies) now exists.
      const takeNodes = next.length > 0 || !seeded || force || (commentNodes.size === 0 && nodes.size > 0);
      const nodesDiffer = takeNodes && (commentNodes.size !== nodes.size
        || [...nodes].some(([key, node]) => commentNodes.get(key) !== node));
      if (takeNodes) {
        seeded = false;
        // The API source owns the shared list while it is active: the native
        // section keeps updating `commentNodes`, but scrolling it must not
        // replace API records.
        if (changed) {
          comments = reuseCommentRecords(comments, next);
          repliesByParent = indexReplies(comments);
          if (settings.cache && watch) {
            snapshotPending = true;
            saveSnapshot();
          }
          syncOverlays();
        }
        if (changed || nodesDiffer) commentNodes = nodes;
      }
      // A scan that found nothing new (the common case while YouTube streams
      // in timestamps, counters and lazy avatars) must not repaint the whole
      // panel. Loading progress is pushed by finishLoading/syncPanel callers.
      // The node map can change without the records changing (a row was
      // replaced by an identical one); that must repaint too, or the next
      // click on that row acts on a detached node.
      if (changed || previousError || nodesDiffer) syncPanel();
      // A fallback that had to wait for the page's comment section now has
      // one: finish the load it promised.
      releaseHeldTarget();
      queueMicrotask(maybeAutoLoad);
    } catch (error) {
      if (!commentError) {
        logError(Codes.COMMENTKIT_EXTRACT, 'comment collection failed', { error });
        showToast(t('commentKit.loadFailed'), { type: 'error' });
      }
      commentError = true;
      syncPanel();
    }
  }

  function finishLoading(reason) {
    placeLoadNode(null);
    loadingTarget = 0;
    loadStalled = reason === 'stalled';
    syncPanel();
  }

  // --- Sources -------------------------------------------------------------

  function liveNow() {
    const player = watch ? page.querySelector(SEL.player) : null;
    const video = player?.querySelector('video');
    return watch && isLiveStream({ page, player, video });
  }

  /** Adopt API records into the shared list: dedupe, keep order, refresh views. */
  function applyApiPages(pages) {
    const incoming = pages.flatMap((page) => page.comments);
    const merged = mergeComments(comments, incoming);
    if (!merged.added) return;
    comments = merged.comments;
    repliesByParent = merged.repliesByParent;
    snapshotPending = true;
    saveSnapshot();
    syncOverlays();
    syncPanel();
  }

  function failApiLoad(target) {
    apiSource = null;
    // `auto` falls back once, silently and without a toast; an explicit API
    // choice keeps the session on the API so a later retry can recover — but
    // it must say so, or the stopped progress bar looks like a finished load.
    if (settings?.source === 'api') {
      loadingTarget = 0;
      loadStalled = true;
      syncPanel();
      return;
    }
    // The fallback continues the interrupted load, so the target the panel
    // already promised still arrives — from the page list this time. The
    // section may not have rendered yet (an early API failure resolves before
    // YouTube builds it), so the target is held and a later native scan
    // releases it instead of losing the load.
    const remaining = fallbackTarget(target, loadState());
    loadingTarget = 0;
    loadStalled = false;
    if (holdTarget('native', loadState(), remaining)) {
      stopSource();
      loader.stop();
      sourceKind = 'native';
      heldTarget = remaining;
      syncPanel();
      return;
    }
    switchSource('native', { target: remaining });
  }

  /** Start a load the fallback had to hold until the section rendered. */
  function releaseHeldTarget() {
    if (!heldTarget || sourceKind !== 'native') return;
    const state = loadState();
    if (!state.targetNode) return;
    const target = heldTarget;
    heldTarget = 0;
    if (state.count >= target) return syncPanel();
    startLoading(target, state);
  }

  async function runApiLoad(target) {
    const source = createInnerTubeSource({
      videoId: id,
      language: () => pageLanguage(document),
      sort: 0,
      tokens: apiReplyTokens,
      // "Load more" continues the session's cursor; only a first load (or one
      // after a reset) starts from the top of the feed.
      resume: apiCursor,
    });
    apiSource = source;
    source.onPage = (page) => {
      recordResult(apiFailures, true);
      if (page.total > 0) apiTotal = page.total;
      applyApiPages([page]);
      // A reply token can arrive on a page whose comments are all duplicates:
      // the list does not change, but an open thread gains its load action.
      if (page.replyTokens.size) replyRevision += 1;
      if (source.exhausted) apiEnded = true;
      apiCursor = { token: source.nextToken(), loaded: source.count };
    };
    try {
      await source.start({ target });
      recordResult(apiFailures, true);
    } catch (error) {
      // The failure counts even when the user stopped the load: the next
      // attempt from a broken API should already prefer the native list.
      recordResult(apiFailures, false);
      if (apiSource !== source) return; // stopped or replaced
      if (loadingTarget) failApiLoad(target);
      else syncPanel();
    } finally {
      if (apiSource === source) {
        apiSource = null;
        apiEnded = source.exhausted;
        if (loadingTarget) finishLoading('target');
      }
    }
  }

  async function loadApiReplies(parentId) {
    if (sourceKind !== 'api' || repliesLoading.has(parentId) || !apiReplyTokens.has(parentId)) return false;
    repliesLoading.add(parentId);
    try {
      // A dedicated, already-finished source: replies need the token map, not
      // a live page load. It shares the session's abort signal so destroying
      // the page cancels an in-flight reply request too.
      const page = await createInnerTubeSource({
        videoId: id,
        language: () => pageLanguage(document),
        tokens: apiReplyTokens,
      }).reply(parentId, { signal: replySignal });
      if (page.malformed) return false;
      // More replies exist only while the "Show more" token keeps arriving;
      // hand the next page's tokens to the same map.
      if (page.more) apiReplyTokens.set(parentId, page.more);
      else apiReplyTokens.delete(parentId);
      const merged = mergeComments(comments, page.comments);
      if (merged.added) {
        comments = merged.comments;
        repliesByParent = merged.repliesByParent;
        snapshotPending = true;
        saveSnapshot();
        syncPanel();
      }
      return true;
    } catch {
      return false;
    } finally {
      repliesLoading.delete(parentId);
    }
  }

  function stopSource() {
    if (apiSource) {
      const source = apiSource;
      apiSource = null;
      source.stop();
    }
  }

  function switchSource(kind, { restart = false, target = loadingTarget } = {}) {
    if (sourceKind === kind && !restart) return;
    // Drop the old adapter first so its finish/abort callbacks cannot touch
    // the new load's state. A held fallback target belongs to the old kind.
    stopSource();
    loader.stop();
    heldTarget = 0;
    loadingTarget = 0;
    sourceKind = kind;
    // Records already merged stay: the panel is one list regardless of source,
    // and the caller's target is what the interrupted load already promised.
    if (target > 0) startLoading(target, loadState());
    syncPanel();
  }

  function startLoading(target, state, { automatic = false } = {}) {
    if (loadingTarget || state.count >= target) return;
    // The API needs no native control; the page list does.
    if (sourceKind !== 'api' && !state.targetNode) return;
    // A finished API feed has nothing left to fetch: report the end instead of
    // starting a load that would immediately stop and look successful.
    if (sourceKind === 'api' && apiEnded) return finishLoading('end');
    if (automatic) autoAttempted = true;
    loadStalled = false;
    loadingTarget = target;
    syncPanel();
    if (sourceKind === 'api') {
      startApiLoading(target);
      return;
    }
    if (!loader.load(target)) finishLoading('target');
  }

  function startApiLoading(target) {
    if (apiSource) return;
    loadStalled = false;
    loadingTarget = target;
    syncPanel();
    runApiLoad(target);
  }

  function currentSourceMode() {
    return preferredSource(apiFailures, settings?.source || 'auto', { watch, live: liveNow() });
  }

  function chooseSource() {
    const wanted = currentSourceMode();
    if (wanted !== sourceKind) switchSource(wanted);
    return sourceKind;
  }

  function maybeAutoLoad() {
    if (!panel || autoAttempted || !settings.loadTarget) return;
    chooseSource();
    startLoading(settings.loadTarget, loadState(), { automatic: true });
  }

  function loadComments() {
    if (loadingTarget) return stopLoading();
    // A manual load supersedes a held fallback target instead of racing it.
    heldTarget = 0;
    const state = loadState();
    const batch = settings.loadTarget || DEFAULT_LOAD_TARGET;
    const target = state.count < batch ? batch : state.count + batch;
    // A manual load is an explicit retry: it clears an automatic fallback lock
    // so the user's chosen source gets another chance. Two more failures lock
    // it again without flicker.
    if (apiFailures.forced) apiFailures = { failures: 0, forced: false };
    chooseSource();
    startLoading(target, state);
  }

  function stopLoading() {
    if (sourceKind === 'api') {
      stopSource();
      loadingTarget = 0;
      loadStalled = false;
      syncPanel();
      return;
    }
    if (heldTarget) {
      heldTarget = 0;
      syncPanel();
      return;
    }
    loader.stop();
  }

  function getTranscript() {
    if (!transcript) return;
    try {
      const { language, segments: current } = readTranscript(transcript);
      transcriptError = false;
      const cached = transcripts.get(id, language);
      if (current.length && (!cached || !recordsMatch(cached, current))) transcripts.put(id, language, current);
      const next = current.length ? transcripts.get(id, language) : cached || [];
      if (recordsMatch(segments, next)) return;
      segments = next;
      syncPanel();
    } catch (error) {
      if (transcriptError) return;
      transcriptError = true;
      logError(Codes.COMMENTKIT_EXTRACT, 'transcript collection failed', { error });
      showToast(t('commentKit.loadFailed'), { type: 'error' });
    }
  }

  const scanComments = debounce(refreshComments, 250);
  const scanTranscript = debounce(getTranscript, 150);

  function bindComments() {
    const next = commentSection(page);
    sectionVisible = Boolean(visible(next));
    if (next === section) return;
    commentsObserver?.disconnect();
    scanComments.cancel();
    commentChangesPending = false;
    section = next;
    if (!section) {
      if (commentNodes.size) commentNodes = new Map();
      return;
    }
    commentsObserver = new MutationObserver((records) => {
      if (!nativeRelevantChanges(records)) return;
      commentChangesPending = true;
      scanComments();
    });
    // Structure only: YouTube rewrites avatar `src`, timestamps and like
    // counters constantly, and none of that changes the extracted comment.
    commentsObserver.observe(section, { childList: true, subtree: true });
    if (!seeded) refreshComments();
  }

  function bindTranscript() {
    const next = watch && settings.transcripts ? transcriptRoot(page) : null;
    canOpenTranscript = Boolean(watch && settings.transcripts && nativeTranscriptButton(page));
    if (next === transcript) return;
    transcript?.removeEventListener('change', scanTranscript);
    transcriptObserver?.disconnect();
    scanTranscript.cancel();
    transcript = next;
    transcriptError = false;
    if (!transcript) {
      if (!settings.transcripts) segments = [];
      return;
    }
    transcript.addEventListener('change', scanTranscript, { passive: true });
    transcriptObserver = new MutationObserver((records) => {
      // Text and `aria-selected` matter here: both can change the transcript
      // without adding or removing a node.
      if (nativeTextChanges(records)) scanTranscript();
    });
    transcriptObserver.observe(transcript, { childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ['aria-selected'] });
    getTranscript();
  }

  function openTranscript() {
    const native = nativeTranscriptButton(page);
    if (native) native.click();
    else showToast(t('commentKit.noTranscript'), { type: 'info' });
  }

  function syncOverlays() {
    if (!watch) return;
    overlays ||= createPlayerOverlays(page, (value) => {
      duration = Number.isFinite(value) ? value : Infinity;
      syncPanel();
    });
    overlays.update(comments, settings);
  }

  function openChanged(open, restoreFocus = true) {
    panelState.setOpen(open);
    if (open) autoAttempted = false;
    syncChrome();
    if (open && restoreFocus) panel?.focus();
    else if (restoreFocus) toggle?.focus();
  }

  const context = {
    page, id, openTranscript, replyThreads,
    commentNode: commentId => commentNodes.get(commentId),
    // The API source answers replies through a stored token; without one (a
    // cached record, or the native list) the row drives the page's own control.
    replySource: (item) => {
      if (sourceKind === 'api') return apiReplyTokens.has(item.id) ? { api: true } : null;
      return nativeReplyTarget(commentNodes.get(item.id));
    },
  };

  function updateHeight() {
    if (!panel) return;
    const height = measuredPlayer?.getBoundingClientRect().height;
    panel.setHeight(panelHeightFor(settings, height));
  }

  function bindPlayerHeight(player) {
    if (player === measuredPlayer) return;
    playerObserver?.disconnect();
    measuredPlayer = player;
    if (player && typeof ResizeObserver === 'function') {
      playerObserver ||= new ResizeObserver(updateHeight);
      playerObserver.observe(player);
    }
  }

  function dockPanel() {
    if (!panel) return;
    const column = watch && page.querySelector(SEL.secondaryInner);
    const dock = visible(column) && window.innerWidth > 760;
    const host = dock ? column : page;
    panel.node.classList.toggle('yp-ck-fixed', !dock);
    if (panel.node.parentElement !== host) {
      const active = document.activeElement;
      const hadFocus = panel.node.contains(active);
      host.prepend(panel.node);
      if (hadFocus) active.focus({ preventScroll: true });
    }
  }

  function dropPanelTranslations() {
    if (panel) disposeTargetsWithin(panel.node);
  }

  function syncChrome() {
    const player = watch ? page.querySelector(SEL.player) : null;
    const video = player?.querySelector('video');
    // Fullscreen belongs to the video: the panel and its opener stay hidden
    // instead of floating over the player.
    const fullscreen = watch && isPlayerFullscreen({ player, video });
    // Live streams discuss in chat: YouTube shows no comment list for the
    // panel to read, so neither the opener nor the panel belongs on the page.
    const live = watch && isLiveStream({ page, player, video });
    const nativeHeader = section?.querySelector(COMMENT_HEADER) || section?.querySelector('#header') || section;
    const headerVisible = sectionVisible && visible(nativeHeader);
    // The panel is a watch-page feature: channel pages must never get the
    // opener, not even next to a post's comments section.
    const sort = watch && !live && headerVisible
      && [...nativeHeader.querySelectorAll(COMMENT_SORT)].find(visible);
    const anchor = watch && !live ? headerVisible ? nativeHeader
      : [...page.querySelectorAll(WATCH_HEADER)].find(visible) || page : null;
    const placeable = Boolean(sort || anchor);
    if (!placeable) {
      toggle?.remove();
      toggle = null;
    } else {
      toggle ||= createToggle(() => openChanged(!panelState.open));
      toggle.classList.toggle('yp-ck-toggle-sort', Boolean(sort));
      toggle.classList.toggle('yp-ck-fullscreen', fullscreen);
      if (sort) {
        if (sort.nextElementSibling !== toggle) sort.after(toggle);
      } else if (toggle.parentElement !== anchor) {
        if (anchor === page) anchor.prepend(toggle);
        else anchor.append(toggle);
      }
    }
    const expanded = String(panelState.open);
    if (toggle && toggle.getAttribute('aria-expanded') !== expanded) toggle.setAttribute('aria-expanded', expanded);
    if (!panelState.open || !placeable) {
      stopLoading();
      bindPlayerHeight(null);
      dropPanelTranslations();
      panel?.destroy();
      panel = null;
      replyThreads.cancel();
      return;
    }
    panel ||= createPanel({
      close: () => openChanged(false),
      makeView: (source, announce) => VIEWS[source](context, announce),
      refresh() { loadStalled = false; refreshComments(true); },
      loadMore: loadComments,
      openSettings: () => openSettings('commentKit'),
      setHeight: (height) => updateFeatureSettings('commentKit', height === null
        ? { heightMode: 'auto' } : { heightMode: 'manual', panelHeight: height }),
      setPinned: (pinned) => updateFeatureSettings('commentKit', { pinned }),
    });
    panel.node.classList.toggle('yp-ck-fullscreen', fullscreen);
    dockPanel();
    bindPlayerHeight(player);
    updateHeight();
    syncPanel();
    queueMicrotask(maybeAutoLoad);
  }

  const resize = debounce(syncChrome, 150);
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('fullscreenchange', syncChrome);
  document.addEventListener('webkitfullscreenchange', syncChrome);

  return {
    scan(next) {
      const repliesChanged = settings && settings.includeReplies !== next.includeReplies;
      if (!settings && next.cache && watch) {
        try {
          const cached = cache.get(id);
          if (cached) {
            comments = next.includeReplies ? cached : cached.filter((comment) => !comment.isReply);
            repliesByParent = indexReplies(comments);
            seeded = true;
          }
        } catch (error) {
          cacheReport(error);
        }
      }
      settings = next;
      if (repliesChanged && !next.includeReplies) replyThreads.cancel();
      bindComments();
      if (repliesChanged) refreshComments(true);
      bindTranscript();
      syncOverlays();
      syncChrome();
    },
    relocalize() {
      toggle?.remove();
      toggle = null;
      dropPanelTranslations();
      panel?.destroy();
      panel = null;
      syncChrome();
    },
    /**
     * A source setting change applies to the live session: the cursor and any
     * in-flight request are dropped, records and open threads survive.
     */
    setSourceMode() {
      // A user choice clears the automatic fallback lock so the new mode is
      // actually honoured again for the rest of this video's session.
      apiFailures = { failures: 0, forced: false };
      switchSource(selectSource(settings?.source || 'auto', { watch, live: liveNow() }), { restart: true });
      autoAttempted = false;
      queueMicrotask(maybeAutoLoad);
    },
    destroy(persist = false) {
      heldTarget = 0;
      stopSource();
      replyController.abort();
      loader.stop();
      bindPlayerHeight(null);
      window.removeEventListener('resize', resize);
      document.removeEventListener('fullscreenchange', syncChrome);
      document.removeEventListener('webkitfullscreenchange', syncChrome);
      resize.cancel();
      scanComments.cancel();
      scanTranscript.cancel();
      saveSnapshot.cancel();
      if (persist) writeCache();
      commentsObserver?.disconnect();
      transcriptObserver?.disconnect();
      transcript?.removeEventListener('change', scanTranscript);
      overlays?.destroy();
      releaseTimecodePreview();
      offTranslate();
      dropPanelTranslations();
      panel?.destroy();
      panel = null;
      replyThreads.cancel();
      toggle?.remove();
    },
  };
}
