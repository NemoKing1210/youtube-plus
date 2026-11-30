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
import { createCommentLoader, createCommentLoadPlacement, loadTargetFor } from './load-comments.js';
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
import { nativeTranscriptButton, readTranscript, transcriptRoot } from '../../core/transcript.js';

const WATCH = 'ytd-watch-flexy, ytd-watch-grid';
const CHANNEL = 'ytd-browse[page-subtype="channels"], ytd-browse';
const CHANNEL_PATH = /^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)(?:\/|$)/u;
const COMMENT_HEADER = 'ytd-comments-header-renderer, yt-comments-header-renderer';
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

  // Translation settings change the row action itself, so every row has to be
  // rebuilt: open translations are re-created from their session entry.
  const offTranslate = on('settings:translate', () => {
    translateRevision += 1;
    if (settings) syncPanel();
  });

  function loadState() {
    const ready = sectionVisible;
    const count = commentNodes.size;
    return { ready, count, targetNode: ready ? commentLoadNode(section, count > 0) : null };
  }

  function flushCommentChanges() {
    if (!commentChangesPending) return;
    scanComments.cancel();
    refreshComments();
  }

  const replyThreads = createReplyThreads((parentId) => {
    flushCommentChanges();
    return {
      count: repliesByParent.get(parentId)?.length || 0,
      targetNode: nativeReplyTarget(commentNodes.get(parentId)),
    };
  }, () => {
    replyRevision++;
    syncPanel();
  });

  const placeLoadNode = createCommentLoadPlacement();
  const loader = createCommentLoader(() => {
    // Native pagination can replace its continuation before the debounced snapshot is ready.
    flushCommentChanges();
    return loadState();
  }, placeLoadNode, finishLoading);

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
    const state = section ? loadState() : { targetNode: null };
    // The header count renders after the section, so resolve the shown target
    // here instead of freezing it when loading starts.
    const target = loadingTarget > 0 ? loadTargetFor(loadingTarget, commentTotal(section)) : 0;
    const count = target > 0 ? Math.min(commentNodes.size, target) : commentNodes.size;
    panel.update({
      settings, watch, comments, commentNodes, duration, segments, canOpenTranscript,
      repliesByParent, replyRevision,
      filterAction: getFilterAction(), filterRevision: getFilterRevision(),
      filterActive: isFilterActive('panel'),
      translateRevision,
      video: watch ? page.querySelector(SEL.player)?.querySelector('video') : null,
      commentsAvailable: Boolean(section), canLoadComments: Boolean(state.targetNode),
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
      const changed = !recordsMatch(comments, next);
      // A section that has not rendered yet never takes over the node map.
      const takeNodes = next.length > 0 || !seeded || force;
      const nodesDiffer = takeNodes && (commentNodes.size !== nodes.size
        || [...nodes].some(([key, node]) => commentNodes.get(key) !== node));
      if (takeNodes) {
        seeded = false;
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

  function startLoading(target, state) {
    if (loadingTarget || !state.targetNode || state.count >= target) return;
    autoAttempted = true;
    loadStalled = false;
    loadingTarget = target;
    syncPanel();
    if (!loader.start(target)) finishLoading('target');
  }

  function maybeAutoLoad() {
    if (!panel || autoAttempted || !settings.loadTarget) return;
    startLoading(settings.loadTarget, loadState());
  }

  function loadComments() {
    if (loadingTarget) return loader.stop();
    const state = loadState();
    const batch = settings.loadTarget || DEFAULT_LOAD_TARGET;
    startLoading(state.count < batch ? batch : state.count + batch, state);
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
    commentNode: (id) => commentNodes.get(id),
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
      loader.stop();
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
    destroy(persist = false) {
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
      offTranslate();
      dropPanelTranslations();
      panel?.destroy();
      panel = null;
      replyThreads.cancel();
      toggle?.remove();
    },
  };
}
