import { on } from '../../core/bus.js';
import { Codes, logError } from '../../core/debug.js';
import { registerFeature } from '../../core/features.js';
import { getFeatureSettings, updateFeatureSettings } from '../../core/settings.js';
import { getValue, setValue } from '../../core/storage.js';
import { t } from '../../i18n/index.js';
import { showToast } from '../../ui/toast.js';
import { createCommentCache } from './cache.js';
import { createCommentPage, resolvePage } from './page.js';
import { createPanelState } from './panel-state.js';
import { commentKitFields, commentKitTab } from './settings.js';
import { createTranscriptCache } from '../../core/transcript.js';

let settings;
let panelState;
let session;
let identity;
let reported = false;
// One storage key per video (plus a small index): a save re-serialises only the
// video that changed instead of every cached video.
const cache = createCommentCache(
  (key) => getValue(key),
  (key, value) => setValue(key, value),
);
const transcripts = createTranscriptCache();

function release(persist = false) {
  session?.destroy(persist);
  session = null;
  identity = null;
}

function scan(root = document) {
  if (!settings?.enabled) return;
  try {
    const next = resolvePage(root, location.href);
    if (!next || next.page !== identity?.page || next.id !== identity?.id) {
      // Comments belong to one page, so the session is rebuilt on navigation.
      // The open state is a user preference stored in the settings schema; it
      // deliberately carries over to another video or back from a channel.
      release(true);
      if (next) {
        panelState ||= createPanelState(
          () => getFeatureSettings('commentKit').openByDefault,
          (open) => updateFeatureSettings('commentKit', { openByDefault: open }),
        );
        session = createCommentPage(next, panelState, cache, transcripts);
        identity = next;
      }
    }
    session?.scan(settings);
    reported = false;
  } catch (error) {
    if (reported) return;
    reported = true;
    logError(Codes.COMMENTKIT_RENDER, 'comment kit render failed', { error });
    showToast(t('commentKit.renderFailed'), { type: 'error' });
  }
}

registerFeature({
  id: 'commentKit',
  order: 40,
  fields: commentKitFields(),
  tabs: [commentKitTab()],
  init() {
    on('settings:general', (next, prev) => {
      if (next.language !== prev?.language) session?.relocalize();
    });
    on('settings:interface', () => scan());
    // Comment Kit registers its settings listener (order 40) before the filter
    // feature applies its new config (order 45): scan after the current emit has
    // reconfigured the facade, so the panel sees the new action and revision.
    on('settings:commentFilter', () => queueMicrotask(scan));
  },
  apply(next) {
    const previous = settings;
    settings = next;
    // A cache toggle only changes where snapshots go; tearing the session down
    // would drop loaded comments, open threads and replies.
    if (!settings.enabled) release();
    // An imported or edited "open by default" switch immediately reflects on
    // the live panel; the settings core owns the value, so this sync must not
    // persist it (a docked preview may be unsaved).
    if (previous && previous.openByDefault !== next.openByDefault) {
      panelState?.setOpen(next.openByDefault, { persist: false });
    }
    // A source change swaps the adapter inside the live page session; the
    // session itself (records, cache, open threads, scroll) is kept. It runs
    // after `scan()` below has pushed the new settings into the session, or
    // the swap would read the previous mode.
    if (settings.enabled) scan();
    if (previous && previous.source !== next.source && session) session.setSourceMode();
  },
  scan,
  navigate() { scan(); },
});
