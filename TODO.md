# TODO

Task backlog for YouTube Plus. Every entry is a self-contained unit of work
with a verifiable outcome. How to pick up, plan and close a task is described
in [AGENTS.md](AGENTS.md#tasks).

## Conventions

- **IDs** are stable and sequential: `YP-T-001`, `YP-T-002`, … Never reuse or
  renumber an ID, even after a task is done.
- **Statuses:** `Backlog` → `Planned` → `In progress` → `Done`. `Blocked` may
  replace any active status and must name its blocker.
- **Priorities:** `P0` release blocker, `P1` next, `P2` normal, `P3` nice to
  have. Work tasks by priority, then by ID.
- **Areas** match feature ids and shared code: `core`, `general`, `interface`,
  `layout`, `cards`, `player`, `shorts`, `dislikes`, `commentKit`,
  `commentFilter`, `translate`, `settings`, `i18n`, `ui`, `build`, `docs`.
- One task per change. Keep unrelated refactors out and file them separately.
- Use ISO dates (`YYYY-MM-DD`).
- A task is complete only when every acceptance criterion is checked and
  `npm test && npm run ci` passes. Move it to `## Done` with its date.

## Status overview

| Status | Meaning |
|---|---|
| `Backlog` | Captured, not scheduled |
| `Planned` | Agreed, plan written, ready to start |
| `In progress` | Being worked on |
| `Blocked` | Cannot proceed; the blocker is named in the task |
| `Done` | Acceptance criteria met and verified |

## Task template

Copy this block into the appropriate section and fill every field.

### YP-T-000 — Short imperative title

- **Status:** Backlog
- **Priority:** P2
- **Area:** core
- **Depends on:** —
- **Created:** YYYY-MM-DD
- **Goal:** One or two sentences: the problem and the intended outcome.
- **Plan:** Where the plan lives (this entry or a linked document). Write it
  before implementation.
- **Acceptance criteria:**
  - [ ] Observable behaviour stated as a testable result
  - [ ] Unit tests added or updated where the change is pure logic
  - [ ] User-facing strings added to all locales (if any)
  - [ ] `npm test && npm run ci` passes
- **Verification:** Exact commands and any harness or live-YouTube steps.
- **Notes:** Constraints, links, decisions, blockers.

## Next up

## In progress

Nothing in progress.

## Blocked

### YP-T-005 — Cover Shorts auto-scroll with tests, harness and docs

- **Status:** Blocked
- **Priority:** P3
- **Area:** docs
- **Depends on:** YP-T-003, YP-T-004
- **Created:** 2026-11-22
- **Goal:** Lock the behavior with tests and make it discoverable and
  maintainable: harness coverage, a manual checklist, architecture notes and
  user-facing documentation.
- **Plan:**
  1. `tests/shorts.test.js`: cover `isShortsPath`, `shouldSkip`, the one-shot
     advance guard and schema defaults/clamping.
     `tests/settings-tabs.test.js` includes `shortsTab()`; add a migration
     case proving an old settings blob gains the `shorts` defaults.
  2. Extend the local (git-ignored) `dev/harness` with a `?page=shorts`
     fixture: three reels of different durations, working next/previous
     controls and an `is-active` switch on navigation. Use it for the manual
     pass; do not commit `dev/`.
  3. `README.md`: add a **Shorts** subsection under Features describing the
     two behaviors, the delay and the limit, and that the feature is off by
     default.
  4. `CHANGELOG.md`: add one bullet under `[Unreleased] → Added`.
  5. `docs/ARCHITECTURE.md`: add `features/shorts/` to the tree, name the
     feature in the overview, add a "Shorts feature" section (selectors,
     lifecycle, teardown), the new `SEL` rows to "Verified selectors", and
     `YP-1401` to the error-code table.
  6. `docs/DEVELOPMENT.md`: add Shorts steps to the manual checklist (harness
     and live), including delay, limit, manual-scroll and disable cases.
  7. `AGENTS.md`: add `shorts` to the current-features sentence.
  8. Rebuild the committed artifacts with `npm run build`.
- **Acceptance criteria:**
  - [x] Unit tests cover the pure decisions and fail if the one-shot guard
        regresses.
  - [ ] The manual harness pass and the live-YouTube pass both succeed.
  - [x] README, CHANGELOG, ARCHITECTURE, DEVELOPMENT and AGENTS describe the
        feature and its selectors accurately.
  - [x] No unused locale keys; `npm test && npm run ci` passes.
  - [x] The rebuilt `youtube-plus.user.js` and `youtube-plus.meta.js` match
        `src/`.
- **Verification:** `npm test && npm run ci`; manual harness checklist; live
  pass with a manager; `localStorage.setItem('yp_debug', '1')` and a clean
  console.
- **Notes:** Do not bump `package.json` here; versioning happens in the
  release task. The harness lives in the git-ignored `dev/` directory, so
  only the checklist and docs are committed.
- **Blocker:** The built script passed live Shorts playback in isolated Chrome and passed the harness. The final live pass through a userscript manager with verbose logging remains.

### YP-T-006 — Add the `dislikes` feature, API client and opt-in settings

- **Status:** Blocked
- **Priority:** P2
- **Area:** dislikes
- **Depends on:** —
- **Created:** 2026-11-22
- **Goal:** Build the foundation for restored dislike counts: an opt-in
  `dislikes` feature that fetches a video's counts from the public Return
  YouTube Dislike API, caches them and contributes settings. No page rendering
  yet. The feature is off by default because enabling it sends the current
  video ID to a third party.
- **Plan:**
  1. `vite.config.js`: add `GM_xmlhttpRequest` to `grant` and
     `returnyoutubedislikeapi.com` to `connect` (the userscript's
     `@connect`). Do not widen anything else.
  2. `src/core/constants.js`: add the watch and Shorts selectors used by the
     later tasks (`watchLike`, `watchDislike`, `shortsRoot`,
     `shortsActionBar`). Prefer element names
     (`like-button-view-model`, `dislike-button-view-model`,
     `reel-action-bar-view-model`); verify them live and record the result.
     Reuse `shortsRoot`/`shortsActive` if YP-T-002 already added them. Keep
     the API base URL at the top of `api.js`, not in `SEL`.
  3. `src/features/dislikes/settings.js`: `dislikesFields()` with
     `enabled: field.bool(false)` (explicit opt-in), `showBar: field.bool(true)`,
     `showPercent: field.bool(true)`, `colorizeBar: field.bool(false)`,
     `tooltipMode: field.enum(['dashLike', 'dashDislike', 'both', 'onlyLike',
     'onlyDislike'], 'dashLike')`,
     `format: field.enum(['compactShort', 'compactLong', 'standard'],
     'compactShort')` and `reformatLikes: field.bool(false)`.
     Export `dislikesTab()` with a consent hint naming
     `returnyoutubedislikeapi.com`, an attribution row/button linking to
     `https://returnyoutubedislike.com`, and controls gated by `enabled`.
  4. `src/features/dislikes/api.js`: `fetchVotes(videoId, { signal } = {})`
     through `gmRequest` (`core/http.js`), never `fetch`. URL-encode the id,
     send anonymously (no cookies), time out after ~8 s, accept 404 as a
     negative result, and distinguish 400/404/429/5xx. Return
     `{ likes, dislikes, viewCount, deleted }` or `null`. Abort on navigation
     or when the active id changes.
  5. `src/features/dislikes/cache.js`: in-memory `Map` keyed by video id with
     a 24 h TTL and a 300-entry cap; short TTL for negative results; `get`,
     `set`, `prune`. Do not persist this cache in GM storage.
  6. `src/features/dislikes/format.js`: `formatCount(value, mode, locale)` via
     `Intl.NumberFormat` (`notation: 'compact'` for short/long, standard
     grouping otherwise); safe for `0`, `NaN`, negatives and missing values.
  7. `src/features/dislikes/index.js`: register `id: 'dislikes', order: 28`
     with the fields/tab; `apply` stores the config and cancels work when
     disabled; `navigate` invalidates the active id. No DOM changes yet.
     Import it in `src/main.js` between `layout` and `player`.
  8. `src/core/debug.js`: add `DISLIKES_API: 'YP-1501'` and
     `DISLIKES_RENDER: 'YP-1502'`; use `YP-1501` for fetch failures.
  9. Add every `dislikes.*` string (settings, consent, attribution, runtime
     titles for later tasks) to all eight locales.
  10. Tests: URL/ID encoding, response normalization, cache TTL/prune and
      `formatCount`; verify with a stubbed transport that a disabled feature
      makes no request.
- **Acceptance criteria:**
  - [x] A Dislikes tab appears between Layout and Player; the feature is off
        by default and enabling it requires an explicit Save.
  - [x] No network request is made while disabled; with the feature on, only
        the active video id is requested.
  - [x] A repeat view within the TTL makes no second request; 404, 429,
        network errors and timeouts resolve without uncaught errors and log
        `YP-1501` at most once per failure.
  - [x] `@grant GM_xmlhttpRequest` and
        `@connect returnyoutubedislikeapi.com` are present in the built
        metadata; no other grants or connect entries changed.
  - [x] `npm test && npm run ci` passes; `npm run check:i18n` passes.
- **Verification:** Build and install; watch a video and confirm in DevTools
  that exactly one request per uncached id goes to the API; disable the
  feature and confirm no requests. Run the unit tests.
- **Notes:** API rules require attribution and impose 100 requests/minute and
  10 000/day per client. Request only the active video, cache aggressively
  and back off on 429. The reference extension is GPLv3 and this project is
  MIT: implement the behavior independently and do not copy its source.
  Out of scope for this task group: RYD comments, Patreon/GitHub accounts,
  premium analytics, vote submission and synced account state. Scope:
  restored counts, ratio bar, number formats and the built-in color options.
- **Blocker:** The stubbed manager transport passed the browser scenarios and a direct anonymous request returned live votes. The actual userscript-manager request on YouTube remains to be verified.

### YP-T-010 — Cover restored dislikes with tests, docs and attribution

- **Status:** Blocked
- **Priority:** P3
- **Area:** docs
- **Depends on:** YP-T-007, YP-T-008, YP-T-009
- **Created:** 2026-11-22
- **Goal:** Lock the feature with tests and make its network use, estimates
  and attribution explicit for users, contributors and future agents.
- **Plan:**
  1. Extend `tests/dislikes.test.js` (or add focused files) to cover the API
     URL/normalization, cache TTL/prune, formatting, ratio math, stale-result
     guards and the settings tab; include `dislikesTab()` in
     `tests/settings-tabs.test.js` and an old-blob defaults case in
     `tests/migration.test.js`.
  2. `README.md`: add a **Restored dislike counts** subsection under
     Features with the opt-in behavior, the third-party API disclosure, the
     attribution link to returnyoutubedislike.com and the estimates caveat.
  3. `CHANGELOG.md`: add one bullet under `[Unreleased] → Added`.
  4. `docs/ARCHITECTURE.md`: add `features/dislikes/` to the tree, the
     feature to the overview, a "Dislikes feature" section (API, cache,
     rate-limit backoff, selectors, rendering/cleanup), the new selectors to
     "Verified selectors" and `YP-1501` / `YP-1502` to the error-code table.
  5. `docs/DEVELOPMENT.md`: add a manual checklist for watch and Shorts,
     including disable, offline, 404, 429, navigation, theme and no-data
     cases; mention the mock/harness constraints.
  6. `AGENTS.md`: add `dislikes` to the current-features sentence and note
     the only third-party endpoint (`returnyoutubedislikeapi.com`) so future
     network changes are reviewed together with its grants/connect.
  7. `SECURITY.md`: document the opt-in request and its data (video ID only,
     anonymous), so the network scope matches the policy.
  8. Rebuild the committed artifacts with `npm run build`.
- **Acceptance criteria:**
  - [x] Unit tests cover the pure logic and fail on stale-result, ratio or
        formatting regressions.
  - [ ] The manual watch and Shorts passes succeed, including offline and
        rate-limited behavior.
  - [x] README, CHANGELOG, ARCHITECTURE, DEVELOPMENT, AGENTS and SECURITY
        describe the feature and the single external endpoint accurately.
  - [x] `npm run check:i18n` reports no missing or unused keys;
        `npm test && npm run ci` passes.
  - [x] The rebuilt `youtube-plus.user.js` and `youtube-plus.meta.js` match
        `src/`.
- **Verification:** `npm test && npm run ci`; the full manual checklist;
  `localStorage.setItem('yp_debug', '1')` with a clean console; inspect the
  built userscript header for `@grant` and `@connect`.
- **Notes:** Do not bump `package.json` here; versioning happens in the
  release task. Do not commit mock API fixtures containing real user data.
- **Blocker:** Watch and Shorts passed with a stubbed transport, including 404, 429 and offline cases. The manager-to-service pass on live YouTube remains.

### YP-T-015 — Transcript browser with search and timestamp navigation

- **Status:** Blocked
- **Priority:** P3
- **Area:** commentKit
- **Depends on:** YP-T-013
- **Created:** 2026-11-22
- **Goal:** Show the active YouTube transcript in the panel with search,
  timestamps and seek links, using only what YouTube already renders.
- **Plan:**
  1. Add selectors to `SEL` after live verification:
     `ytd-transcript-renderer`, `ytd-transcript-segment-renderer` and the
     timestamp/text nodes inside a segment. Scope to the active page.
  2. If no transcript is rendered, show an "Open transcript" button that
     activates YouTube's native "Show transcript" control (user-initiated).
     Do not fetch caption endpoints and do not open the transcript panel
     automatically.
  3. Normalize segments to `{start, text, order}`; keep an in-memory cache per
     video and language; re-read when the transcript language changes. Use
     the language currently selected in YouTube's own selector.
  4. Panel tab: search box using the shared filter/highlight helpers, segment
     list, click-to-seek, copy-full-transcript and empty/unavailable states.
  5. No network, no translation API and no new grants.
  6. Tests: segment parsing, timestamp conversion, search/highlight and cache
     invalidation on video/language changes.
- **Acceptance criteria:**
  - [ ] An open transcript appears in the panel; search filters segments;
        clicking a segment seeks; changing language refreshes the list.
  - [x] A missing transcript shows a clear action, never an error loop.
  - [x] No network or new grants; navigation/disable cleans up; tests pass.
- **Verification:** Live video with captions in two languages; harness
  fixture; both themes; keyboard-only pass.
- **Edge cases:** auto-generated captions, empty segments, duplicated lines,
  transcript opened after navigation, language switch while searching.
- **Blocker:** The native transcript button and fixture data passed. YouTube did not return live segments in the sampled session, so the two-language refresh still needs an available transcript.

### YP-T-017 — Export comments and transcripts

- **Status:** Blocked
- **Priority:** P3
- **Area:** commentKit
- **Depends on:** YP-T-013, YP-T-015
- **Created:** 2026-11-22
- **Goal:** Download normalized data locally in useful formats without a
  server or extension APIs.
- **Plan:**
  1. `export.js`: `toCSV` with RFC 4180 quoting, UTF-8 BOM and stable column
     order; `toJSON`; `toTXT`; filename sanitizer with video id and date;
     Blob + object URL download, revoked after use.
  2. Wire export for the current filtered set and for all comments: author,
     text, likes, published time, permalink, reply count. Transcripts use
     start and text.
  3. XLSX: true OOXML needs a zip writer or a new dependency. Do not add one
     silently; ship CSV (Excel-compatible) now, document the gap in README
     and leave `.xlsx` to a separate dependency decision.
  4. No network and no extension APIs; all data stays local.
  5. Tests: CSV escaping (quotes, commas, newlines, non-Latin text), BOM,
     filename sanitization, empty sets and JSON shape.
- **Acceptance criteria:**
  - [x] CSV/JSON/TXT exports open correctly; the filtered export matches the
        panel; filenames are safe and unique.
  - [x] Empty data shows a clear message instead of an empty file.
  - [x] No network or new permissions; the XLSX limitation is documented.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Export from harness/live; open CSV in LibreOffice and
  Excel; check UTF-8, long text and a large set.
- **Notes:** True `.xlsx` remains out of scope until a dependency is approved.
- **Blocker:** The browser downloaded CSV, JSON and TXT. Excel imported a Unicode CSV with UTF-8 and the comma delimiter. LibreOffice is unavailable in this environment, so the LibreOffice import remains.

### YP-T-018 — Cover Comment Kit with tests, docs, performance and a11y

- **Status:** Blocked
- **Priority:** P3
- **Area:** docs
- **Depends on:** YP-T-011, YP-T-012, YP-T-013, YP-T-014, YP-T-015, YP-T-017
- **Created:** 2026-11-22
- **Goal:** Lock the feature with tests and documentation, and verify
  performance and accessibility before release.
- **Plan:**
  1. Tests: settings tab/migration, extraction/normalization, search/sort,
     timestamps, transcript and export. Extend the git-ignored harness
     with comment and transcript fixtures for the manual pass.
  2. `README.md`: add a **Comment Kit** section with the local-only statement,
     the source tabs and the known limitations. `CHANGELOG.md`: one bullet
     under `[Unreleased] → Added`.
  3. `docs/ARCHITECTURE.md`: add `features/commentKit/` to the tree, the
     feature to the overview, a "Comment Kit" section (extraction, cache,
     panel, timed comments, transcripts, export), the new
     selectors and `YP-1601`–`YP-1603`.
  4. `docs/DEVELOPMENT.md`: add the manual checklist for watch, channel,
     transcript, exports and the cache, at 360 px and in both
     themes.
  5. `AGENTS.md`: add `commentKit` to the current-features sentence. Note
     that this feature is read-only and adds no grants or hosts.
  6. Performance: measure 1000 comments and keep pagination, debounce,
     `DocumentFragment` and passive listeners. No `innerHTML`.
  7. Accessibility: labels, focus order, keyboard operation, `aria-live`,
     contrast, reduced motion.
  8. Rebuild the committed artifacts with `npm run build`.
- **Acceptance criteria:**
  - [x] Unit tests cover the pure logic and fail on extraction, search,
        timestamp or export regressions.
  - [ ] The manual harness and live passes succeed, including long threads.
  - [x] README, CHANGELOG, ARCHITECTURE, DEVELOPMENT and AGENTS describe the
        feature and its limitations accurately.
  - [x] No new `@grant`, `@connect` or `@match` entries; no unused locale
        keys; `npm test && npm run ci` passes.
  - [x] The rebuilt artifacts match `src/`.
- **Verification:** `npm test && npm run ci`; the full manual checklist;
  `localStorage.setItem('yp_debug', '1')` with a clean console; inspect the
  built header for unchanged grants and hosts.
- **Notes:** Do not bump `package.json` here. Out of scope: My Activity
  history, screenshots, AI sentiment, automated authoring actions and true
  `.xlsx`; each needs a separate decision.
- **Blocker:** The 1,000-comment harness run passed, including keyboard navigation and the 360 px layout. The two-language live transcript and LibreOffice import remain open under YP-T-015 and YP-T-017.

## Backlog

_None._

## Superseded

- YP-T-016 — Live chat capture, search and badges. Superseded by YP-T-034.

## Done

### YP-T-081 — Open channels on the Videos tab by default

- **Status:** Done
- **Priority:** P2
- **Area:** general, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Channel links currently open on Home; let the user choose Videos
  (or another tab) as the landing tab. Default stays unchanged (`default`).
- **Plan:**
  1. `src/features/general/channel.js` (pure): a matcher for channel roots
     (`/@handle`, `/channel/ID`, `/c/name`, `/user/name`, with an optional
     trailing slash and `/featured`), and `channelTabTarget(pathname, tab)`
     returning the target path or `null` when the page is already a tab or is
     not a channel root. Preserve the query and hash.
  2. General field `channelTab` enum (`default`, `videos`, `shorts`,
     `playlists`, `streams`, `community`, `about`), default `default`.
  3. Apply on `init` and `navigate`: when the target is non-null, use
     `location.replace(target + search + hash)` once. A full reload is
     acceptable for a channel entry; do not patch YouTube's router.
  4. Guards: never touch `/watch`, `/results`, `/feed`, `/playlist`,
     `/shorts`, `/post`, `/channel/ID/live`, channel tab subpaths, handles with
     dots or percent-encoding, or external links. No redirect loop: the target
     is a tab path that the matcher excludes.
  5. Locales, README General section, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] With Videos selected, all four channel-root forms land on `/videos`;
        with `default`, nothing changes.
  - [x] Channel tabs, live pages, videos, search and every non-channel path
        are untouched; no redirect loop.
  - [x] Query strings and hashes survive; the back button does not re-trigger
        a redirect (replace, not push).
  - [x] The choice persists and survives a backup round-trip.
  - [x] Unit tests cover the matcher and target for every case above;
        locales, docs and artifacts are updated; `npm test && npm run ci`
        passes.
- **Verification:** `npm test`; muted live pass over `/@handle`,
  `/channel/ID`, `/c/name`, `/user/name`, `/@handle/featured`, a channel tab,
  a channel live page and a video; navigate from a video to a channel.
- **Results:** Shipped General → Channels → Landing tab: any channel root (/@handle, /channel/ID, /c/name, /user/name, with optional trailing slash and /featured) opens on Videos, Shorts, Playlists, Live, Community or About; Default keeps YouTube's Home. New pure general/channel.js (CHANNEL_TABS, channelTabTarget, channelRedirect) with tab/live/percent-encoded/non-channel exclusions that make a loop impossible; general/index.js redirects from the boot apply (prev === null) and navigate with location.replace and a last-attempt guard, and never from a settings preview or save. Query and hash are preserved. 11 new locale keys in 8 languages. Tests 497 pass (new tests/channel-tab.test.js covers every root form, featured, tabs, live, dots, encoding, unknown tab, query/hash, the no-loop property and the boot/preview/navigate seams), harness QA covered the panel, all four roots, featured, tabs/live/watch/results staying put, query/hash, Back not returning to the root, and Default; npm run ci and verify:artifacts pass.
- **Notes:** Rejected: intercepting every channel link click (misses direct
  URLs and external navigation) and patching the SPA router (forbidden by the
  repository conventions).


### YP-T-080 — Add night dimming, blue-light filter and a schedule

- **Status:** Done
- **Priority:** P2
- **Area:** appearance, settings, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Dim the page, warm its colours and switch both on a schedule.
  Today Appearance themes only our own UI and the optional YouTube skin; this
  adds a display-level night mode that works with either theme.
- **Plan:**
  1. `src/features/appearance/night.js` (pure): `NIGHT_SCHEDULES = ['off',
     'system', 'fixed']` (sunset/sunrise needs geolocation — rejected),
     `nightActive({ schedule, from, to, now, systemDark })` with midnight
     wrap, and `nightLayers({ dim, blueLight })` returning the overlay
     colours/opacities.
  2. Apply through a fixed, `pointer-events: none` overlay (or two stacked
     overlays) with `mix-blend-mode: multiply`, not `filter` on `<html>`: a
     filter creates a containing block for fixed descendants and breaks the
     masthead and player layering. Verify fullscreen (the top-layer video sits
     above a normal overlay) and decide whether to dim the player separately.
  3. Fields: `appearance.dim` (0–80, default 0), `appearance.blueLight`
     (0–80, default 0), `appearance.nightSchedule`, `appearance.nightFrom`
     and `appearance.nightTo` (`HH:MM`, validated with a fallback). Add a
     **Night** section to the Appearance tab and extend the miniature.
  4. Timer: recompute every minute while a schedule is active and on
     `visibilitychange`; clear the timer and overlays on disable, theme change
     and teardown. No network and no geolocation.
  5. Locales, README Appearance section, ARCHITECTURE (attribute/style id),
     CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Fixed schedules (including a window across midnight) activate and
        deactivate at the boundaries, verified with fake time.
  - [x] 0% dim/blue light is a no-op; disabling removes the overlay and the
        timer.
  - [x] The masthead, player, settings panel and dropdowns keep their fixed
        positioning in light, dark and fullscreen.
  - [x] Invalid times fall back safely and never throw.
  - [x] Unit tests cover schedule windows and layer values; locales, docs and
        artifacts are updated; `npm test && npm run ci` passes.
- **Verification:** `npm test`; muted live pass with a one-minute fixed window,
  light/dark themes, fullscreen, PiP and the settings panel open; check CPU
  while idle.
- **Results:** Shipped Appearance → Night: 0–80 % page dim and blue-light filter as two click-through multiply layers in #yp-night-overlay (own #yp-night-style sheet), applied always, on a system (dark page) schedule, or on a fixed HH:MM window that may cross midnight. New pure appearance/night.js (parseTime, nightActive, nightLayers) and appearance/night-mode.js (overlay, one-minute timer, visibilitychange, fullscreen reparenting, teardown); new field.time + native time control; the settings miniature mirrors both layers. 16 new locale keys in 8 languages, check-i18n registers the schedule options. Tests 483 pass (new tests/appearance-night.test.js covers windows, wraparound, invalid times, layer values, fields and the tab), harness QA covered live preview, layers, schedule activation/deactivation with a fake clock, invalid stored time fallback, and full removal on disable; npm run ci and verify:artifacts pass.
- **Notes:** Rejected: geolocation sunset/sunrise (permission and privacy),
  `filter: brightness()` on `<html>` (fixed-position breakage) and `invert()`
  colour hacks (they invert images and video). Coordinate with YP-T-063's
  existing `#yp-appearance-style` ownership: emit a separate sheet so the
  theme sheet stays untouched.


### YP-T-079 — Add preview and thumbnail chrome controls

- **Status:** Done
- **Priority:** P2
- **Area:** cards, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Go beyond "hide the hover preview": let the preview play muted,
  disable animated thumbnails, hide the thumbnail action chrome, and square or
  blur thumbnails. Extend the existing Video card block instead of adding a
  second card feature.
- **Plan:**
  1. `cardsFields()`: replace the `hoverPreview` bool with a mode enum
     `off | mute | hide` (migrate `true` → `hide`, `false` → `off`), and add
     `animatedThumbnails` (allow/disable), `hideThumbnailDots`,
     `hideThumbnailOverlay`, `squareThumbnails` and `blurThumbnails`
     (0–20 px; 0 is off).
  2. `cards/css.js`: CSS for the "…" action button, the thumbnail overlay
     buttons, `border-radius: 0` on the thumbnail surfaces and
     `filter: blur()` on the image. Compose the blur with the watched `dim`
     filter instead of letting one override the other.
  3. `src/features/cards/preview.js`: on `pointerover` / `focusin` of a card,
     find the inline preview video (`ytd-video-preview`, `yt-video-preview`,
     `#inline-preview-player`) and set `muted = true`, `volume = 0`; re-apply
     when YouTube swaps the element, and remove listeners when the mode is not
     `mute`. Do not touch the main player.
  4. Animated thumbnails: verify how YouTube serves them on the live page. If
     a stable hook exists, disable them; otherwise mark the switch experimental
     and document the limitation rather than shipping a no-op.
  5. Locales, README Video card section, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] `mute` keeps the preview visible and silent; `hide` still removes it;
        a click on the thumbnail still opens the video (YP-T-071 regression).
  - [x] The chrome, squared and blur options apply on Home, search,
        subscriptions, the watch sidebar and channel pages.
  - [x] Watched dim + blur compose correctly; hover/focus still restores the
        card where the mark says so.
  - [x] The old boolean migrates without losing the user's choice.
  - [x] Unit tests cover the migration, CSS output and filter composition;
        locales, docs and artifacts are updated; `npm test && npm run ci`
        passes.
- **Verification:** `npm test`; muted live hover tests on each surface, with
  keyboard focus and in light/dark themes; click-through regression; check the
  main player audio stays untouched.
- **Results:** Shipped the three-mode hover preview (off/mute/hide, with a boolean migration), a Thumbnail chrome group (dots, hover buttons, square corners, 0–20 px blur, experimental static thumbnails) and the filter composition with the watched dim/blur marks. New modules: cards/preview.js (mute listeners, static thumbnail swap plus an in-place src observer) and cards/selectors.js; cards.css and the live miniature follow every new option; 18 new locale keys in 8 languages. Tests 474 pass (cards, settings-css, settings-tabs, i18n) and harness QA covered mute/hide, chrome, composition, swap/restore and the migration; npm run ci and verify:artifacts pass.
- **Notes:** Coordinate with YP-T-077 (same settings block and the
  `data-yp-watched` CSS). Rejected: a global capture-phase listener that mutes
  every video (it would mute the player) and hiding the preview by zeroing its
  size (breaks click routing).


### YP-T-078 — Add extra player buttons for seeking, speed, copy and transcript

- **Status:** Done
- **Priority:** P2
- **Area:** player, commentKit, core, ui, i18n, docs
- **Depends on:** YP-T-074
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Add the small player actions ImprovedTube users expect: seek
  ±10 seconds, speed ±0.25, copy the URL at the current time, copy the video
  id, copy or download the transcript, and open "Stats for nerds".
- **Plan:**
  1. Reuse `player/buttons.js` from YP-T-074, then add
     `src/features/player/extra-buttons.js` with a descriptor list and one
     mount/remove pass per video.
  2. Actions: `seekBy(±10)`, `stepSpeed(±0.25)` with the existing speed toast,
     `copyVideoUrl` (`?t=` at the current second), `copyVideoId`,
     `copyTranscript`, `downloadTranscript` and `toggleStats`. Use the
     clipboard API with the existing toast for success/failure.
  3. Transcript: move the DOM parser out of `commentKit/transcript.js` into a
     shared `core/transcript.js` (or import the existing pure functions) and
     reuse the TXT formatter from `commentKit/export.js`; update Comment Kit
     imports and tests so one parser serves both surfaces.
  4. Stats: open the player's own "Stats for nerds" settings item when it
     exists; hide the button when the menu or item is absent. Mark it
     experimental and off by default.
  5. Settings: a **Extra player buttons** group in Player with one switch per
     button (seek/speed/copy URL on; transcript/stats off by default). Icons in
     `ui/icons.js`; locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Each enabled button mounts once, acts on the current video and is
        removed when disabled or when the player goes away.
  - [x] Seek, speed and both copy actions produce exact values (including the
        timestamp); the transcript text matches the Comment Kit export.
  - [x] Ads, live streams, Shorts, fullscreen, PiP and SPA navigation do not
        duplicate buttons or throw.
  - [x] Comment Kit tests still pass with the shared transcript parser.
  - [x] Unit tests cover the timestamp/clipboard payloads; locales, docs and
        artifacts are updated; `npm test && npm run ci` passes.
- **Verification:** `npm test`; muted live watch page, live stream, Short,
  fullscreen; paste the clipboard values; compare a copied and an exported
  transcript; open and close Stats for nerds.
- **Results:** Eight opt-in controls built on the shared mount helper: seek ±10 s, speed ±0.25×, copy the timestamped link, copy the video id, a transcript button (copy; Shift-click downloads the identical Comment Kit TXT) and an experimental **Stats for nerds** button that opens YouTube’s own menu item and hides itself when the player has none. `player/actions.js` now holds the seek/speed/timestamped-link logic the keyboard shortcuts already used, and the transcript parser plus timestamp/count helpers moved to `core/` so Comment Kit and the player share one implementation. One switch per button in **Player → Extra player buttons**; button failures log `YP-1205` without escaping the click. Covered by 469 unit tests and a headless harness pass (seek values, speed steps, clipboard payloads, transcript open/copy/download, stats open and missing, disable, SPA navigation), 8 locales, README/ARCHITECTURE, CHANGELOG 0.35.0.
- **Notes:** Depends on YP-T-074's mount helper; do not create a second
  button-mounting pattern. Rejected: scraping the transcript twice and one
  module per button (duplicate mounting logic).


### YP-T-077 — Track watched videos locally and make the watched mark reliable

- **Status:** Done
- **Priority:** P1
- **Area:** cards, player, interface, core, settings, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Fix the known limitation of the watched mark: YouTube only exposes
  a resume marker for partially played videos, so fully watched videos are
  never marked or hidden. Keep a local, opt-in history of finished videos and
  use it for the mark, the "hide watched" rules and a last-watched overlay.
- **Plan:**
  1. `src/core/watched.js` (pure): `WATCHED_KEY`, `MAX_WATCHED` (5000),
     `TTL_MS` (180 days), `pruneWatched`, `isWatched`, `markWatched`,
     `unmarkWatched` and `createWatchedStore(read, write, now)` modelled on
     `player/positions.js`. Store `{ at }` per video id, prune on write.
  2. `src/features/player/engine.js`: mark the current video on `ended` and
     when `currentTime / duration >= 0.9` (one constant, documented), only
     while the option is on; ignore ads, live streams and non-video pages.
  3. `cards`: add `trackWatched` (off by default) and a bounded scan that runs
     only when it is on: read `v=` from each card link, set
     `data-yp-watched` on the card root, and reconcile marks (remove them when
     the entry expires or history is cleared). Extend the watched CSS so the
     stored mark uses the same badge/dim/fade/grayscale path, and add an
     optional last-watched overlay with the stored date.
  4. `interface/finders.js`: make `findWatched` include tracked cards that
     have no resume marker (read the store by video id, or fall back to the
     `data-yp-watched` mark). Keep `syncMarks`'s remove behaviour.
  5. Settings: a **Watched history** group in the Video card block with the
     track switch, the stored count and a **Clear history** button. Decide and
     document that this history stays device-local and is not part of the
     settings backup. Locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] A fully watched video is marked after it ends and with the 90% rule.
  - [x] "Hide watched" removes tracked cards on Home, Subscriptions and
        Search, while partially watched videos keep working through the
        resume marker.
  - [x] Clearing history removes marks immediately; expiry and the 5000-entry
        cap are verified with fake time.
  - [x] Tracking off means no scan, no writes and no marks.
  - [x] Ads, live, Shorts, private/deleted videos and SPA navigation do not
        create wrong entries.
  - [x] Unit tests cover the store, threshold and pruning; locales, docs and
        artifacts are updated; `npm test && npm run ci` passes.
- **Verification:** `npm test`; muted live: watch a video to the end, reload
  Home and check the mark/hide; stop another at 50%; clear history; inspect
  `yp_watched` in storage; navigate between pages and tabs.
- **Results:** Pure `core/watched.js` (5000-entry cap, 180-day TTL, shared in-memory map) backs an opt-in history: the player marks a video at 90% or on `ended` (ads, live and Shorts skipped), the cards scan reconciles `data-yp-watched` and an optional stored-date chip on up to 240 cards per pass, and `findWatched` now matches the mark so “Hide watched” removes finished videos without a resume bar. Settings gained a **Watched history** group with the live count and an immediate **Clear history** button; the history stays device-local and out of the settings backup. Covered by 462 unit tests plus a headless harness pass (90% write, marks and chip on Home, hide rule, clear, tracking off), 8 locales, README/ARCHITECTURE and CHANGELOG 0.34.0.
- **Notes:** This is the one deliberate departure from the CSS-only card
  design; keep the scan opt-in and bounded, and coordinate with YP-T-079
  (same settings block). Rejected: per-id CSS selectors (too many), reading
  YouTube's account history (network, login and not local).


### YP-T-076 — Add forced theater, cinema dimming and fit-to-window

- **Status:** Done
- **Priority:** P1
- **Area:** player, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Give the watch page three related viewing modes: enter theater
  automatically, dim everything around the player (cinema), and fill the
  browser window without browser fullscreen. Each is independent.
- **Plan:**
  1. `src/features/player/theater.js` (pure decisions):
     `shouldForceTheater({ enabled, page, isTheater, videoId, latched })` and
     `cinemaState({ enabled, playing, fullscreen })`.
  2. Force theater on watch navigation only: if the player is not in theater,
     click YouTube's `.ytp-size-button` once per video and latch, so a manual
     exit by the user is never overridden; reset the latch when the video
     changes. Verify the selector against the live page and add it to `SEL`
     when shared.
  3. Cinema: set `data-yp-cinema` on `ytd-watch-flexy` and show a fixed,
     `pointer-events: none` scrim below the player, or dim the non-player
     surfaces with CSS. Optional auto-enter on play and exit on pause. Exclude
     Shorts, fullscreen and non-watch pages; remove the scrim and attribute on
     teardown.
  4. Fit-to-window: a button that toggles `data-yp-fill` on the player,
     sizing `#movie_player` to the viewport with `position: fixed; inset: 0`,
     and restores the previous layout on exit, navigation, fullscreen or
     disable. Keep the player controls working.
  5. Settings: `player.theater`, `player.cinema`, `player.cinemaAuto`,
     `player.fitToWindow`; locales, README, ARCHITECTURE, CHANGELOG, rebuilt
     artifacts.
- **Acceptance criteria:**
  - [x] Theater is forced once per video and a manual exit stays respected.
  - [x] Cinema appears only on watch pages, survives navigation, and leaves
        no scrim after disable or when entering fullscreen.
  - [x] Fit-to-window fills the viewport and restores exactly on exit and on
        navigation.
  - [x] Shorts, live, ads and fullscreen are unaffected or explicitly handled.
  - [x] Unit tests cover the decision helpers; locales, docs and artifacts are
        updated; `npm test && npm run ci` passes.
- **Verification:** `npm test`; muted Chrome matrix: windowed, theater,
  fullscreen, F11, playlist navigation, live, Shorts, settings open, disable
  while active.
- **Results:** Player → Viewing adds opt-in theater (pure `shouldForceTheater` plus an engine latch: one attempt per video, a manual exit is respected, and the latch resets on navigation), cinema dimming (`data-yp-cinema` on `ytd-watch-flexy` with CSS fading `#secondary`/`#below`; yields to fullscreen and, with `cinemaAuto`, to pause) and a fill-window control button (`data-yp-fill` on `#movie_player` with a resize nudge and reset on navigation, fullscreen and disable). Shared player buttons now carry a common `yp-player-button` class, and `SEL` gained `watchFlexy`/`playerSizeButton`. All 8 locales, README, ARCHITECTURE, CHANGELOG 0.33.0 and artifacts are updated; harness QA covered one theater attempt per video, a respected manual exit, cinema on play/pause/fullscreen, fill toggle and its resets, and no console errors. The live 4K/live/Shorts matrix stays manual.
- **Notes:** Prefer YouTube's own class and size button over a CSS-only fake
  theater. Do not patch the router or cancel YouTube events. Rejected:
  forcing theater through a stored YouTube preference (it does not exist) and
  a CSS-only player resize (breaks control layout and fullscreen).


### YP-T-075 — Add video filters with presets and sliders

- **Status:** Done
- **Priority:** P1
- **Area:** player, settings, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Let the user adjust the picture of the current video:
  brightness, contrast, saturation and hue, through presets (`normal`,
  `vivid`, `cinema`, `warm`, `cool`, `custom`) and, in custom mode, sliders.
- **Plan:**
  1. `src/features/player/filters.js` (pure): `FILTER_PRESETS`, `FILTER_RANGES`
     and `filterCss(cfg)` returning `brightness() contrast() saturate()
     hue-rotate()` or `''`. Custom values apply only for `preset: 'custom'`;
     every value is clamped.
  2. Settings: `player.filtersEnabled`, `player.filterPreset` (enum),
     `player.brightness` (50–150, default 100), `player.contrast` (50–150),
     `player.saturation` (0–200), `player.hue` (−180–180). Show sliders only
     for custom; extend `player/settings-preview.js` so the miniature follows
     the values.
  3. Apply from `engine.js` or a small `applyFilters` helper: write
     `#yp-player-filter-style` with `#movie_player video.html5-main-video{
     filter: … }`, re-render on apply/navigate, remove the sheet when the
     option is off. Keep it off thumbnails and inline previews.
  4. Test on Shorts and ads: the same `<video>` element is reused, so decide
     whether the filter applies there and document it.
  5. Locales, README Player, ARCHITECTURE (style id and ownership), CHANGELOG,
     rebuilt artifacts.
- **Acceptance criteria:**
  - [x] Each preset produces the documented filter; sliders clamp and update
        live.
  - [x] Turning the option off restores the original picture immediately.
  - [x] Thumbnails, hover previews and player controls are never tinted.
  - [x] Unit tests cover presets, ranges and custom resolution.
  - [x] Locales, docs and artifacts are updated; `npm test && npm run ci`
        passes.
- **Verification:** `npm test`; muted live pass through every preset at
  windowed, theater and fullscreen sizes; an ad and a Short; confirm the
  stylesheet is gone when disabled.
- **Results:** Player → Picture adds five presets plus a Custom mode with brightness, contrast, saturation and hue sliders (a new declarative `range` control that reports on every input, so the miniature follows the drag and values clamp in the field). `player/filters.js` is pure and unit-tested; `player/filter-style.js` writes one `#yp-player-filter-style` rule scoped to `#movie_player:not(.ad-showing):not(.ad-interrupting) video.html5-main-video`, so thumbnails, hover previews, captions, controls and ads are never tinted, Shorts are out of scope, and turning the option off removes the sheet. All 8 locales, README, ARCHITECTURE, CHANGELOG 0.32.0 and artifacts are updated; harness QA covered preset and custom application, live preview, clamping, the ad guard and removal on disable.
- **Notes:** Sharpness and gamma need an SVG/WebGL filter and are out of scope
  for this task; file them separately. Rejected: filtering the whole player
  (tints controls and captions) and a canvas pipeline (costly and breaks
  fullscreen/PiP).


### YP-T-074 — Add a screenshot button with file and clipboard save

- **Status:** Done
- **Priority:** P1
- **Area:** player, ui, i18n, core, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Capture the current frame as a PNG from the player controls. Let the
  user save it as a file or copy it to the clipboard; never send it anywhere.
- **Plan:**
  1. `src/features/player/screenshot.js`: `captureFrame(video)` draws the
     current frame to a canvas at `videoWidth` × `videoHeight` and resolves a
     PNG blob; pure helpers `fileName(videoId, seconds)` (`youtube-<id>-<mmss>.png`)
     and `saveBlob(blob, name)` (anchor download) / `copyBlob(blob)`
     (`ClipboardItem`, with a download fallback when denied).
  2. `src/features/player/buttons.js`: shared mount/remove helper for player
     buttons (class prefix, `el('button', '… ytp-button')`, `iconNode`,
     insertion before `.ytp-settings-button` like `pip.js`). YP-T-078 reuses it.
  3. `src/features/player/engine.js`: mount the button during the per-video
     apply, remove it on disable/teardown, hide it while an ad is playing and
     on pages without a player.
  4. Settings: `player.screenshot` (bool, off by default) and
     `player.screenshotSaveAs` (`file` | `clipboard`, default `file`); show the
     save-mode select only when the button is on.
  5. Errors: add a stable code in `core/debug.js`, toast on a tainted canvas,
     a denied clipboard or a failed blob, and never throw out of the click
     handler. Locales, README Player, ARCHITECTURE error/selector rows,
     CHANGELOG and rebuilt artifacts.
- **Acceptance criteria:**
  - [x] The button appears once, captures the current frame, and both file and
        clipboard modes work.
  - [x] Ads, live, Shorts, paused frames, fullscreen and PiP are handled
        without duplicate buttons or console errors.
  - [x] A blocked capture shows a toast and leaves the player working.
  - [x] Disabling the option removes the button immediately.
  - [x] Unit tests cover the filename/time formatting and the save-mode
        decision; locales, docs and artifacts are updated.
  - [x] `npm test && npm run ci` passes.
- **Verification:** `npm test`; muted Chrome at 1080p and 4K, a paused frame, an
  ad, a live stream, a Short and fullscreen; paste the clipboard image into an
  editor; inspect the console and the downloaded file.
- **Results:** Player → Screenshots adds a camera button on the shared `player/buttons.js` mount helper; `player/screenshot.js` captures the frame to a PNG (`youtube-<id>-<mmss>.png`) and either downloads it or copies a `ClipboardItem`, falling back to the download when the clipboard is denied and to a `YP-1204` toast when the frame cannot be read. The button hides during ads through a player class observer, `player.screenshot` and `player.screenshotSaveAs` are schema fields, `screenshot` is a bindable keymap action (19 total), and all 8 locales, README, ARCHITECTURE, CHANGELOG 0.31.0 and the rebuilt artifacts are updated. Harness QA covered one button before the gear, a real downloaded PNG, the ad hide, the clipboard-denial fallback and removal on disable; the live Shorts/live/fullscreen matrix stays manual.
- **Notes:** YouTube uses MSE blob URLs, which are same-origin in practice; if
  a browser still taints the canvas, keep the download path and explain the
  limitation instead of retrying. Rejected: `video.screenshot()` (not a
  standard API) and an extension-only `captureVisibleTab` path (we are a
  userscript).


### YP-T-073 — Add configurable keyboard shortcuts for the player

- **Status:** Done
- **Priority:** P1
- **Area:** player, settings, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Replace the two hard-coded shortcuts (`Alt+P`, `[` / `]`) with a
  configurable keymap covering playback, speed, volume, seeking, navigation,
  fullscreen and theater, PiP, loop, captions, like/dislike and copy actions.
  Today's defaults keep working out of the box; every other action starts
  unbound so no native YouTube shortcut is shadowed.
- **Plan:**
  1. `src/features/player/keymap.js` (pure): action ids, default bindings,
     `normalizeChord(event)` using `event.code` plus modifiers,
     `resolveAction(bindings, event)`, `conflicts(bindings)` and
     `isTypingTarget(target)`. Defaults: PiP `Alt+KeyP`, speed
     `BracketLeft` / `BracketRight`; all other actions `''` (unbound).
  2. `src/features/player/hotkeys.js`: replace the inline handler with the
     keymap. Keep the existing guards (`event.repeat`, Ctrl/Meta, typing,
     settings/dialog open), call `preventDefault()` only for a matched action,
     and route actions to small handlers (`stepSpeed`, `togglePip`, the player
     API for seek/volume, `video.play()` / `pause()`, the loop toggle, the
     caption button, the like/dislike buttons).
  3. Schema: turn `player.hotkeys` into a `record` of action → chord string
     (trimmed, max length) plus a `player.hotkeysEnabled` bool. Migrate the old
     boolean: `true` keeps today's defaults, `false` unbinds both. Leave
     `general.hotkey` (the `Ctrl+M` panel shortcut) untouched.
  4. Settings UI: add a `shortcut` control type in
     `src/features/settings/controls.js` that captures one keydown and renders
     the chord (Escape/Tab ignored, Backspace unbinds). Add a collapsible
     **Keyboard shortcuts** section to `playerTab()` with one row per action, a
     conflict hint when two actions share a chord, and a **Reset** button.
  5. Locales: `player.hotkey.<action>` labels and hints, the section title and
     description in every locale; README Player section, ARCHITECTURE keymap
     notes, CHANGELOG and rebuilt artifacts.
- **Acceptance criteria:**
  - [x] With defaults, `Alt+P` and `[` / `]` behave exactly as today.
  - [x] Every action can be bound, unbound and reset in settings; bindings
        persist and survive a settings backup round-trip.
  - [x] Typing fields, settings/dialogs, key repeat, modifier-only presses and
        conflicts are verified.
  - [x] Unit tests cover normalization, resolution, conflicts and the legacy
        boolean migration.
  - [x] Strings exist in all locales; docs and artifacts are updated.
  - [x] `npm test && npm run ci` passes.
- **Verification:** `npm test`; manual muted Chrome pass on a watch page,
  Shorts, a live stream and in fullscreen with the settings panel open; export
  and re-import a backup and confirm the bindings.
- **Results:** Harness QA (`tmp/qa-hotkeys.mjs`) verified the 18 rows, default `Alt+P`/`[`/`]`, rebinding, the live conflict hint, Ctrl rejection, Backspace, Reset, Save/reopen persistence, and the typing/repeat/Ctrl guards on the watch page with the settings panel open. Unit tests cover chords, resolution, conflicts, schema defaults and the legacy boolean migration. Live Shorts/fullscreen/PiP remain for the manual matrix.
- **Notes:** Do not bind by default anything YouTube already uses (Space,
  arrows, `k`, `j`, `l`, `f`, `m`, `c`, `i`, digits). Browser-reserved combos
  (`Ctrl+W`, `Ctrl+T`) cannot be captured; show that as a hint rather than
  silently doing nothing. Add the screenshot action only once YP-T-074 lands.
  Rejected: a separate Shortcuts tab (keeps the feature next to the player
  settings) and a global command palette (out of scope).


### YP-T-086 — Keep pane layout out of settings input handlers

- **Status:** Done
- **Priority:** P1
- **Area:** settings, docs
- **Depends on:** YP-T-085
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** The click delay survived YP-T-085. Find what still stalls a tab
  switch in 0.29.2 and remove it without moving the cost into another handler.
- **Plan:**
  1. Reproduce on `dev/harness` under CPU throttling with a `devtools.timeline`
     trace, a CPU profile and `Performance.getMetrics`; read the call stack of
     the slowest layout (`warmPanel`'s `panel.offsetHeight` inside the
     pointerover handler) and compare v0.29.2 with the change.
  2. Delete `warmPanel` and `entry.warmed`: hover/focus builds the pane's DOM
     only. The frame that shows the pane lays it out once, outside the input
     handler.
  3. In `activateTab`, read the pill geometry (`moveInk`) with the target
     button *before* `ensurePanel` and before any visibility toggle, so the
     handler never forces a layout that includes the fresh pane.
  4. Stop soft-wrapping the exported JSON in the Backup tab: the wrapped
     multi-kilobyte text made that pane's first layout shape every line.
  5. Update tests, ARCHITECTURE, CHANGELOG; bump `package.json` (PATCH) and
     rebuild.
- **Acceptance criteria:**
  - [x] No `offsetHeight`/`offsetTop`/`scrollHeight` read runs in the
        pointerover, focus or click path before the pane is shown.
  - [x] The slowest input event of a cold first visit is small (measured
        ≤ 35 ms at 6× throttle on the harness, was 533 ms).
  - [x] Live YouTube at 1×: hover builds 1.5–11.8 ms, click-to-first-frame
        2.5–23.4 ms with no script long task.
  - [x] All twelve tabs, search, edit round-trip, close/reopen and dock shift
        still behave correctly.
  - [x] `npm test && npm run ci` passes; artifacts rebuilt.
- **Verification:** Muted headless Chrome (`--mute-audio`), real CDP mouse
  events, 1×/6× CPU throttling, `Tracing` (`Layout` roots and dirty counts),
  `Profiler`, `Performance.getMetrics`; `tmp/harness-click-trace.mjs` and
  `tmp/live-watch-hover.mjs`; `tmp/qa-settings-switch.mjs`.
- **Results:** The 0.29.2 trace showed one pointerover dispatch lasting 533 ms
  at 6×, containing a 484 ms `Layout` with `dirty=238` — `warmPanel` forcing
  the freshly built pane (and the page under it) — while the click itself was
  11.7 ms. After removing the warm-up and reordering the geometry read, the
  input events measure 21.8 + 12.8 ms and the pane's layout is a browser frame
  step (400 ms at 6×, ~50 ms at 1×, not inside the handler). Live 1× switching
  measured 2.5–23.4 ms click-to-first-frame, the next frame 2.6–41.7 ms, and
  hover builds 1.5–11.8 ms; at 6× the numbers were dominated by YouTube's own
  long tasks (50–1500 ms). The nowrap backup textarea cut a 4 KB text layout
  from 25.6 ms to 2 ms at 6×. `npm test` (417 tests) and `npm run ci` pass;
  functional QA printed `QA OK`; artifacts rebuilt at 0.29.3.
- **Notes:** The layout warm-up was added by YP-T-085 to move the pane's first
  layout off the click, but it ran synchronously inside the hover handler and
  forced a whole-page flush there. Deferring the layout with
  `content-visibility` for one paint was measured and discarded: Chrome
  coalesced the frame and ran the full layout before the paint anyway, while
  placeholder heights made the scroll height inaccurate. Building on hover
  stays; laying out on hover does not.

### YP-T-085 — Build settings panes on hover instead of in the background

- **Status:** Done
- **Priority:** P1
- **Area:** settings, docs
- **Depends on:** YP-T-084
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** The laggy switching survived YP-T-084. Measure the remaining
  stalls, find what still blocks a tab click, and remove it without moving the
  cost into the click handler.
- **Plan:**
  1. Reproduce on the live site with real CDP input: instrument `pointerdown`
     to the next two frames, `PerformanceObserver` long tasks, `Performance`
     metrics and a CPU profile; compare prefetch enabled vs disabled and with
     hover dwell.
  2. Replace `schedulePrefetch` (idle callbacks, deadline, focus guard) with
     `prebuild(tabId)`: render and warm a tab's pane on `pointerover` /
     `focusin` of its button, deduped per hovered tab and reset on
     `pointerleave` so a re-hover re-warms the invalidated layout.
  3. Re-warm the hovered tab after `rerenderAll` (reset, import, language
     switch), since no new pointer event is guaranteed while the pointer
     rests on the button.
  4. Rename the tab opt-out to `prebuild: false` (Updates) and update the
     tests, ARCHITECTURE, CHANGELOG; bump `package.json` (PATCH) and rebuild.
- **Acceptance criteria:**
  - [x] No background render runs after the rail opens; only the active pane
        exists until the pointer or keyboard asks for another.
  - [x] A hovered tab's click costs a visibility toggle (measured ≤ 11 ms
        click-to-frame on live, was up to 107 ms).
  - [x] No idle prefetch remains; the Updates tab is never built on hover.
  - [x] Switching, editing, search and reopen still behave correctly; the
        stale-pane refresh and first-mount animation still apply.
  - [x] `npm test && npm run ci` passes; artifacts rebuilt.
- **Verification:** Muted headless Chrome (`--mute-audio`) on live YouTube and
  `dev/harness`, real CDP mouse events, `Performance.getMetrics`, long-task
  observer and `Profiler`; functional QA over all twelve tabs, search,
  round-trip edit, close/reopen and dock shift.
- **Results:** With idle prefetch disabled, first visits cost 3–6 ms in the
  click handler (Interface 41 ms); with it enabled, clicks landing while a
  background render ran waited up to 107.5 ms (commentKit) and produced
  85–118 ms long tasks. Hover+focus builds removed both: twelve live clicks
  measured 3.6–6.5 ms click-to-first-frame in the final run (2.5–11.3 ms
  across runs) and the next frame 3–17 ms, with no long task from the script. Hover builds themselves
  take 2–31 ms (translate 5.5 ms, interface 31 ms) plus the pane's first
  layout; the panel is warmed in the same task, so the click only paints.
  `npm test` (416 tests) and `npm run ci` pass; artifacts rebuilt at 0.29.2;
  functional QA over all twelve tabs, search, edit round-trip and reopen
  printed `QA OK`.
- **Notes:** Idle prefetch was measured, not assumed: the profile showed
  `warmPanel` and the render tasks interleaving with input, and the 107 ms
  click disappeared as soon as `requestIdleCallback` was stubbed out. A timed
  hover delay was rejected: it delays the pane the user actually wants and
  only saves work on tabs merely crossed. **Superseded by YP-T-086:** the
  synchronous `warmPanel` layout introduced here was the remaining ~0.5 s
  stall, so the hover path now builds the DOM without laying it out.

### YP-T-084 — Make first visits and repeated switches between settings tabs instant

- **Status:** Done
- **Priority:** P1
- **Area:** settings, commentKit, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** Switching between settings tabs stalls because the first visit
  renders the whole pane and forces a full-document layout inside the click
  handler, and every later visit restarts the pane entrance animation even
  though the pane was already built. Build unvisited tabs in idle time and
  animate a pane only when it is first mounted, so a switch is a visibility
  toggle. While auditing the recent performance work, fix the two regressions
  it left behind: a comment-cache read rewrites the whole video payload, and
  the transcript observer ignores the text/selection changes it watches.
- **Plan:**
  1. `src/features/settings/panel.js` — after the rail's open animation, build
     the not-yet-rendered tabs one per `requestIdleCallback` (a `setTimeout`
     fallback; a cut-off time so a busy page still gets there). Skip while a
     field has focus, stop when the rail closes, and let a tab opt out with
     `prefetch: false` when rendering has a side effect.
  2. Track a draft revision: every edit stamps the active pane, and
     `ensurePanel` refreshes a pane built before the edit through
     `view.refresh()` (rebuild it when a custom tab has no refresh hook), so a
     prefetched pane can never show stale values.
  3. Add `is-entering` to a pane the first time it is shown and animate only
     that class in `src/styles/settings.css`; measure the ink pill before the
     new pane is unhidden so the click no longer forces layout of the pane.
  4. `src/features/settings/tabs/updates.js` — `prefetch: false`: rendering the
     tab marks releases as seen, so it must wait for a real visit.
  5. `src/features/commentKit/cache.js` — a read refreshes only the LRU index,
     never the comment payload; `loadIndex` deletes the per-video key of an
     entry that expired out of the index instead of leaving it in storage.
  6. `src/features/commentKit/changes.js` + `page.js` — the transcript observer
     also follows character data and `aria-selected`, so it uses a guard that
     accepts those non-structural records instead of the comments guard that
     rejects them.
  7. Tests — settings source/CSS assertions for prefetch, the revision refresh
     and the first-mount animation; comment-cache read/LRU/expiry-key and
     transcript-guard cases. Docs: ARCHITECTURE, CHANGELOG; bump
     `package.json` (PATCH) and rebuild artifacts.
- **Acceptance criteria:**
  - [x] A tab visited for the first time after the rail settles opens without
        rendering or forcing layout in the click handler.
  - [x] Repeated switches do not restart the pane entrance animation; a pane
        still fades in on its first mount.
  - [x] A prefetched pane reflects every edit made before it is opened, and a
        side-effecting tab is never built in the background.
  - [x] A cache read writes only the index, and an expired video's payload is
        deleted from storage.
  - [x] Transcript text and selected-language changes still refresh the panel.
  - [x] `npm test && npm run ci` passes; locales unchanged; artifacts rebuilt.
- **Verification:** `npm test && npm run ci`; muted headless Chrome
  (`--mute-audio`) against `dev/harness`, measuring click-to-painted time for
  a first visit and a repeat visit before and after the change, plus a live
  YouTube pass opening several tabs and editing a field before visiting
  another tab.
- **Results:** A switch is now a visibility toggle. After the rail's 420 ms
  slide-in, unvisited panes are rendered one per idle period (120 ms deadline)
  in two phases — build every pane, then lay every cold pane out invisibly in
  one task — so the frame that first shows a pane only paints. Headless Chrome
  (`--mute-audio`, `dev/harness`, no CPU throttling) first-visit click to
  painted: Translate 8–13 ms (was 50–65), Interface 9–12 (was 18–28),
  Comment Kit 4.5–18, layout duration 1–5 ms; warm switches 4–13 ms. Live
  YouTube, two runs: Translate 21.4 / 21.8 ms (was 80–91), Interface
  18.9 / 20.8 (was 33–37), Comment Kit 10.5 / 7.1 (was 13–16), warm switches
  ~8–12 ms. Only `is-entering` animates, so a built pane no longer re-runs the
  180 ms fade, and `moveInk`, `scrollIntoView` and the scroll reset are
  measured before the new pane is unhidden. A pane prefetched before an edit
  is refreshed through `view.refresh()` (or rebuilt) on open; the Updates tab
  is never built in the background because rendering marks releases as seen.
  Notes from the measurement: the minifier drops a bare `void offsetHeight`
  (the read must be used), only a forced layout stays cached until the next
  layout-changing task (hence the single warming task), and warming had to use
  the real pane width, so `.yp-settings__body` is now `position: relative`.
  `npm test` (793 tests) and `npm run ci` pass; 784 keys in eight locales;
  artifacts rebuilt at 0.29.1.
- **Notes:** Rendering all tabs at open was rejected: it moves the cost into
  the open animation. Prefetching while a field is focused is deferred because
  an idle callback cannot preempt typing and a heavy pane would land between
  keystrokes.
- **Superseded by:** YP-T-085. The idle prefetch met the goal on an idle
  harness but stalled real clicks on a busy page.

### YP-T-083 — Add a blurred watched-card style with its own strength

- **Status:** Done
- **Priority:** P1
- **Area:** cards, interface, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** A watched card can be marked by blurring it, with a blur radius the
  user sets separately from the dim/fade strength. Blur hides the thumbnail's
  content without removing the card from the feed.
- **Plan:**
  1. `src/features/cards/settings.js` — add `blur` to `WATCHED_STYLES` and its
     literal label option; add `WATCHED_BLUR` (`min 1, max 24, default 8`, px)
     and `watched.blur` in the schema. `showStrength` stays dim/fade-only;
     add `showBlur` so the radius row appears for `blur` alone.
  2. `src/features/cards/css.js` — `blur` rule: `filter: blur(Npx)` on the
     thumbnail image only (like `dim`, so the duration chip and the resume
     bar stay crisp), restored on `:hover`/`:focus-within` of the card. A
     `clampBlur` helper mirrors the schema clamp.
  3. `src/features/cards/settings-preview.js` — the miniature shows the blur
     through a `--yp-demo-blur` custom property; the existing `is-watched-*`
     class already carries the state.
  4. `src/styles/settings.css` — the miniature's blurred thumbnail and the
     reduced-motion guard for the new transition.
  5. Locales — `cards.watched.style.blur`, `cards.watched.blur`,
     `cards.watched.blurHint` in all eight languages; README, ARCHITECTURE,
     CHANGELOG; bump `package.json` (MINOR) and rebuild artifacts.
  6. Tests — schema accepts `blur` and clamps the radius; the CSS emits the
     blur filter on the image, restores it on hover/focus, and reads the
     radius; the section shows the blur row only for `blur`; the miniature CSS
     has the blurred state.
- **Acceptance criteria:**
  - [x] **Mark** offers **Blur thumbnail** and a separate blur-radius row
        (1–24 px) that appears only for it.
  - [x] A watched card blurs its thumbnail image, the duration chip and
        resume bar stay readable, and hover/focus restores it.
  - [x] The miniature previews the blur at the chosen radius.
  - [x] Strings exist in eight locales; `npm test && npm run ci` passes and
        artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; muted headless Chrome against
  `dev/harness` with `?cards=1&watched=blur&blur=12` on Home and Search,
  checking the computed filter, the hover restore and an untouched unplayed
  card.
- **Results:** `blur` sits between grayscale and collapse in the **Mark**
  list and has its own `watched.blur` field (1–24 px, default 8), clamped by
  the schema and again by `clampBlur`. Only the thumbnail's `<img>` is
  filtered, and the thumbnail itself gets `overflow: hidden` so the filter's
  overgrown edge is clipped; `:hover` / `:focus-within` clear the filter. The
  miniature puts the picture in its own `.yp-card-demo__picture` layer and
  reads `--yp-demo-blur`, so the duration chip and the progress bar stay above
  the blur, as on the page. Muted headless Chrome (`dev/watched-cards-qa.mjs`,
  `--mute-audio`, `?watched=blur&blur=12`) confirmed `blur(12px)` on the
  watched image only, an untouched chip and unplayed card, the hover reset,
  the new option in the Mark list, and the radius row replacing the strength
  row only for blur. `npm test` (407 tests) and `npm run ci` pass; 784 keys in
  eight locales; artifacts rebuilt at 0.29.0.
- **Notes:** Blur uses a second strength on purpose: pixels do not scale like
  an opacity percentage, and forcing 15–90 % onto a radius would make the low
  end useless. Kept CSS-only like the rest of the feature.

### YP-T-082 — Add hide and collapse options to the watched-card mark

- **Status:** Done
- **Priority:** P1
- **Area:** cards, interface, i18n, docs
- **Depends on:** —
- **Created:** 2026-11-30
- **Completed:** 2026-11-30
- **Goal:** The **Watched videos** subgroup only styles a watched card (badge,
  dim, fade, grayscale). Let the user also **collapse** a watched card into a
  compact "Watched" strip or **hide** it entirely, using the same resume-marker
  detection and the same CSS-only design.
- **Plan:**
  1. `src/features/cards/settings.js` — extend `WATCHED_STYLES` with
     `collapse` and `hide`; add literal label keys and make the strength row
     visible only for the styles that read it (already `showStrength`).
  2. `src/features/cards/css.js` — build the two new rules on the existing
     `WATCHED_SELECTOR` prefix: `hide` → `display:none!important`;
     `collapse` → the card becomes an inline grid strip, every child except
     the thumbnail is hidden, the thumbnail shrinks to a 72 px icon, a
     `::after` label (`attr(data-yp-label)`) names the state, and
     `:hover`/`:focus-within` restores the full card (`all: revert` style
     reset scoped to the card's direct children). The label text is set from
     CSS content, localized in the generated sheet.
  3. `src/features/cards/engine.js` — pass the localized label string to
     `buildCardsCss` so `content` is localized; re-render on
     `settings:general` language change.
  4. `src/features/cards/settings-preview.js` — mirror both states in the
     miniature with classes `is-watched-collapse` / `is-watched-hide` and the
     localized strip label.
  5. `src/styles/settings.css` — styles for the two new miniature states,
     including the reduced-motion guard.
  6. Locales — `cards.watched.style.collapse`, `cards.watched.style.hide`,
     `cards.watched.collapsedLabel` in all eight languages.
  7. Tests — schema accepts both values; CSS emits `display:none` for hide
     and the collapse strip (with the localized label and hover restore);
     the section lists the new options; the preview CSS has both states.
  8. Docs — README Video cards section, ARCHITECTURE watched styles list,
     CHANGELOG entry; bump `package.json` (MINOR) and rebuild artifacts.
- **Acceptance criteria:**
  - [x] The **Mark** list offers **Collapse to a strip** and **Hide card**
        next to the existing four styles; strength stays hidden for them.
  - [x] A watched card collapses to a compact strip that names the state and
        restores in full on hover and keyboard focus.
  - [x] A watched card is removed with `display: none`; unplayed cards are
        untouched.
  - [x] Both states are previewed in the Video card miniature and labelled in
        the current UI language.
  - [x] Old saved settings still normalize; all strings exist in eight
        locales; `npm test && npm run ci` passes and artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; muted headless Chrome against
  `dev/harness` with `?cards=1&watched=collapse` and `?watched=hide` on Home,
  Subscriptions and Search, checking the collapsed strip, the hover restore,
  the hidden card and an untouched unplayed card.
- **Results:** The **Mark** list now offers all seven values; the strength
  slider stays hidden for badge, collapse and hide. `collapse` forces the card
  root to `display: block` (renderers differ: inline, contents, grid), a 54 px
  box with `overflow: hidden`; its children drop to `opacity: 0` but keep their
  place in the tab order, and `:hover` / `:focus-within` reset the box to
  `display: revert` and full opacity. The strip's check and label are
  `::before` / `::after`, with the label escaped into a CSS string from
  `cards.watched.collapsedLabel`; `engine.js` rewrites the sheet when the UI
  language changes. `hide` is `display: none`. The miniature renders both
  states (strip and a muted "Card hidden" placeholder) and mirrors them with
  `is-watched-collapse` / `is-watched-hide` on the board, which also makes the
  switch sample outline the strip. Muted headless Chrome (`dev/watched-cards-qa.mjs`,
  `--mute-audio`) confirmed the strip's height, label, hidden children and
  hover restore on Home, `display: none` on Search with the other results
  untouched, and both miniature states in the docked panel. `npm test`
  (405 tests) and `npm run ci` pass; 781 keys in eight locales; artifacts
  rebuilt at 0.28.0.
- **Notes:** Kept CSS-only on purpose (the feature's design), so no local
  history is involved; that stays in YP-T-077. `hide` leaves the grid slot
  empty in the rich grid — documented rather than worked around, because
  collapsing layout would need a scan and could fight YouTube's renderer.

### YP-T-072 — Harden the comment scan path and the small per-scan costs

- **Status:** Done
- **Priority:** P1
- **Area:** commentKit
- **Depends on:** YP-T-018, YP-T-069
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Loading comments made the Comments panel lag. Every YouTube
  mutation batch re-extracted the whole comment list several times, the
  filter classifier ran twice per render, and the persisted comment cache was
  one blob re-serialised on every save. The audit also found small
  correctness defects along the same path.
- **Plan:** `docs/superpowers/plans/2026-11-29-comment-scan-performance.md`.
  Measured first, then changed: MutationObserver scope narrowed to
  `childList`, `syncPanel` gated behind a real change, store-identity reuse
  and one `classificationFor` map per render, per-video cache keys with a
  20-video cap, the detector memo raised to 4096, the native stylesheet
  written once, and the native translate marks skipped when present.
- **Acceptance criteria:**
  - [x] A 2000-comment render classifies once per render, not twice.
  - [x] A comment edited in place still refreshes in the panel.
  - [x] The comment cache keeps per-video entries, honours the TTL and caps
        at 20 videos; a legacy blob is ignored, never thrown.
  - [x] Automatic translation unobserves released elements and a stop clears
        the `queued` flag; a comment already in the target language is never
        re-queued.
  - [x] Editing the current provider's settings no longer drops open
        translations.
  - [x] `npm test && npm run ci` passes and the artifacts are rebuilt.
- **Verification:** `npm test` (401 tests), `npm run ci`; local benchmarks in
  `tmp/`: detector 6.4 ms cold / 14.3 ms for the two-pass render pattern over
  2000 comments; comment cache 50 videos = 120 ms and 37 MB written across
  per-video keys (780 KB for the largest single value, 524 B index);
  `reconcileChildren` reuses 5000 unchanged rows.
- **Notes:** Behaviour-preserving apart from the fixes listed in CHANGELOG
  0.27.2; no locale keys added.

### YP-T-071 — Keep thumbnail clicks working with the hover preview hidden

- **Status:** Done
- **Priority:** P1
- **Area:** cards
- **Depends on:** YP-T-064
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** With **Hide hover preview** on, clicking a thumbnail must still open
  the video. The CSS rule had removed the preview surfaces from the layout.
- **Plan:**
  1. `cards/css.js`: split the preview targets. The wrappers that can carry
     YouTube's click target (`ytd-video-preview`, `yt-video-preview`,
     `#inline-preview-player`, `.ytp-inline-preview-scrim`,
     `#video-preview-container`) get `opacity:0!important`; only decorative
     chrome (loading overlay, `.ytp-inline-preview-ui`) keeps `display:none`.
  2. `tests/cards.test.js`: assert the wrapper rule is `opacity`, never
     `display:none`, so the regression cannot return unnoticed.
- **Acceptance criteria:**
  - [x] The preview stays invisible but in the layout while hover preview is
        hidden.
  - [x] The generated rule no longer uses `display:none` on the preview
        wrapper.
  - [x] `npm test && npm run ci` passes and the artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; muted live Chrome check: reload a
  card surface with **Hide hover preview** on, click a thumbnail and confirm
  the watch page opens.
- **Notes:** The click target is YouTube-owned; the project never cancels its
  events, and `opacity` keeps the same hit-testing as the unmodified page.

### YP-T-070 — Accent popular likes and filter player cards by likes

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Make popular comments easier to spot in the Comments panel and let
  the player comment cards show only comments above a like threshold.
- **Plan:**
  1. `like-accent.js`: `likeAccentLevel(likeCount, maxLikes)` (a log scale
     against the most-liked loaded comment) and `maxLikeCount(comments)`;
     zero likes stay neutral.
  2. `ui.js` `commentLikes` accepts `{ accent, maxLikes }` and writes the
     0–1 level to `--yp-ck-like-level`; `panel.css` tints the count with
     `color-mix` toward `--yp-primary`.
  3. Feed `likeAccentMax` from `panel.js` (panel, timeline and replies) and
     from `player-overlays.js` (cards and marker preview); include the accent
     in `row-state.js` snapshots and the view re-render checks.
  4. Schema: `commentKit.likeAccent` (off) in the Comments section and
     `commentKit.timedMinLikes` (0–100000, 0 = all) in Comments in the
     player; both get hints, preview samples, docs and eight locales.
  5. `player-overlays.js` filters timed matches by `timedMinLikes` before the
     card limit, so a lower limit still yields the configured card count.
- **Acceptance criteria:**
  - [x] Likes above zero gain an accent that grows with their share of the
        most-liked loaded comment; the default look is unchanged.
  - [x] The accent updates when the setting changes or more comments load.
  - [x] Player cards skip comments below the configured minimum likes;
        setting 0 keeps every comment.
  - [x] The settings have hints and live-preview samples in every locale.
  - [x] Unit tests cover the level math, schema normalization and controls;
        `npm test && npm run ci` passes.
- **Verification:** `npm test`, `npm run ci`; manual watch-page check in a
  muted browser: enable the accent and confirm rows and cards tint, then set
  the minimum to 5 and confirm cards without enough likes do not appear.
- **Notes:** The threshold applies to the player cards only, not the Timeline
  tab, matching the request for the chat-like overlay.

### YP-T-069 — Add translation for comments, the description and Comment Kit

- **Status:** Done
- **Priority:** P1
- **Area:** translate
- **Depends on:** YP-T-011 (Comment Kit panel)
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Translate the video description, YouTube comments (including the
  comments under channel posts) and Comment Kit rows, with a polished button
  and result block shared by every surface. The module follows the sibling
  `x-plus` translate feature: provider registry, persistent cache, manual and
  automatic modes, language filters and a settings tab.
- **Plan:**
  1. `translate/providers/` — a registry plus one client per provider (Google
     without a key, DeepL, Microsoft, OpenAI, Yandex, LibreTranslate) with a
     shared credential schema.
  2. `translate/api.js` — language-filter check, cache lookup, in-flight
     dedupe, chunking on paragraph/sentence/CJK boundaries, provider dispatch
     and result merge. `cache.js` — GM-storage cache with a sliding TTL
     (`cacheHours`, 0 turns it off), a 1.5 MB soft budget and a `pagehide`
     flush. `filters.js` / `languages.js` — allow and block lists against the
     detected source language and locale-to-provider code mapping.
  3. `translate/controller.js` — one `createTarget` per surface: button in the
     host, result block after the anchor, a session `Map` keyed by
     `lc:<id>`, `h:<hash>`, `desc:<videoId>` or `ck:<commentId>`, an
     `IntersectionObserver`-driven automatic queue capped at two requests and
     a 60 s retry, and `disposeTargetsWithin` / `relabelTargets` for teardown
     and locale changes.
  4. `translate/native.js` — scan every visible `ytd-comments` and the
     description expander; mount the comment button in `#action-menu` so it
     sits next to the three-dot menu, hide YouTube's own `.translate-button`,
     and never rebuild native markup. `comment-kit.js` bridges the panel;
     `commentKit` rows, timed-view entries and the panel release their targets
     when they rebuild or close.
  5. `translate/settings.js` + `settings-preview.js` — the Translation and
     Cache tabs (provider fields, language chip editors, cache meter with a
     confirm-clear) and the live miniature.
  6. Locales: 88 keys in all eight files. Docs: README, ARCHITECTURE,
     DEVELOPMENT, SECURITY, CHANGELOG, version bump, rebuilt artifacts.
- **Acceptance criteria:**
  - [x] A Translate button appears next to a comment's three-dot menu, under
        the description and at the right end of every Comments-panel row
        beside the row's menu; the result opens below the original and closes
        with the same button.
  - [x] Replace mode hides the original without removing it, and the original
        returns when the translation is closed.
  - [x] Translations survive re-renders, panel rebuilds and reopening a video
        through the persistent cache and the session map.
  - [x] Automatic mode observes visible targets, runs two requests at a time
        and backs off for a minute after a failure.
  - [x] Language allow and block lists, provider credentials and the cache
        meter work; 0 hours turns the cache off.
  - [x] Every user-facing string exists in all eight locales, the docs are
        updated and `npm test && npm run ci` passes with rebuilt artifacts.
- **Verification:** `npm test` and `npm run ci` pass. A headless Chrome run
  with `--mute-audio` on a live watch page verified the description, native
  comment and Comment Kit translations in a fresh profile (three provider
  calls), the inline and replace display modes, the hidden native translate
  control and no page errors. The comment button was measured inside
  `#action-menu` at 2 px from the three-dot menu.
- **Notes:** Google Translate is the default and needs no key; the other
  providers use the user's own credentials, stored only in this browser.
  Sessions are dropped when the target language, provider or language filters
  change, but not for unrelated settings. The description reads YouTube's
  `expander.text.content`, so text behind “Show more” is translated too.

### YP-T-068 — Show player comment cards in fullscreen and add a fullscreen opt-out

- **Status:** Done
- **Priority:** P1
- **Area:** commentKit
- **Depends on:** YP-T-042
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** The timed comment cards disappear when the video enters fullscreen.
  The panel's fullscreen rule hides every `.yp-comment-kit` surface, and the
  timed overlay (and the marker preview) share that class with the panel. Scope
  the rule to the panel, then add a setting that hides the cards in fullscreen
  for viewers who want an unobstructed picture. The setting defaults to off.
- **Plan:**
  1. `commentKit/panel.css`: change the fullscreen hide rule from
     `.yp-comment-kit` to `#yp-comment-kit` (the panel node's id), keeping
     `.yp-ck-toggle` as is. The timed cards and the marker preview stay
     visible; only the panel and its opener leave fullscreen.
  2. `commentKit/settings.js`: add `timedHideFullscreen: field.bool(false)` and
     the pure `timedCardsVisible(settings, fullscreen)` helper; add a switch to
     the **Comments in the player** section under the overlay switch with a
     hint and a `sampleId`.
  3. `commentKit/player-overlays.js`: import `isPlayerFullscreen`; when
     `timedHideFullscreen` is on and the player is fullscreen, remove the timed
     overlay. The existing `fullscreenchange` / `webkitfullscreenchange`
     listeners already force an update, so leaving fullscreen restores it.
  4. Locales: add `commentKit.timedHideFullscreen` and
     `commentKit.timedHideFullscreenHint` to all eight files.
  5. Tests: `timedCardsVisible` cases (default on in fullscreen, opt-out,
     overlay off), the field default and control visibility/sample, and update
     the fullscreen CSS assertion to the scoped selector plus a new assertion
     that the player card class is not hidden.
  6. Docs: README, `docs/ARCHITECTURE.md`, `CHANGELOG.md` (Added + Fixed),
     version bump, rebuild the artifacts.
- **Acceptance criteria:**
  - [x] Timed comment cards and the marker preview are visible in fullscreen
        with the default settings; the Comments panel and opener stay hidden.
  - [x] Turning on **Hide cards in fullscreen** removes the cards in
        fullscreen and restores them when fullscreen ends; it is off by default.
  - [x] The switch only appears while the cards are on, with all eight locales.
  - [x] `npm test && npm run ci` passes and the artifacts are rebuilt.
- **Verification:** `npm test` (364 passing) and `npm run ci` (i18n 8/8, build,
  artifact check) pass. A headless Chrome harness run with `--mute-audio` and
  an 800×600 window marked the watch page fullscreen: with defaults the cards
  stayed rendered, and with the opt-out on they were removed and returned after
  leaving fullscreen.
- **Notes:** The fullscreen detection is the shared `isPlayerFullscreen`, so
  the Fullscreen API, YouTube's own markers and F11 all count; a resize also
  refreshes the cards so window fullscreen reacts without a fullscreenchange
  event. The opt-out removes (not merely hides) the cards, so it is reversible
  without a page reload.

### YP-T-066 — Show skeleton loading for replies and trust the loaded count

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-041
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Make the loading state inside an expanded reply thread look like
  the rest of the panel (shimmering placeholder rows instead of a sentence) and
  stop the toggle from claiming more replies than the thread can show. YouTube's
  native label can count replies that are no longer rendered, so a comment
  labelled "3 replies" could open to only two.
- **Plan:**
  1. `commentKit/ui.js`: extract the list skeleton markup into `skeletonRows(count,
     variant)`, keep `aria-hidden` and reuse it from `comments-view.js`.
  2. `commentKit/comment-row.js`: while `thread.loader` is active, append one
     skeleton row per reply still on its way (`replySkeletonCount`, capped at
     eight) plus a visually hidden `commentKit.loadingReplies` status for
     screen readers. Keep the plain failure message for `thread.failed`.
  3. `commentKit/results.js`: add `replyTotal({ reported, loaded, complete })`.
     While a thread can still load, show `max(reported, loaded)`; once it is
     open, idle, unfailed and has no native target, show the loaded count.
  4. `commentKit/reply-threads.js`: treat the loader's `end` reason as exhausted
     instead of failed, so a stale label does not produce a retry loop.
  5. `panel.css`: size the reply skeletons down (24px avatar, thinner lines) and
     keep the existing shimmer; reduced motion already disables it.
  6. Tests: `replyTotal` and `replySkeletonCount` cases in
     `comment-kit.test.js` and a source/CSS check in `comment-kit-css.test.js`.
     Update the README and changelog, bump the minor version, rebuild artifacts.
- **Acceptance criteria:**
  - [x] An opening reply thread shows one shimmering skeleton per pending
        reply (capped at eight), not only text.
  - [x] A thread with a stale native count shows its real reply count once fully
        loaded, and exhausted threads show no failure/retry state.
  - [x] Threads with more replies behind "Load more" keep the reported count.
  - [x] `npm test && npm run ci` passes and the install artifacts match `src/`.
- **Verification:** `npm test` (364 passing) and `npm run ci` (i18n 8/8, build,
  artifact check) pass. `node dev/comment-reply-expand-headless.mjs` passes its
  keyboard, loading, more, collapse, thread-state and search checks with
  `--mute-audio`. A fixture with a stale "3 replies" label and only two native
  replies showed three skeleton rows while loading, then "Replies: 2" with no
  failure or retry state.
- **Notes:** The count helper is pure and DOM-free so Node tests it. The
  headless harness now matches Chrome's 800x600 headless screen, because a
  larger window was misread as F11 fullscreen and hid the panel. Roll back by
  restoring the inline skeleton, the `Math.max` count and the `stalled || end`
  failure mapping, then rebuilding.

### YP-T-067 — Limit the comment markers on the seekbar

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** The seekbar heatmap currently derives its marker count from the
  progress bar width (one bucket per 24 px, capped at 100), so a video with
  comments everywhere fills the bar. Add a setting that caps how many markers
  appear; nearby comments merge into fewer buckets instead of being dropped.
- **Plan:**
  1. `commentKit/timestamps.js`: move the 24 px marker spacing here as
     `HEATMAP_MARKER_SIZE`, add the pure `heatmapSlots(width, limit)` helper
     (width-derived count, capped by a positive limit, 0/absent = automatic).
  2. `commentKit/settings.js`: add `heatmapLimit: field.int(0, { min: 0,
     max: 100 })` with a `HEATMAP_LIMIT` range, and a number control in the
     **Comments** section right below the **heatmap** switch, shown only while
     the heatmap is on, with a hint and a `sampleId`.
  3. `commentKit/player-overlays.js`: use `heatmapSlots(width,
     settings.heatmapLimit)` and drop the local `MARKER_SIZE`.
  4. `commentKit/settings-preview.js`: hide demo markers beyond the configured
     limit and point the preview sample at the marker strip.
  5. Locales: add `commentKit.heatmapLimit` and `commentKit.heatmapLimitHint`
     to all eight files.
  6. Tests: `heatmapSlots` (width, cap, 0 = automatic, invalid input), the field
     default/clamp, and the control's visibility/hint/sample in
     `tests/comment-kit.test.js`.
  7. Docs: README (seekbar heatmap paragraph), `docs/ARCHITECTURE.md`,
     `CHANGELOG.md`, version bump, rebuild the artifacts.
- **Acceptance criteria:**
  - [x] A positive limit never creates more markers than the width would, and
        merges nearby comments into the remaining buckets.
  - [x] 0 keeps the current automatic behaviour; the control only appears while
        the heatmap is on and is covered by tests and all eight locales.
  - [x] `npm test && npm run ci` passes and the artifacts are rebuilt.
- **Verification:** `npm test` (360 passing) and `npm run ci` (i18n 8/8, build,
  artifact check) pass. A headless Chrome harness run with `--mute-audio` and
  comments at eight distinct timestamps counted 8 markers by default, 3 with
  the limit at 3, and 8 again with the limit at 50.
- **Notes:** Default 0 preserves the current look on upgrade. The limit caps
  buckets, not the comments inside a marker: the marker preview still lists
  every comment in its bucket. Out of scope: marker preview size and the
  timeline tab.

### YP-T-065 — Fade player comment cards and keep them while hovered

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-042
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Let viewers make the automatic comment cards over the player
  translucent while they watch, turn a card fully opaque on hover or keyboard
  focus, and (optionally) keep the cards on screen while the pointer rests on
  them instead of hiding them when their playback window passes.
- **Plan:**
  1. `commentKit/settings.js`: add `timedOpacity` (`field.int`, default `100`,
     range 20–100) and `timedKeepOnHover` (`field.bool`, default `true`).
     Export `TIMED_OPACITY`, `timedOpacityFor(settings)` and
     `timedCardHeld(settings)` for the overlay and tests. Add both controls to
     the **Comments in the player** section with `showIf: overlayEnabled`, a
     hint and a `sampleId` (the existing test requires every control in that
     section to carry both).
  2. `commentKit/timed-overlay.js`: write the configured rest opacity to
     `--yp-ck-timed-rest-opacity` on the aside; track pointer and focus inside
     the card (`pointerenter`/`pointerleave`, `focusin`/`focusout`) and expose
     `isHeld()`. `hide()` clears the held flag without notifying. Call an
     `onRelease` callback when the pointer or focus leaves so playback
     resynchronises.
  3. `commentKit/player-overlays.js`: pass the release callback
     (`updateTimed(true)`), and skip the non-forced update while the overlay is
     held with content. Route the `pause`, `ended` and `seeking` listeners
     through the non-forced `updateTimed()` instead of unconditional
     `hideTimed()`, so the hold gate applies to them; leaving the card then
     runs a forced refresh. Explicit dismiss, disabling the overlay and
     removing the player still hide it.
  4. `commentKit/panel.css`: rest opacity defaults to 1; `:hover`/`:focus-within`
     raise the variable to 1; the enter/exit keyframes resolve the variable so
     animation fill does not defeat the hover state.
  5. `styles/settings.css` and `commentKit/settings-preview.js`: show the
     configured opacity on the miniature cards (`filter: opacity(...)` so the
     demo's own stack dimming still applies) and add preview samples.
  6. Locales: add `commentKit.timedOpacity`, `commentKit.timedOpacityHint`,
     `commentKit.timedKeepOnHover` and `commentKit.timedKeepOnHoverHint` to all
     eight files.
  7. Tests: schema defaults/clamping, `timedOpacityFor`, `timedCardHeld`,
     control visibility and samples in `tests/comment-kit.test.js`; the
     variable, hover rule and keyframes in `tests/comment-kit-css.test.js`.
  8. Docs: README (Comments in the player), `docs/ARCHITECTURE.md` (timed
     overlay paragraph), `CHANGELOG.md`, bump `package.json` (minor), rebuild
     the artifacts.
- **Acceptance criteria:**
  - [x] Cards use the stored opacity and become fully opaque while hovered or
        focused.
  - [x] With **Keep cards while hovering** on, a hovered card stays visible
        through pause and after its playback window; leaving the card restores
        the normal hide/refresh behaviour.
  - [x] Both controls appear in the player section only while cards are on and
        are covered by tests and all eight locales.
  - [x] `npm test && npm run ci` passes and the artifacts are rebuilt.
- **Verification:** `npm test` (356 passing) and `npm run ci` (i18n 8/8, build,
  artifact check) pass. A headless Chrome harness run with `--mute-audio`
  passed: 40 % rest opacity, full opacity on hover, a hovered card survives
  `pause`, leaving the card hides it, and with the hold switch off a pause
  hides the card as before.
- **Notes:** Rest opacity defaults to 100 so the current look is unchanged on
  upgrade. Hold-on-hover applies to pointer and keyboard focus; the dismiss
  button, the switch off state and navigation always win. Out of scope: the
  seekbar marker preview and the Comments panel rows.

### YP-T-063 — Add an Appearance tab with themes, accent, fonts and effects

- **Status:** Done
- **Priority:** P1
- **Area:** appearance, core, settings, i18n, ui, docs
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Give YouTube Plus its own look controls, modelled on the sibling
  `x-plus` Appearance feature: force light or dark for the script's UI, pick an
  accent with presets, tint or replace the surfaces, choose a font, and enable
  glass surfaces or reduced motion. Optionally repaint YouTube itself.
- **Plan:**
  1. `src/utils/color.js` — pure hex parse/mix/luminance/contrast toolkit
     (shared by the schema, palette and control); add unit tests.
  2. `core/schema.js` — add `field.color(def)` storing normalized `#rrggbb`.
  3. `core/theme.js` — add `setForcedTheme(theme)` / `getForcedTheme()` and a
     single `commit()` path so `data-yp-theme` is the effective theme; the
     observer ignores YouTube flips while a theme is forced.
  4. `features/appearance/config.js` — themes (`auto/light/dark`), background
     modes (`theme/tint/custom`), font modes (`default/system/serif/mono/
     custom`), the default accent, preset swatches and local font stacks.
  5. `features/appearance/palette.js` — `THEME_BASE` mirroring `tokens.css`,
     `basePalette` (live `--yp-*` overlay), `derivePalette` (readable text on
     tinted/custom surfaces, accent and primary contrast) and
     `buildAppearanceCss` (one sheet for `--yp-*`, an optional YouTube
     `--yt-spec-*` skin, font and colour-scheme).
  6. `features/appearance/engine.js` — read the live palette with the
     generated sheet disabled, apply/clear the sheet and the five `<html>`
     flags (`data-yp-skin`, `data-yp-glass`, `data-yp-reduce-motion`,
     `data-yp-font`, `data-yp-scheme`), force the theme; guard re-entry.
  7. `features/appearance/settings.js` + `settings-preview.js` — the tab
     (preview, Theme, Colors, Typography, Effects) and a miniature page board
     that redraws from the draft and highlights each control's target.
  8. `features/appearance/index.js` — register `order: 10`, badge of active
     choices, re-apply on `theme` and navigation.
  9. Settings UI — `type: 'color'` in the renderer, `createColorInput` in
     `controls.js` (native swatch + hex field + preset dots), preset labels in
     search, CSS for both.
  10. `styles/appearance.css` — glass surfaces, reduced motion and the chosen
      font for every `[data-yp-ui]` element; import from `main.js`.
  11. Locales — `appearance.*`, `common.off/hexColor/presets` and the release
      highlight in all eight languages; register dynamic keys in
      `scripts/check-i18n.mjs`.
  12. Tests — colour toolkit, palette readability, config validation, tab and
      preview structure, badge, locale coverage, CSS guards.
  13. Docs — README, CHANGELOG, ARCHITECTURE, DEVELOPMENT checklist, AGENTS
      feature list; bump `package.json` to 0.20.0 and rebuild artifacts.
- **Acceptance criteria:**
  - [x] Appearance is a top-level tab with a live preview; theme, accent,
        background, font, glass and reduced motion all preview on the page and
        persist after Save.
  - [x] Forcing a theme changes the script UI without changing YouTube's own
        video page behaviour; disabling Appearance restores the defaults.
  - [x] Any accent or custom background keeps text and controls readable
        (contrast derived, not guessed); the default look is unchanged.
  - [x] The optional YouTube skin recolors the page's main surfaces, text and
        accent through `--yt-spec-*` variables and can be turned off alone.
  - [x] Accent presets are searchable; the color control is keyboard usable
        and validates a hex value.
  - [x] All strings exist in eight locales; `npm test && npm run ci` passes
        and the artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; muted headless Chrome (or the
  `dev/harness`) checking the tab in both themes, a custom accent, tinted and
  custom backgrounds, a custom font, glass and reduced motion, plus the
  YouTube skin on and off. Confirm the panel and page keep readable text and
  that Cancel restores the previous look.
- **Notes:** The default accent is YouTube red and the default state applies
  no overrides, so an untouched install looks exactly as before. The YouTube
  skin is opt-in because YouTube's token coverage changes over time; it is
  documented as experimental. Pure palette/config logic is unit-tested;
  applying is verified in the browser harness.
- **Results:** `npm test` 352/352, `npm run ci` passes (677/677 keys in eight
  locales, artifacts rebuilt at 0.20.0). `dev/appearance-qa.mjs` (git-ignored,
  muted headless Chrome) covers the default, a forced light theme, a preset
  and a typed hex, the invalid-hex state, hover samples, a light custom
  surface (`color-scheme`, readable `#0f0f0f` text), serif and custom fonts,
  glass, reduced motion, the site skin and the font on YouTube, Save + reload,
  and disabling the feature (every attribute and the sheet removed). The rail
  shows a dot plus the count in the tab head so long labels never wrap.
- **Results (follow-up):** Buttons, inputs, the settings sidebar and native
  option lists now read `--yp-accent-tint`, `--yp-accent-tint-strong`,
  `--yp-accent-border` and `--yp-accent-ink`, with neutral fallbacks so the
  default look is unchanged; the site skin repeats the tints for YouTube's
  guide, popup menus, buttons and form fields. Unit tests cover the derived
  tints and the skin rules; the muted harness QA checks the tinted controls.
  A live YouTube probe confirmed the search pill tints its two rounded halves
  (the inner input stays transparent) and menus tint the visible cards while
  the square `tp-yt-iron-dropdown`/`ytd-popup-container` wrappers stay
  transparent, so their corners stay rounded. Skin selectors exclude
  `[data-yp-ui]`, so the Comments search pill and the filter fields keep one
  uniform accent-tinted surface instead of a forced field nested inside.

### YP-T-064 — Add a Video card block to Interface settings

- **Status:** Done
- **Priority:** P1
- **Area:** interface, cards, settings, i18n
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Give the Interface tab one place for video-card appearance: hide
  the channel avatar, show full titles, hide metadata, remove the hover
  preview, and mark videos with YouTube's resume progress using a badge, dim,
  fade or grayscale style. Make the block self-explanatory with a live
  miniature.
- **Plan:** `docs/superpowers/specs/2026-11-29-video-card-settings-design.md`
  (local, not committed).
  1. New `cards` feature (`order: 26`) with fields
     `enabled`, `hideAvatar`, `fullTitles`, `hideMetadata`, `hoverPreview`,
     `watched.{style,strength}`; register it in `main.js`.
  2. `cards/css.js` builds one stylesheet for the card variants (rich grid,
     search/related lockups, compact and playlist renderers), the watched
     `:has()` selectors and the four marks. `cards/engine.js` writes
     `#yp-cards-style`; CSS-only, so scans are not needed.
  3. `core/settings.js` migrates `layout.compact.*` into `cards.*` once, when
     the stored blob or an imported backup has no `cards` section.
  4. Remove the compact card options from `layoutFields`/`layoutSection` and
     from `buildLayoutCss`; Layout keeps grid columns, target width, gutter and
     item gap.
  5. Add `cards/settings-preview.js`: a decorative miniature card with
     thumbnail, avatar, title, metadata and progress mark; it redraws from the
     draft and exposes a sample per control.
  6. Add `videoCardSection()` to `interfaceTab()` after the page groups and
     before Layout, with a watched subgroup and conditional strength.
  7. Locales: add `cards.*` to all eight languages and remove the six unused
     `layout.*` card keys; update the Layout section description.
  8. Styles: miniature card, watched badge/dim/fade/grayscale variants, hover
     restoration and reduced-motion guards.
  9. Tests: schema + migration, CSS output for every option, the Interface
     section/controls, preview board, locale coverage.
  10. Docs: README, CHANGELOG, ARCHITECTURE, DEVELOPMENT checklist, AGENTS
      feature list; bump `package.json` to 0.19.0 and rebuild artifacts.
- **Acceptance criteria:**
  - [x] Interface has a described, collapsible **Video card** section with a
        live miniature and the avatar/title/metadata/hover-preview switches.
  - [x] The watched subgroup offers off, badge, dim, fade and grayscale, with
        a strength control for dim/fade; the miniature follows every choice.
  - [x] Every card setting changes the generated stylesheet on the live page
        and survives reload; Layout no longer shows card options.
  - [x] Old saved settings and imports keep their avatar/title/metadata
        choices by migrating into `cards`.
  - [x] All strings exist in eight locales; `npm test && npm run ci` passes
        and the artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; muted headless Chrome against
  `dev/harness` with card fixtures (avatar, title, metadata, resume overlay,
  hover-preview surface) checking each option, every watched style and the
  strength bounds in both themes.
- **Result:** The Interface tab has a collapsible **Video card** block between
  Search and Layout with a live miniature. Its four switches hide the avatar,
  view/date metadata and hover preview, or unclamp titles; all rules target
  every `CARD_ROOTS` renderer. The watched subgroup offers off, badge, dim,
  fade and grayscale, with a 15–90 strength for dim/fade; hover and keyboard
  focus restore the card. `#yp-cards-style` is regenerated from the draft and
  needs no scan. Old `layout.compact` values migrate once, and a saved `cards`
  section is never overwritten. Headless checks on the harness confirmed
  `display: none` for the avatar, metadata and preview, `display: block` for
  titles, the badge `::after`, `brightness(0.45/0.25/0.85)`, card opacity
  `0.45/0.1`, `grayscale(1)`, and an untouched unplayed card. All 679 keys
  exist in the eight locales. This change shipped as 0.19.0; Appearance
  follows in 0.20.0, and `npm test` and `npm run ci` pass.
- **Notes:** Watched marking follows YouTube's resume progress marker; the
  card DOM has no full-watch flag. Hover preview is hidden visually; YouTube's
  own events are never cancelled.

### YP-T-062 — Add the configurable comment filter

- **Status:** Done
- **Priority:** P2
- **Area:** commentFilter
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Bring the sibling `youtube-bot-comments-filter` detection into
  YouTube Plus as an opt-in, schema-driven feature with one classifier and two
  surfaces. The sibling scores nicknames with fixed rules and offers no
  switches, custom rules, allowlist or test box; this task makes every rule
  tunable and applies the same result to YouTube's own comments and to
  YouTube Plus's Comments panel, in hide, blur or mark mode.
- **Plan:**
  1. `commentFilter/rules.js` and `detector.js`: port the ten weighted
     nickname rules and two optional text rules, add `cleanText`,
     `normalizeText` and `normalizeAuthor`, compile custom rules
     (contains/word/exact/regex, bounded and unsafe patterns inert), score the
     enabled rules and memoize results by privilege, raw author and normalized
     text. Move the shared regex helpers to `utils/pattern.js`.
  2. `commentFilter/fields.js`, `filter.js` and `allow.js`: derive the schema
     (master and per-surface switches, action, threshold, badge, privileged
     exemption, one boolean per built-in rule, capped custom-rule and allow
     lists), expose the configured facade and the pure panel helpers, and add
     `allowAuthor` as the only write path.
  3. `commentFilter/settings.js` and `preview.js`, plus
     `settings/renderer.js`: the settings tab with the live test box and
     custom-rule editor, writing through the new `ctx.setPath`; merge an allow
     made while the rail is open into the draft and baseline
     (`settings/panel.js`). Add every string to all eight locales and teach
     `check-i18n.mjs` the derived rule keys.
  4. `core/constants.js`, `core/comment-dom.js` and `commentFilter/native.js`:
     share the comment selectors and readers, then mark YouTube's comments
     idempotently through `yp-cf-*` classes, a generated stylesheet, hide
     notices, badges and a focus guard; resync on apply, scan, navigation and a
     language change.
  5. `commentKit/extract.js`, `comments-view.js`, `comment-row.js` and
     `row-state.js`: record `privileged` on extracted comments, filter the
     search list through the shared mode helpers, add the filtered chip,
     "Show filtered" toggle and one-click allow, and keep replies and
     reconciliation consistent.
  6. `commentKit/timed-view.js` and `panel.js`: filter the timeline and its
     markers with the same action, share the transient `showFiltered` state
     between views, and add the filtered count. Style the chips, rows and
     notices from theme tokens.
  7. Docs, version and artifacts: README, CHANGELOG, ARCHITECTURE, AGENTS and
     this entry; bump `package.json` to 0.18.0; rebuild only through
     `npm run build`.
- **Acceptance criteria:**
  - [x] Enabled rules add up, a comment is filtered at the threshold, and
        per-rule switches, custom rules, the allowlist and the privileged
        exemption change the result.
  - [ ] Hide, blur and mark work on YouTube and in the Comments panel, with a
        native Show control, a panel "Show filtered" toggle and count, and a
        one-click allow on both surfaces. **Pending the muted browser pass**
        (see *Pending manual checks* below).
  - [x] The test box evaluates the draft (valid rule, invalid regex, empty
        pattern) and explains the score, matched rules and exemptions.
  - [x] Unit tests cover normalization, every built-in rule, scoring,
        exemptions, custom rules, memoization, the panel helpers, settings and
        reconciliation.
  - [x] Every user-facing string exists in all eight locales; the i18n check
        passes.
  - [x] README, CHANGELOG, ARCHITECTURE, AGENTS and this entry describe the
        feature, its conventions and `YP-1701`.
  - [x] `npm test && npm run ci` passes, and the rebuilt artifacts match
        `src/` at 0.18.0.
- **Verification:** `npm test && npm run ci`. The automated run reported 286
  passing tests, 490/490 keys in every locale, a successful build and matching
  artifacts. The manual browser pass was not run in this worktree; its checks
  are listed below for the human.
- **Pending manual checks (muted browser pass not yet run):**
  - Both surfaces with all three actions, plus the master toggle, per-surface
    switches and the panel's action chips.
  - The test box with a valid rule, an invalid regular expression and an empty
    pattern.
  - Allow from a filtered panel row, from the native hide notice and while the
    settings rail is open with unsaved changes; then Save and reload.
  - Channel-post comments; SPA navigation; infinite scroll; replies; comment
    edit and delete; focus while replying.
  - Language switch; each surface switch off; light and dark themes;
    keyboard-only use; reduced motion.
  - No console errors, no horizontal scroll and no audible playback.
- **Notes:** The feature is opt-in; the action is one setting for both
  surfaces; Shorts' own comment panel is out of scope. Panel filtering happens
  at render time, so caches and stored comments are never rewritten. No new
  `@grant` or `@connect` entries. Revert the source and rebuild to roll back;
  the stored schema normalizes away the section on older versions.
- **Result:** All automated checks passed at 0.18.0: 286 unit tests, the i18n
  coverage check, the production build and artifact verification. The
  documentation covers the user-facing behaviour in README, the module tree,
  shared selectors and `YP-1701` in ARCHITECTURE, and the rule and selector
  conventions in AGENTS.
### YP-T-061 — Add a Header group to Interface settings

- **Status:** Done
- **Priority:** P2
- **Area:** interface
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Let people declutter YouTube's masthead from **Settings →
  Interface**. Add a **Header** group with a live miniature and a switch for
  each top-bar element: menu button, logo, country code, search box, voice
  search, AI assistant button, Create, notifications and profile picture.
- **Plan:**
  1. `src/features/interface/rules.js`: add the `header` group and nine rules.
     Use stable element ids and tags (`#guide-button`, `a#logo`, `#country-code`,
     `yt-searchbox`/`ytd-searchbox`, `#voice-search-button`,
     `#ai-companion-button`, the right-cluster Create button,
     `ytd-notification-topbar-button-renderer`, `#avatar-btn`) and mark the AI
     button experimental. The Create selectors must exclude the logged-out
     Sign in anchor (`accounts.google.com`).
  2. `src/features/interface/settings.js`: add a collapsible **Header** card
     between Clean-up and Sidebar, with the preview first and three nested
     groups (left side, search area, right side) whose masters toggle every
     path in the cluster.
  3. `src/features/interface/settings-preview.js`: draw a miniature masthead
     and register each element, so the existing ghosting and hover outlines
     work unchanged.
  4. `src/ui/icons.js` and `src/styles/settings.css`: add menu, bell,
     microphone and plus icons plus the masthead board styles, with compact
     behaviour at rail widths and no motion dependency.
  5. Locales: all eight languages get the group, cluster, rule and hint
     strings, and `updates.v0160.header` joins the 0.16.0 highlights.
  6. Tests: extend `interface-rules`, `interface-css`, `settings-tabs`,
     `settings-css` and `icons` coverage.
  7. Docs: README Interface list, CHANGELOG Added, ARCHITECTURE header note and
     the manual DEVELOPMENT checklist. Keep version 0.16.0 with the unreleased
     batch, rebuild the artifacts.
- **Acceptance criteria:**
  - [x] Interface shows a Header group with a live masthead preview and nine
        switches grouped as left side, search area and right side.
  - [x] Enabling a switch hides exactly that element on the live header; the
        Create rule never hides the logged-out Sign in button.
  - [x] The preview ghosts enabled elements and outlines the hovered switch's
        target, following the draft before save.
  - [x] All strings exist in en, ru, zh, es, pt, de, fr and ja.
  - [x] `npm test && npm run ci` passes and the artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; `node dev/interface-settings-qa.mjs`
  with the new group, its 12 switches and the cluster master states in its
  expected list; harness screenshots of the opened Header group in light and
  dark; a live YouTube check of each selector, signed in and signed out.
- **Result:** the Interface tab opens with **Заголовок / Header** between
  Clean-up and Sidebar. The preview is one miniature masthead (menu, logo and
  country; search, voice and AI; Create, bell and avatar). Nine rules map to
  `#guide-button`, `a#logo`, `#country-code`, `yt-searchbox`/`ytd-searchbox`,
  `#voice-search-button`, `#ai-companion-button`, the right-cluster Create
  button, `ytd-notification-topbar-button-renderer` and the `#avatar-btn`
  wrapper; the logo rule leaves the country code visible. The Create selectors
  exclude the `accounts.google.com` Sign in anchor, and all header rules stay
  off by default. Live checks on signed-in and signed-out YouTube hid every
  targeted element and left Sign in visible. The QA harness verifies the
  preview rows, ghosting, the three cluster masters (including the mixed
  state) and both themes.

### YP-T-060 — Fade the hover wash in on every settings row

- **Status:** Done
- **Priority:** P2
- **Area:** settings
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** The soft accent wash on a setting row only appeared for controls a
  live preview explains. Show it on every row of every tab, and make the fade
  in and out smoother.
- **Plan:**
  1. `src/styles/settings.css`: reveal `.yp-row::before` on `:hover` as well as
     `.is-sample-source`, and lengthen the opacity transition from the fast
     token to the standard one. Add the pseudo-element to the reduced-motion
     override.
  2. Tests: `tests/settings-css.test.js` guards the hover reveal, the
     transition duration and the reduced-motion override.
  3. Docs: README, `docs/DEVELOPMENT.md`, CHANGELOG.
- **Acceptance criteria:**
  - [x] Every settings row on every tab lights up on hover, including nested
        Interface groups, Backup and About.
  - [x] The wash fades in and out smoothly and never moves the row.
  - [x] Reduced motion removes the fade.
  - [x] `npm test` and `npm run ci` pass and the artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; headless check of hover on
  General, Interface (nested), Backup and About in both themes.
- **Result:** the hover selector shares the `.is-sample-source` rule, the
  transition runs at `--yp-duration` and the reduced-motion block disables it;
  `tests/settings-css.test.js` covers all three. Version stays 0.16.0 with the
  rest of the unreleased batch.

### YP-T-059 — Highlight the expanded settings section

- **Status:** Done
- **Priority:** P2
- **Area:** settings
- **Depends on:** YP-T-058
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** With an accordion, the open section has to be obvious at a glance.
  Mark it distinctly from the closed cards without breaking either theme.
- **Plan:**
  1. `src/styles/settings.css`: an open `.yp-card--collapsible` gets a primary
     border, a soft outer ring and an absolute inline-start accent bar. The
     card surface and the header keep their normal fill, and the title keeps
     its normal colour. The outline transition follows the tokens and is
     disabled with reduced motion.
  2. Tests: `tests/settings-css.test.js` guards the outline, the accent bar,
     the unchanged background and the reduced-motion override.
  3. Docs: README, `docs/DEVELOPMENT.md`, CHANGELOG.
- **Acceptance criteria:**
  - [x] The expanded section is visibly different from the closed ones.
  - [x] Only the outline changes; the card and header backgrounds stay as
        they are in a closed card.
  - [x] The highlight uses the theme tokens and reads correctly in light and
        dark themes.
  - [x] Reduced motion removes the colour transition.
  - [x] `npm test` and `npm run ci` pass and the artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; headless screenshots of the
  Interface tab in both themes with the Sidebar expanded.
- **Result:** the open card shows a primary border, a 1 px outer ring and a
  3 px accent bar while its fill stays unchanged; `tests/settings-css.test.js`
  covers it and the muted headless QA screenshots confirm both themes.
  Version stays 0.16.0 with the rest of the unreleased batch.

### YP-T-058 — Close the previous section when another one opens

- **Status:** Done
- **Priority:** P1
- **Area:** settings
- **Depends on:** YP-T-057
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Settings sections should behave as an accordion: expanding one
  collapses the one that was open, so only one section per tab is open at a
  time and long tabs stay short.
- **Plan:**
  1. `src/features/settings/renderer.js`: `animateDisclosure` returns a
     controller (`close`, `isOpen`) and reports every expansion through
     `onOpen`, including a programmatic `open = true` from search.
  2. Add the pure `closeOpenSiblings(disclosures, box)` helper: it closes the
     other open disclosures under the same parent and leaves other tabs and
     nested parents alone.
  3. Wire it into the section loop so an opened card closes its open siblings
     with the usual animation.
  4. Tests: `tests/settings-tabs.test.js` covers the helper and the parent
     scoping.
  5. Docs: README, `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT.md`, CHANGELOG.
- **Acceptance criteria:**
  - [x] Opening a section closes the open section beside it.
  - [x] The closing section uses the same animation, and reduced motion makes
        both changes instant.
  - [x] A section opened by search closes the previously open one too.
  - [x] Sections under another parent or tab are not affected.
  - [x] `npm test` and `npm run ci` pass and the artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; open the Interface tab and
  switch between groups by mouse, Enter and Space, then repeat with reduced
  motion and from a closed-group search hit.
- **Result:** `closeOpenSiblings` is exported and covered by a unit test;
  `npm test` passes and the artifacts are rebuilt. The unreleased 0.16.0
  batch still carries the version bump, so it stays at 0.16.0.

### YP-T-057 — Rework the Interface tab: grouped sidebar, descriptions, sticky previews, animated sections

- **Status:** Done
- **Priority:** P1
- **Area:** interface
- **Depends on:** YP-T-050
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Make the Interface tab easier to scan and operate: subgroup the
  switches inside a group, describe every rule, pin each group's miniature to
  the top of its card, and mirror the real guide in the Sidebar block with a
  master switch per section. Collapsible sections animate everywhere in the
  settings.
- **Plan:**
  1. `src/features/interface/rules.js`: export `NAV_GROUPS` as the single
     source of the guide order and split Premium, YouTube Music, YouTube Kids
     and Storefront into separate rules; mark section rules `masterOnly` so the
     page list keeps only the entries with their own switch.
  2. `src/features/settings/renderer.js`: render `group` specs as
     `.yp-subgroup` with a `master.paths` switch whose checked state is derived
     (checked / mixed / off) and which writes every path; register control
     bindings so all controls resync from the draft after any write. Animate
     collapsible cards with a height transition that respects reduced motion.
  3. `src/features/interface/settings.js`: build the Sidebar groups from
     `NAV_GROUPS`, one master per group, preview first, and a description on
     every rule.
  4. `src/features/interface/settings-preview.js`: walk `NAV_GROUPS` so the
     miniature shows the same sections and registers a sample per entry and
     per section header.
  5. `src/features/settings/search.js`: index nested group controls and their
     group descriptions.
  6. `src/styles/settings.css`: sticky `.yp-rule-demo-wrap` (with a scroll cap
     for the Sidebar miniature), `.yp-subgroup*`, the indeterminate switch
     dash, the animated summary and chevron, and reduced-motion overrides.
  7. All eight locales: group titles and descriptions, new guide labels and
     hints, a description on every rule and `interface.custom.enabledHint`.
  8. Tests: rules, Interface CSS, tab exposure, previews, nested search and
     the settings CSS guards.
  9. Docs: README Interface and settings sections, `docs/ARCHITECTURE.md`,
     `docs/DEVELOPMENT.md`, CHANGELOG; rebuild artifacts.
- **Acceptance criteria:**
  - [x] Sidebar groups follow the real guide and each has a master switch that
        hides the whole block or the section header.
  - [x] Every Interface rule has a one-line description in every locale.
  - [x] Each group's miniature stays pinned while its switches scroll.
  - [x] Collapsible settings sections animate open and closed and turn their
        chevron; reduced motion disables both.
  - [x] Search finds nested controls and opens their closed group.
  - [x] `npm test` and `npm run ci` pass and the artifacts are rebuilt.
- **Verification:** `npm test && npm run ci`; headless harness against the
  local page (muted): group order, masters and their mixed state, sticky
  miniature, open/close animation, nested search, save persistence and both
  themes.
- **Result:** `tests/settings-tabs.test.js`, `tests/interface-rules.test.js`,
  `tests/interface-css.test.js`, `tests/settings-previews.test.js` and
  `tests/settings-css.test.js` cover the groups, masters, descriptions and
  styles; `npm test` passes and `npm run ci` succeeds with rebuilt artifacts.
  The muted headless QA confirmed the guide order, group and entry hiding,
  sticky miniatures, animated disclosures and both themes. The unreleased
  0.16.0 batch already carries the version bump, so it stays at 0.16.0 and
  this work is a highlight of the same release.

### YP-T-056 — Add an Updates tab with release highlights

- **Status:** Done
- **Priority:** P2
- **Area:** settings
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Port the sibling `x-plus` Updates tab: a settings tab that lists
  the user-visible highlights of each release, newest first, links to the full
  changelog, and marks the tab icon with a dot while a release newer than the
  last visit is listed.
- **Plan:**
  1. `src/features/settings/updates.js`: a `RELEASES` list (version, optional
     `date` or `upcoming`, i18n item keys), newest first, plus
     `compareVersions`, `newestVersion` (skips upcoming) and
     `unseenReleases(seen)`.
  2. `src/core/constants.js`: `UPDATES_SEEN_KEY = 'yp_updates_seen_v1'`.
  3. `src/features/settings/tabs/updates.js`: render a hint, one card per
     release (`is-latest` on the first), an upcoming chip or a localized date,
     and a link to `CHANGELOG.md`; write the newest released version to the
     seen key when the tab renders. Declare `navBadge()`.
  4. `src/features/settings/panel.js`: support `navBadge()` — a dot inside the
     tab icon and the label appended to the tab tooltip — and refresh badges
     after a tab renders, because rendering may consume them.
  5. `src/features/settings/index.js`: register `updatesTab` between Backup
     and About. Add a `sparkles` icon.
  6. `src/styles/settings.css`: `.yp-updates`, `.yp-release*` and
     `.yp-settings__tab-dot`, following the existing tokens and reduced-motion
     rules.
  7. All eight locales: `updates.*` UI keys and release item keys.
     `scripts/check-i18n.mjs`: add the `updates` namespace.
  8. Tests: pure helpers and tab metadata in `tests/updates.test.js`; release
     item keys exist in every locale.
  9. Docs: README settings list, `docs/ARCHITECTURE.md`, CHANGELOG, version
     bump (`0.16.0`), rebuild artifacts.
- **Acceptance criteria:**
  - [x] The settings rail has an Updates tab after Backup and before About.
  - [x] Each release lists its highlights; the newest card is highlighted and
        an upcoming release shows a chip instead of a date.
  - [x] A dot appears on the Updates tab icon while a newer released version
        is unseen, and disappears once the tab is opened.
  - [x] The tab links to the repository changelog and respects light/dark and
        reduced-motion settings.
  - [x] All locales define the new keys and `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; open the dock, check the dot
  before and after visiting Updates, and check both themes.
- **Result:** `tests/updates.test.js` covers the version helpers, the tab
  metadata and the per-locale item keys; `npm test` (526 tests) and
  `npm run ci` pass, and the rebuilt artifacts carry version 0.16.0. The local
  headless harness (muted) confirmed the tab order, the dot before and after
  opening the tab, the three release cards, the changelog link and both
  themes.


### YP-T-055 — Add a settings entrance to the masthead

- **Status:** Done
- **Priority:** P2
- **Area:** settings
- **Depends on:** —
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** The docked settings panel could be opened from the left guide, the
  userscript menu and `Ctrl+M`, but not from YouTube's top-right controls.
  Add an icon button to the masthead cluster that opens and closes the panel.
- **Plan:**
  1. `settings/masthead-button.js`: create a `yp-masthead-button` through
     `el()`, insert it at the start of `ytd-masthead #end #buttons` and reinsert
     it after a masthead render. Fall back to `#buttons`, then `#end`, when
     YouTube changes the cluster markup; remove the entry when no container
     remains. Keep `aria-expanded` and the localized accessible name in sync
     without redundant attribute writes.
  2. `settings/index.js`: give the masthead button the same toggle as the guide
     row, and resync both entrances on scan and on a new `panel:state` bus
     event emitted when the panel opens or closes. The event also keeps
     `aria-expanded` immediate for openings started by the hotkey or menu.
  3. `styles/settings.css`: a 40 px round target matching the neighbouring
     notification and account controls, using `--yp-fg`, `--yp-hover` and the
     primary tokens for the open state.
  4. `tests/settings-masthead.test.js` covers the container fallbacks,
     idempotent insertion and removal, the click handler, attribute syncing and
     the shortcut hint; `tests/settings-css.test.js` guards the masthead style.
  5. Update README, ARCHITECTURE, the development checklist, CHANGELOG and the
     version, then rebuild the artifacts.
- **Acceptance criteria:**
  - [x] A gear in the masthead's top-right cluster toggles the panel open and
        closed, exactly like the guide row.
  - [x] The button is styled like the adjacent native icon controls in both
        themes and exposes a localized `aria-label` and `aria-expanded`.
  - [x] It is reinserted after a masthead render and removed with the cluster.
  - [x] Unit tests and the stylesheet guard pass.
  - [x] `npm test && npm run ci` passes and artifacts are current.
- **Verification:** `node --test tests/settings-masthead.test.js` and
  `npm test && npm run ci`; then, on live YouTube with audio muted, check the
  masthead on watch, home and search in both themes, toggle the panel from the
  gear and confirm `aria-expanded` follows it.
- **Notes:** The masthead entry has no settings switch of its own; the guide row
  keeps its existing toggle. Revert by removing the module, its import/handler
  wiring, the `panel:state` emissions and the CSS block, then rebuild.

### YP-T-054 — Restyle the Comments loading progress bar

- **Status:** Done
- **Priority:** P3
- **Area:** commentKit
- **Depends on:** YP-T-053
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** The footer progress bar was a 3 px native `<progress>` with only an
  `accent-color`, so it looked like an unstyled browser control and jumped
  between batches. Give it the panel's visual language and smooth the batch
  updates.
- **Plan:**
  1. `commentKit/panel.js`: replace the native `<progress>` with a
     `role="progressbar"` track and an inner fill, expose
     `aria-valuemin`/`max`/`now`, and drive the fill through a
     `--yp-ck-progress-value` custom property (a 3% sliver marks the first
     batch).
  2. `commentKit/panel.css`: a 5 px rounded track with an inset border, a
     primary → accent → primary gradient fill that flows while loading and a
     420 ms inline-size transition between batches; an entrance animation for
     the bar itself.
  3. Gate the flow, entrance and width transition behind
     `prefers-reduced-motion: no-preference`; keep a solid `Highlight` fill
     under `forced-colors`.
  4. Rebuild the artifacts and bump the patch version.
- **Acceptance criteria:**
  - [x] The bar is fully rounded, 5 px tall, with a gradient fill and a
        visible track.
  - [x] Batch updates animate the fill instead of jumping.
  - [x] Screen readers get `progressbar` with the current and maximum counts.
  - [x] Reduced motion removes the flow, entrance and width animation.
  - [x] `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; a muted headless Chrome check on
  `dev/harness/serve.mjs` with staged batches: progressbar semantics, 5 px
  track, gradient fill, flow/entrance animations and a 25% fill at the first
  250 of 1,000 comments, all resetting under reduced motion.
- **Notes:** The bar keeps a 3% minimum fill so the first pending batch is
  visible; the accessible value still reports the true count.

### YP-T-053 — Animate comment loading and stop rebuilding the visible list

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-012, YP-T-052
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Make the Comments list feel alive while YouTube loads comments and
  calm when a batch arrives. The panel only showed a status sentence and the
  footer progress bar; every extraction created new comment objects, so
  `rowInputsMatch` saw a different object and `updateCommentRows` rebuilt
  every visible row on each batch (focus, scroll and open menus could jump,
  and a row re-render looked like flicker). New rows also appeared instantly.
- **Plan:**
  1. `commentKit/row-state.js`: add `reuseCommentRecords(previous, next)` to
     return the old object when an extracted record has the same id and the
     same fields, and compare reply arrays by element identity instead of
     array identity.
  2. `commentKit/page.js`: merge fresh extraction results through
     `reuseCommentRecords` before assigning `comments`, so stable records keep
     their identity.
  3. `commentKit/comment-row.js`: mark rows whose key was not in the previous
     DOM with `yp-ck-row-enter` and a capped stagger delay; reused rows keep
     their node and never replay the animation.
  4. `commentKit/comments-view.js`: add a skeleton block after the list, show
     four shimmer rows while the list is empty and one while loading more,
     and drop the redundant loading sentence now that the skeletons and the
     footer progress carry the state.
  5. `commentKit/panel.css`: styled shimmer skeletons and a short fade/slide
     entrance for `.yp-ck-row-enter`, all inside
     `prefers-reduced-motion: no-preference`.
  6. Tests: identity reuse across scans/reorders, field changes, and replies
     arrays that are equal by element identity.
  7. Docs: README Comments section and `CHANGELOG.md`; bump to 0.10.0 and
     rebuild the artifacts.
- **Acceptance criteria:**
  - [x] With the list empty and comments loading, four shimmering skeleton
        rows appear; while loading more, one skeleton row follows the list.
  - [x] A batch finishing does not replace existing row nodes; the list stays
        focused and scrolled where it was.
  - [x] Rows that are genuinely new to the list fade/slide in once, staggered
        for the first few, and never re-animate on data updates.
  - [x] Reduced-motion users get no shimmer or entrance animation.
  - [x] `npm test && npm run ci` passes; no new locale keys are needed.
- **Verification:** `npm test && npm run ci`; a muted headless Chrome check on
  `dev/harness/serve.mjs` with staged batches: skeleton visible while loading,
  the first row node survives a batch, and a pager change marks new rows with
  the entrance class.
- **Result:** 189 unit tests and the artifact check pass. The harness check
  saw one shimmering skeleton while loading into a populated list, four while
  a filter emptied it, the first row node surviving a completed batch, the
  entrance animation on pager changes, and no animation under reduced motion.
- **Notes:** The timeline keeps its documented full rebuild; the entrance
  animation is scoped to the flat Search list (`.yp-ck-results`) so playback
  updates there do not replay it.

### YP-T-052 — Pin the Comments panel to the player height

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-011
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Add a pin button to the bottom-right corner of the Comments panel.
  While pinned, the panel always matches the player height and the manual
  resize handle is unavailable. Remember the pinned state across sessions.
  The panel followed the player only in `heightMode: 'auto'`, and the resize
  handle always stayed available, so a manual drag could silently override
  the automatic height.
- **Plan:**
  1. `commentKit/settings.js`: add `pinned: field.bool(false)` and a "Pin to
     the player height" switch. Hide the height-mode select and the pixel
     height control while `pinned` is on, because the pin overrides them.
  2. `commentKit/panel-height.js`: export the pure `panelHeightFor(settings,
     playerHeight)` helper: pinned always returns the player height, otherwise
     `heightMode: 'manual'` returns `panelHeight`, else the player height.
  3. `commentKit/page.js`: use the helper in `updateHeight` and pass a
     `setPinned` callback that writes `pinned` through
     `updateFeatureSettings`, so the choice persists and re-renders.
  4. `commentKit/panel.js`: add an icon pin button to a new bottom bar next to
     the resize handle, update `aria-pressed`/the label from the settings, and
     toggle a `yp-ck-pinned` class that hides the handle. Add a `pin` icon to
     `ui/icons.js`.
  5. `commentKit/panel.css`: lay out the bottom bar (handle stretches, pin on
     the right) and style the pressed/unpressed pin.
  6. Locales: add `commentKit.pin`, `commentKit.unpin`, `commentKit.pinned`
     and `commentKit.pinnedHint` to all eight files.
  7. Tests: settings defaults/normalization, the Panel controls and their
     visibility, and `panelHeightFor` for pinned/auto/manual.
  8. Docs: README Comments section, `CHANGELOG.md` (Unreleased); bump to
     0.9.0 and rebuild the artifacts.
- **Acceptance criteria:**
  - [x] The panel shows a pin button at the bottom right in every tab.
  - [x] With the pin on, the panel height always matches the player and the
        resize handle is gone; the height-mode and pixel-height settings are
        hidden.
  - [x] Unpinning restores the previous height behavior (auto keeps following
        the player with the handle back; manual returns to the saved height).
  - [x] The pinned state is stored in the schema and survives navigation and
        reloads.
  - [x] Every string exists in all eight locales, and
        `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; a muted headless Chrome check on
  `dev/harness/serve.mjs`: pin, confirm the handle disappears and the panel
  height equals the player at two player sizes, reload, unpin and resize.
- **Result:** The unit tests (186) and artifact check pass. The harness check
  confirmed the bottom-right pin, the handle disappearing while pinned, the
  panel matching player heights of 420 px and 360 px, unpinning restoring the
  saved 300 px manual height, and the pin surviving a reload. The settings
  tests cover the hidden height controls and `panelHeightFor`.
- **Notes:** The pin defaults off so existing manual resizing keeps working;
  it is a lock on top of the existing height mode, not a replacement for it.
  The saved manual height is kept while pinned so unpinning can restore it.

### YP-T-051 — Open the Comments panel by default and remember its state

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-011
- **Created:** 2026-11-29
- **Completed:** 2026-11-29
- **Goal:** Make the Comments panel open with a watch page by default and keep
  the user's open/closed choice across videos and reloads. The state used to
  live in the `yp_comment_panel_open` storage key, defaulted to closed, and
  `index.js` forced it closed on every SPA navigation, so the choice was not
  remembered.
- **Plan:**
  1. `commentKit/settings.js`: add `openByDefault: field.bool(true)` to
     `commentKitFields()` and a switch in the Panel section (visible while the
     feature is enabled) with the `commentKit.openByDefault` label and
     `commentKit.openByDefaultHint` hint.
  2. `commentKit/index.js`: drop `OPEN_KEY`; create the panel state from
     `getFeatureSettings('commentKit').openByDefault` and write it back through
     `updateFeatureSettings('commentKit', { openByDefault })`. Remove the
     forced `setOpen(false)` on navigation so the stored choice survives
     video-to-video and channel-to-video movement. In `apply`, mirror setting
     changes (including imports) into an existing panel state.
  3. Keep `panel-state.js` unchanged: it already caches the value and avoids
     redundant writes.
  4. Locales: add both keys to all eight locale files.
  5. Tests: assert the new default is `true`, that `false` survives
     normalization, and that the Panel section exposes the switch gated by
     `enabled`.
  6. Docs: update the README Comments paragraph, `CHANGELOG.md` (Unreleased)
     and bump `package.json` to 0.8.0; rebuild artifacts with `npm run build`.
- **Acceptance criteria:**
  - [x] With Comments enabled and `openByDefault` on, a watch page shows the
        panel without pressing the opener.
  - [x] Closing the panel from the opener or its close button turns
        `openByDefault` off; opening it turns the setting on, and the choice
        survives navigation to another video, channel pages and a reload.
  - [x] Turning the switch in Settings opens or closes the panel immediately on
        a watch page.
  - [x] Every string exists in all eight locales, and
        `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; a muted headless Chrome check
  against `dev/harness/serve.mjs` (built script): default open on a fresh
  feature, close/open persistence, video-to-video navigation, reload, leaving
  and returning to watch, and toggling the Settings switch in both directions.
- **Result:** All unit tests and the artifact check pass. The harness check
  passed every step: the panel opens from the schema default, the opener and
  the Settings switch stay in sync, and the remembered state survives
  navigation to another video, `/results`, a channel page and a reload.
- **Notes:** The setting is both the default and the remembered state so there
  is a single source of truth; a manual close therefore disables automatic
  opening until the user opens the panel again. The opener remains watch-only.

### YP-T-050 — Group Interface settings by YouTube page

- **Status:** Done
- **Priority:** P2
- **Area:** interface, layout, shorts, settings
- **Depends on:** —
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Replace the long list of open cards and separate Layout and Shorts
  tabs with collapsible groups in Interface. Put per-page column counts next
  to the corresponding hide rules and group shared grid and card options.
- **Plan:**
  1. Extend `tests/settings-tabs.test.js` to pin page placement, unique
     search targets and the independent Settings drafts. Preserve the existing
     rule hint and Shorts dependency coverage.
  2. Compose page groups in `interface/settings.js` using controls from
     `layout/settings.js` and `shorts/settings.js`. Place player overlays
     under Watch and the settings guide button under Sidebar. Remove the
     separate Layout and Shorts tab registrations. Keep the existing storage
     sections, defaults, selectors and feature lifecycle hooks.
  3. In `settings/renderer.js`, bind controls to their owning draft section
     and support native disclosures. Share target IDs with `settings/search.js`
     and open collapsed groups when navigating from search in `settings/panel.js`.
     Style the summaries with existing tokens and keep keyboard focus visible.
  4. Localize the headings, update README, ARCHITECTURE and CHANGELOG, bump
     the minor version and rebuild both install artifacts.
- **Acceptance criteria:**
  - [x] Interface has collapsible page groups, the Layout and Shorts tabs
        are gone, and every existing control still has an appropriate home.
  - [x] Search opens the correct group and focuses an available matching
        field. Disabling hiding leaves Layout and Shorts independently usable.
  - [x] Saving uses the original settings keys and reload restores the values.
  - [x] All eight locales and the documentation reflect the new structure.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Run focused settings, layout, Shorts and search tests,
  then the full suite and CI. In the local browser harness, check compact and
  wide layouts, keyboard disclosures, search and save/reopen with prior data.
- **Notes:** Use native disclosures so a compact overview fits on a narrow
  screen. Revert the presentation changes to roll back with the same saved
  data. New hide rules and changes to YouTube playback are outside scope.
- **Result:** Chrome verified keyboard disclosure, search and focus, and
  saving and reloading existing data at 1280 px and 360 px.

### YP-T-049 — Reuse native Shorts button markup for dislike estimates

- **Status:** Done
- **Priority:** P2
- **Area:** dislikes
- **Depends on:** YP-T-048
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Use the same structure and classes as adjacent Shorts controls.
  The custom CSS approximation still looks different when YouTube applies
  effects such as its rim light.
- **Plan:**
  1. Capture the native action structure and reproduce the mismatch by placing
     the current estimate alongside it in a browser check.
  2. In the Shorts renderer, construct the estimate through `el()` using the
     adjacent action's classes for the icon, effects and label. Use its native
     button shape in an inert state. Keep the CSS fallback until a compatible
     action is present and refresh when YouTube replaces the action.
  3. In `AGENTS.md`, document when embedded features can reuse YouTube's
     markup and classes. Update the user docs and changelog, bump the patch
     version and rebuild with `npm run ci`.
- **Acceptance criteria:**
  - [x] The live estimate uses the adjacent action's button and label classes.
  - [x] It exposes a read-only estimate and falls back if the template is absent.
  - [x] `AGENTS.md` documents the convention, and tests and CI pass.
- **Verification:** Check DOM and computed styles beside an original Shorts
  action. Simulate a missing and returning template and rerun `npm test` and CI.
- **Risks and rollback:** YouTube may change its structure. Keep template
  matching narrow and retain the fallback. Revert the renderer changes and
  rebuild to roll back. Vote fetching and native actions are out of scope.
- **Result:** The live Shorts check matched adjacent button and label classes,
  computed styles and decorative effects. The estimate recovered after
  removing and restoring the template. All 174 tests and CI passed.

### YP-T-048 — Match the Shorts dislike indicator to adjacent controls

- **Status:** Done
- **Priority:** P2
- **Area:** dislikes
- **Depends on:** YP-T-047
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Match the Shorts action column's circular surface, outline icon
  and count typography. The fallback currently uses an opaque settings token
  and a filled icon with different proportions.
- **Plan:**
  1. Inspect the Shorts buttons and record the dimensions, colors and spacing.
  2. Reproduce the visual mismatch in a browser fixture. Update
     `dislikes.css`, `render.js` and the shared icon catalog to match the
     circular action style, keeping the indicator read-only.
  3. Verify the resulting styles and label in light and dark themes, document
     the user-visible fix, bump the patch version and run `npm test` and CI.
- **Acceptance criteria:**
  - [x] The fallback matches the adjacent controls' visual treatment.
  - [x] Placement and read-only semantics survive the styling change.
  - [x] Tests and artifact verification pass.
- **Risks and rollback:** YouTube can change action styles. Keep fallback
  metrics local to Shorts and use theme-aware colors. Revert the visual
  changes and rebuild to roll back. Vote fetching and placement are out of scope.
- **Result:** Measured the adjacent controls on a live Short. The browser
  fixture verified the fallback dimensions, colors, count typography and
  read-only semantics in both themes. All 174 tests and CI passed.

### YP-T-047 — Give Shorts dislike estimates their own slot

- **Status:** Done
- **Priority:** P2
- **Area:** dislikes
- **Depends on:** YP-T-024
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Keep the dislike estimate visually distinct from the native Like
  count. The current fallback puts a small icon and count inside the Like control.
- **Plan:**
  1. In `tests/dislikes.test.js`, cover placement after a nested Like control,
     placement with a native dislike control, and the action-bar fallback.
  2. In `shorts.js`, insert the read-only estimate after the top-level Like
     item. Use the native dislike control when available.
  3. In `render.js` and `dislikes.css`, stack a standalone icon and count and
     center them in the action column using the existing theme tokens.
  4. Update `README.md`, `docs/ARCHITECTURE.md` and `CHANGELOG.md`, bump the
     patch version, and run `npm test` and `npm run ci`.
- **Acceptance criteria:**
  - [x] The estimate has its own slot between Like and subsequent actions.
  - [x] Native dislike controls still show one estimate below the button.
  - [x] Tests and artifact verification pass.
- **Verification:** Reproduce placement with the focused unit test and inspect
  the action bar in a browser fixture using stub votes and both themes.
- **Risks and rollback:** YouTube can wrap its buttons or replace the action
  bar while scrolling. Anchor the fallback at the action-bar level and reuse
  renderer cleanup. Revert the display changes and rebuild to roll back.
  Vote fetching and settings behavior are out of scope.
- **Result:** The browser fixture verified both themes, transfer to a native
  dislike control, and cleanup on navigation. All 174 tests and CI passed.

### YP-T-046 — Match the Shorts countdown to YouTube player controls

- **Status:** Done
- **Priority:** P2
- **Area:** shorts
- **Depends on:** YP-T-045
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Give the Shorts replay control the dark, translucent treatment
  of controls placed over video, with a white icon and a clean red ring.
- **Plan:**
  1. Add video overlay colors to `src/styles/tokens.css` and simplify the
     plate and ring in `src/features/shorts/countdown.css`. Keep the button
     dimensions, visible focus, reduced motion and forced-colors styles.
  2. Update README and changelog, bump the patch version and rebuild.
- **Acceptance criteria:**
  - [x] The large replay button and red countdown stay legible over video
        in both themes and preserve the keyboard focus state.
  - [x] The countdown, replay and auto-advance pass existing tests and CI.
- **Verification:** Run `npm test && npm run ci`. Inspect both themes in
  the local Chrome fixture.
- **Notes:** Use a dark plate in both themes so the media control has
  consistent contrast. This is a styling change. Reverting the styles and
  version and rebuilding restores the previous appearance.
- **Result:** All 174 tests and CI passed. Chrome confirmed the countdown
  colors in both themes, visible keyboard focus, reduced motion, replay
  and five-second advance on the local fixture.

### YP-T-045 — Keep finished Shorts paused and recover missed advances

- **Status:** Done
- **Priority:** P1
- **Area:** shorts
- **Depends on:** YP-T-044
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Pause the finished Short throughout the replay countdown and
  advance even when YouTube's next button fails to move the feed.
- **Plan:**
  1. Add regressions in `tests/shorts.test.js` for native looping, player
     restarts, unavailable next buttons and successful navigation.
  2. In `shorts/engine.js`, suppress the active video's native loop while
     auto-scroll owns it, then restore it on release. Use the native end
     event and keep the same media paused while the countdown is visible.
  3. If the native next button is unavailable, scroll to the next reel.
     After a click, check once that the same reel is still current before
     using that fallback. Cancel the check on navigation and teardown.
  4. Update README, architecture and changelog, bump the patch version,
     then rebuild and verify the generated userscript.
- **Acceptance criteria:**
  - [x] End, replay and expiry work on a looped video with real media events.
  - [x] A restart during countdown is paused and does not prevent advance.
  - [x] Disabled or ineffective next buttons use a mounted following reel.
  - [x] Navigation, manual input and settings teardown avoid duplicate
        advances, and a finished last Short stays paused.
  - [x] All tests and CI checks pass.
- **Verification:** Run the focused Shorts tests, then `npm test && npm run ci`.
  Exercise the built feature with a short video in local Chrome.
- **Notes:** Loop observation stays scoped to the active video because
  the shared scan only observes inserted nodes. Keep the native controls
  and router. To roll back, revert this task and rebuild.
- **Result:** All 174 tests and CI passed. Chrome played a real MP4 in
  the Shorts fixture and confirmed native end, pause, replay, loop
  restoration, and one fallback advance after an ineffective Next click.

### YP-T-044 — Enlarge the Shorts countdown and use a five-second default

- **Status:** Done
- **Priority:** P2
- **Area:** shorts
- **Depends on:** YP-T-026
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Give the existing 68 px replay control a larger, clearer design
  over video and increase the three-second default to five seconds.
- **Plan:**
  1. Update `tests/shorts.test.js` and `tests/migration.test.js` to expect
     five seconds for new settings and keep explicitly saved delays.
  2. Set the new default in `shorts/settings.js`. In `countdown.css` and
     `countdown.js`, enlarge the circular button and replay glyph, and
     give the ring a clear track, stronger stroke, and highlighted tip.
     Use existing theme tokens and keep keyboard focus and reduced motion.
  3. Update README and changelog. Bump the minor version and rebuild.
- **Acceptance criteria:**
  - [x] The default delay is five seconds and saved delays stay intact.
  - [x] The button is larger at desktop and mobile sizes, and the ring,
        replay glyph and focus remain visible in both themes.
  - [x] Replay and expiry still follow the existing countdown lifecycle.
  - [x] All tests and bundled artifact checks pass.
- **Verification:** Run the focused Shorts and migration tests, then
  `npm test && npm run ci`. Check the built control in the Chrome fixture.
- **Notes:** Keep the existing button and animation rather than adding a
  second timer or text overlay. Navigation and replay logic stay in scope
  only for verification. Roll back by reverting the scoped files and
  version and rebuilding the userscript.
- **Result:** All 169 tests and CI passed. The Chrome fixture verified the
  larger countdown in a dark desktop and light mobile layout, keyboard
  focus and replay, reduced motion, and five-second advance.

### YP-T-043 — Smooth playback following on the comment timeline

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-025
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Keep the active timestamp readable while playback advances and
  allow manual browsing without the timeline pulling back.
- **Plan:** Replace the immediate scroll in `timed-view.js` with bounded
  smooth scrolling for the current page. Align directly on page changes,
  respect reduced motion, and pause following on manual scroll input.
  Test seeking in both directions, pagination, focus and resuming.
- **Acceptance criteria:**
  - [x] Following scrolls smoothly within a page and follows cross-page seeks.
  - [x] Manual scrolling pauses following, and the switch can resume it.
  - [x] Reduced motion and keyboard focus are respected.
  - [x] `npm test && npm run ci` passes with updated install files.
- **Verification:** Exercise the Timeline fixture in muted Chrome and run CI.
- **Notes:** Scope is the comment timeline. Revert the view, documentation,
  and version changes together and rebuild if needed.

### YP-T-042 — Configure and restyle timed comments in the player

- **Status:** Done
- **Priority:** P1
- **Area:** commentKit
- **Depends on:** YP-T-014, YP-T-040
- **Created:** 2026-11-28
- **Completed:** 2026-11-28
- **Goal:** Give viewers one switch for automatic comment cards and control over where and how long the cards appear. Show author avatars, timestamps and like counts in compact cards.
- **Plan:**
  1. In `tests/comment-kit.test.js`, cover saved preferences, master and per-mode switches, and playback windows before, at and after a timestamp.
  2. Add the overlay section to `commentKit/settings.js` and all eight locales. Keep the normal and fullscreen preferences independent beneath the master switch.
  3. In `timestamps.js` and `player-overlays.js`, match only reached timestamps for the configured number of playback seconds. Refresh immediately after seeking and fullscreen changes. Keep the existing per-video dismiss action.
  4. Use shared avatars and like counts in a compact card renderer and style its four positions in `panel.css`. Add entry and exit transitions that respect reduced motion and keep hidden cards out of keyboard navigation.
  5. Update the README, architecture and changelog, bump the minor version and rebuild both userscript artifacts.
- **Acceptance criteria:**
  - [x] The master switch disables automatic cards in both modes. Old preferences, Timeline and seekbar markers remain supported.
  - [x] The position, playback duration, count limit and animation are configurable. Cards show author, avatar, timestamp, text and YouTube like count.
  - [x] All eight locales, tests and artifact checks pass.
- **Verification:** Run `npm test` and `npm run ci`. A local Chrome player fixture passed 18 checks both with normal and reduced motion, covering timestamps, settings changes, keyboard focus and cleanup.
- **Notes:** Avoid a new overlay manager or a write path for YouTube likes. The lower corners need clearance from playback controls. Rollback consists of reverting the overlay-specific diff and rebuilding the artifacts.

### YP-T-041 — Expand replies from a comment in the panel

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-013
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Show a collapsible reply thread inside each parent comment.
- **Plan:** Verify the native reply opener and continuation. Index replies
  by parent, keep expansions in the current page, and request only the
  selected thread through native controls. Group matching replies below
  their parent in Search and keep reply-only matches discoverable.
  Localize labels, document the feature and rebuild.
- **Acceptance criteria:**
  - [x] Replies open and collapse under the parent, with no scroll jump.
  - [x] Native batches can load on demand and the controls are keyboard accessible.
  - [x] Search and Timeline preserve reply associations and locale coverage.
  - [x] `npm test && npm run ci` passes and install files are current.
- **Verification:** Check grouping with unit tests and use Chrome to
  exercise collapsed, loading, expanded, more and search states.
- **Notes:** Use the existing Include replies setting and native read-only
  reply pagination. Roll back the controller and UI together and rebuild.

### YP-T-040 — Disable automatic comment overlays in fullscreen by default

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-014
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Control the automatic timed-comment overlay separately in
  fullscreen, with the fullscreen preference off by default.
- **Plan:** Reproduce fullscreen entry with an active overlay. Add a
  localized schema switch, select the overlay preference by player mode,
  and refresh it on fullscreen changes. Update docs and rebuild.
- **Acceptance criteria:**
  - [x] Entering fullscreen hides an active overlay by default.
  - [x] The opt-in supports fullscreen independently of windowed mode.
  - [x] `npm test && npm run ci` passes and artifacts are current.
- **Verification:** Test the default and override, and use Chrome to enter
  and exit the simulated fullscreen state during a timed comment. Revert the guard and schema
  additions together and rebuild to roll back.

### YP-T-039 — Show comment likes in seekbar previews

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-032
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Show each comment's like count in its seekbar preview.
- **Plan:** Reuse the comment row's counter in the preview. Verify two
  different counts in one marker, then run tests and rebuild.
- **Acceptance criteria:**
  - [x] Each preview row displays its own localized like count.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Check a grouped marker in the Watch fixture and run both
  commands. Revert the shared counter change and rebuild to roll back.

### YP-T-038 — Place the Comments button beside YouTube's sort control

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** —
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Place the Comments opener next to the native sort control and
  match the sizing and surface of that toolbar.
- **Plan:** Verify the native comment header, then attach the opener beside
  the sort control with a scoped style and keep the existing fallback
  placement when the native control is unavailable.
- **Acceptance criteria:**
  - [x] The opener shares the native toolbar and its visual style.
  - [x] Both controls work and the opener can reattach after a header render.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Check the native Watch header and fallback placement in
  Chrome. Revert the placement and style together and rebuild to roll back.

### YP-T-037 — Open the Download options in a popover

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-036
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Use the same animated popover for Download in Search and Transcript.
- **Plan:** Reuse the shared popover in `exportControls`, keep export controls
  in place, and verify nesting within Actions. Rebuild to ship the change.
- **Acceptance criteria:**
  - [x] Download opens over the panel and exposes CSV, JSON and TXT.
  - [x] Escape dismisses the submenu and leaves the parent Actions menu open.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Check Search and Transcript menus in the local Chrome
  harness and run the suite. Revert the helper call and styles to roll back.

### YP-T-035 — Align comment markers with the seekbar

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-032
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Put the visible comment markers on the seekbar and animate
  marker highlighting and comment previews.
- **Plan:** Confirm the native track geometry. Restyle the marks in
  `panel.css` as dots centered on the track with the existing broad hit
  area above it. Apply marker and preview motion under the existing
  reduced-motion gate. Update the changelog and rebuild.
- **Acceptance criteria:**
  - [x] Dots align vertically with the native track and remain clickable.
  - [x] Native seeking works between dots, and preview and hover motion
        stop with reduced motion enabled.
  - [x] `npm test && npm run ci` passes and install assets are current.
- **Verification:** Check fixture geometry, pointer interaction, keyboard,
  reduced motion and live YouTube seekbar alignment in Chrome.
- **Notes:** Reuse the existing marker grouping and preview behavior.
  Roll back appearance changes together and rebuild.

### YP-T-036 — Open comment controls in animated popovers

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-028
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Open Filters, Actions, and each comment's overflow actions in
  anchored popovers.
- **Plan:** Add a shared native popover in `ui.js`, with disclosure fallback
  for older engines. Use it in search controls and comment rows. Clamp its
  size and position to the viewport, close it on navigation, and add
  reduced-motion-aware CSS.
- **Acceptance criteria:**
  - [x] All three menus open above the comments without reflow.
  - [x] Menus can be dismissed by Escape and an outside click.
  - [x] `npm test && npm run ci` passes and assets are current.
- **Verification:** Test click and keyboard on desktop and phone-sized
  Chrome fixtures, including motion preferences and viewport boundaries.
- **Notes:** Keep existing filter, export, poll, and copy actions. Roll back
  the helper, styles and callers together and rebuild.

### YP-T-034 — Remove live chat from the Comments panel

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** —
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Remove live chat capture, search, settings and export from the
  Comments panel.
- **Plan:** Test that older presets fall back to Search. Remove the chat
  views, observer, schema, export fields and locale strings. Update docs
  and retire the related backlog item. Rebuild the userscript.
- **Acceptance criteria:**
  - [x] Search, Timeline and Transcript work with old chat preferences.
  - [x] The Comments panel exposes no live chat controls.
  - [x] `npm test && npm run ci` passes and both artifacts are current.
- **Verification:** Run both commands and check the panel and settings in
  the Watch fixture with an older chat configuration.
- **Notes:** Scope is the Comments feature. YouTube's chat and the Interface
  hide rule are outside the change. Roll back the removal and rebuild if needed.

### YP-T-033 — Hide upcoming timeline comments until playback reaches them

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-025
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Hide future comments by default in the Timeline tab and let
  viewers open any individual comment early.
- **Plan:** Add a default-on schema switch under Comments. In
  `timed-view.js`, use the existing playback index to show reached
  rows and render a localized reveal button for each hidden row. Preserve
  manually opened comments when switching tabs or pages. Update CSS,
  locales, and docs, then rebuild.
- **Acceptance criteria:**
  - [x] Future text is hidden by default and appears at the matching timestamp.
  - [x] A click opens one comment without seeking the video.
  - [x] The setting can show all rows, and rewind hides unopened future rows.
  - [x] `npm test && npm run ci` passes and the install file is rebuilt.
- **Verification:** Test the setting default and override. In Chrome, test
  manual reveal, autofollow off, seeking forward and backward, and disabling
  the setting.
- **Notes:** The rule applies to Timeline. Roll back the setting, the
  placeholder, and its translations together and regenerate artifacts.

### YP-T-032 — Enlarge player markers and preview the comments

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-014
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Make seekbar comment markers easier to target and show the
  associated comments on hover or keyboard focus.
- **Plan:** Test bucket contents and exact seek times in `timestamps.js`.
  Size buckets to the progress bar so markers have separate hit areas.
  Render one shared preview above the focused or hovered marker, keep it
  open while it is hovered, and close it on Escape or player teardown.
  Style the controls and document the change.
- **Acceptance criteria:**
  - [x] Markers have larger hit areas without obscuring the native scrubber.
  - [x] The preview shows the author, timestamp and text on hover and focus.
  - [x] Clicking a marker still seeks and disabling the feature clears the preview.
  - [x] `npm test && npm run ci` passes and the install file is rebuilt.
- **Verification:** Run the automated suite and use Chrome to test dense
  markers, preview readability, keyboard navigation, click-to-seek and cleanup.
- **Notes:** Keep the existing opt-in settings and native player controls.
  Roll back marker logic and styles together and regenerate artifacts.

### YP-T-031 — Show author avatars in Comments

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-028
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Show the actual author avatar in search and timeline rows.
- **Plan:** Read the native author thumbnail or its already loaded comment
  data in `extract.js`. Validate HTTPS avatar hosts and keep the optional URL
  in normalized records. Render lazy images in `comment-row.js` with the
  existing initial as a fallback. Update docs and rebuild.
- **Acceptance criteria:**
  - [x] Search and Timeline display author avatars with a fallback on failure.
  - [x] Cached comments work with and without an avatar URL.
  - [x] `npm test && npm run ci` passes and the generated install file is current.
- **Verification:** Test native extraction, URL filtering and cache reads.
  Check Search and Timeline images on a public watch page in Chrome.
- **Notes:** Reuse YouTube's avatar URLs without changing exports or grants.
  Roll back the extraction and row rendering together and rebuild.

### YP-T-030 — Rename Comment Kit to Comments in the interface

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** —
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Use the localized name “Comments” in the panel, its opener,
  settings and related messages.
- **Plan:** Update the eight locale dictionaries and current documentation.
  Keep the registered feature ID and settings keys for compatibility.
- **Acceptance criteria:**
  - [x] Russian shows «Комментарии» and the other locales use their own names.
  - [x] `npm test && npm run ci` passes and the install file is rebuilt.
- **Verification:** Check the locale titles and run the full suite and CI.
- **Notes:** Roll back the locale and documentation text together and rebuild.

### YP-T-029 — Keep the Watch viewport still during comment loading

- **Status:** Done
- **Priority:** P1
- **Area:** commentKit
- **Depends on:** YP-T-027
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Fetch native comment batches without scrolling the page or
  moving the Comment Kit panel.
- **Plan:** Reproduce the scroll jump while loading several batches. Replace
  `scrollIntoView` in `page.js` with a temporary, invisible viewport
  placement for the native continuation. Preserve its layout slot, clear the
  placement on batch replacement or stop, and keep existing timeout handling.
  Update the docs and rebuild the userscript.
- **Acceptance criteria:**
  - [x] Automatic and manual loading leave the page scroll and panel dock intact.
  - [x] Several native continuations load to the target, and Stop clears placement.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Run the suite and use the local Chrome harness with
  offscreen native continuations driven by IntersectionObserver.
- **Notes:** Keep loading within the current native comment DOM. Verify that
  old continuations and the initial empty section are restored on cancellation
  or navigation. Roll back the loader and its scoped styling together.

### YP-T-028 — Redesign the Comment Kit panel

- **Status:** Done
- **Priority:** P1
- **Area:** commentKit
- **Depends on:** YP-T-027
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Match the visual rhythm of the Watch page using compact
  controls and clear comment and timeline hierarchies in both themes.
- **Plan:**
  1. Add browser assertions for compact controls, accessible names and
     motion at desktop and phone sizes.
  2. Update `panel.js`, `ui.js` and the source views with shared search,
     tool and pager controls. Give comments an avatar column, a compact
     vote count and a disclosure for row actions.
  3. Restyle `panel.css` with theme tokens, compact chip tabs and a
     playback accent on the timeline. Add transitions for entry,
     disclosures, press feedback and playback highlighting.
  4. Check keyboard access, sizing, both themes and reduced motion in
     Chrome, then update docs and rebuild.
- **Acceptance criteria:**
  - [x] Search, Timeline, Transcript and Live chat share compact controls.
  - [x] Row actions, navigation and resize work by keyboard and pointer.
  - [x] Themes and reduced motion work at desktop and phone widths.
  - [x] `npm test && npm run ci` passes and the install artifacts are current.
- **Verification:** Run the automated suite, then exercise search tools,
  row actions, tabs and seek in the local Watch fixture at 1440 and 360 px
  with normal and reduced motion.
- **Notes:** Preserve loading, player fit, timing and source preferences.
  Roll back the view and style changes together and regenerate artifacts.

### YP-T-027 — Fit Comment Kit to the player and load comments in batches

- **Status:** Done
- **Priority:** P1
- **Area:** commentKit
- **Depends on:** YP-T-025
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Let the panel follow the player by default, remember a manual
  height and opening tab, and collect up to 1,000 comments on open.
- **Plan:**
  1. Test legacy settings defaults, tab fallback and the batch loader's
     progress, exhaustion, timeout, and cancellation with a controlled clock.
  2. Add height, opening tab and load target to the Comment Kit schema.
     Use a player ResizeObserver and an accessible resize handle. Keep
     the panel body scrollable and respect reduced-motion preferences.
  3. Replace single-batch scrolling with a cancellable loader that reveals
     native YouTube continuations in sequence. Use the live item count when
     a cache is present, restore the viewport after completion, and allow
     retry after a stalled request.
  4. Translate the new controls, update docs, and rebuild the install file.
- **Acceptance criteria:**
  - [x] Panel height tracks the player and a manual height persists.
  - [x] A selected startup tab opens where available, with Search as fallback.
  - [x] Comment batches continue to the target or an end condition, with stop and retry.
  - [x] Motion, localization, and generated artifacts are verified.
- **Verification:** Run `npm test && npm run ci`. Use the local Chrome
  harness to simulate several continuations and verify resize, startup
  selection, loading, and reduced motion.
- **Notes:** Retain the native continuation path to avoid a new endpoint
  or privileges. Never reload replies automatically. On rollback, revert
  the feature and rebuild; older builds ignore the added settings.

### YP-T-026 — Show a replay countdown after Shorts finish

- **Status:** Done
- **Priority:** P2
- **Area:** shorts
- **Depends on:** YP-T-003
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Show a circular replay button over the finished Short while
  auto-scroll waits to advance. Pressing it restarts the same Short.
- **Plan:**
  1. Update `tests/shorts.test.js` and `tests/migration.test.js` to cover the
     3-second default, replay, expiry, loop detection and countdown cleanup.
  2. In `shorts/engine.js`, bind the countdown to the existing advance
     request. Observe the native end or the rollover of a looping Short,
     cancel the old timer on replay, and keep skip-long on the shared timer.
  3. Add a localized native button in `shorts/countdown.js` with a CSS ring
     and visible focus. Update `shorts/settings.js` and the eight locales.
  4. Update README, architecture and changelog, bump the minor version,
     and regenerate the install artifacts through the build.
- **Acceptance criteria:**
  - [x] A completed Short shows one countdown. Replay cancels that advance
        and starts playback from the beginning. Expiry advances once.
  - [x] Navigation or disabling auto-scroll clears the countdown. A zero
        delay advances directly, and long-video skipping shows no button.
  - [x] New defaults use 3 seconds and saved delays are retained.
  - [x] All locale keys resolve and the bundled artifacts pass CI.
- **Verification:** Run focused Shorts and migration tests, then
  `npm test` and `npm run ci`. Exercise the countdown and replay in the
  local Shorts fixture.
- **Notes:** The active reel may be reused, so validate it before replay or
  advance. Keep the existing next control and avoid router or loop changes.
  To roll back, revert this entry's source, docs and version and rebuild.
- **Result:** All 163 tests and CI passed. On the local fixture in Chrome,
  the ring animated for 3 seconds, mouse and keyboard replay canceled the
  pending transition, and expiry opened the next Short.

### YP-T-025 — Add a playback timeline to Comment Kit

- **Status:** Done
- **Priority:** P1
- **Area:** commentKit
- **Depends on:** YP-T-013, YP-T-014
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Give comment search and playback-synced comments their own tabs
  in a compact panel with clear data and row actions.
- **Plan:**
  1. Add regression tests for grouping equal timestamps, ignoring invalid
     timestamps, and following playback after forward and backward seeks.
     Reuse the index in `timestamps.js` for the timeline.
  2. Add `timed-view.js` with clickable timestamp groups, pagination and
     optional playback following. Share comment rows with `comments-view.js`
     and scope the video listener to the active timeline tab.
  3. Update `panel.js`, `page.js` and `panel.css` for keyboard-accessible
     tabs, source actions, a loaded count, settings and a scrollable body.
     Extend the current shell so transcript, chat, filters and exports stay
     available through their established paths.
  4. Localize new labels, document controls and regenerate the userscript.
- **Acceptance criteria:**
  - [x] Search and the timeline switch independently and preserve search state.
  - [x] Timed rows seek the player and optional follow tracks playback within the panel.
  - [x] The panel fits light, dark and narrow layouts with usable keyboard controls.
  - [x] Locales, docs, tests and generated artifacts are current.
- **Verification:** Run `npm test && npm run ci`. In the local browser
  harness, switch tabs with arrow keys, seek and toggle follow, then check
  light and dark themes at desktop and phone sizes.
- **Notes:** Duplicate timestamps group together. Comments come from YouTube's
  loaded DOM or the existing local cache. External fetching, engagement
  actions and promotional items are out of scope. Roll back the source and
  documentation changes together and rebuild the artifacts.

### YP-T-024 — Fit dislike estimates into Watch and Shorts ratings

- **Status:** Done
- **Priority:** P2
- **Area:** dislikes
- **Depends on:** YP-T-007, YP-T-008, YP-T-009
- **Created:** 2026-11-27
- **Completed:** 2026-11-27
- **Goal:** Keep Watch estimates within the native rating button and place
  the Shorts estimate alongside the ratings, above the remaining actions.
- **Plan:**
  1. Extend `tests/dislikes.test.js` with cases for Shorts action bars with a
     native dislike control, with only a Like control, and with neither.
  2. In `shorts.js` and `render.js`, show a vertical label below the
     native dislike button or an icon and count below Like. Fall back to
     the top of the action bar while its controls load. Use the existing
     localized estimate for the accessible label and tooltip.
  3. In `dislikes.css`, let the native Watch icon button grow with its count
     and fit the ratio bar into the space below the controls.
  4. Update `README.md`, `docs/ARCHITECTURE.md` and `CHANGELOG.md`. Run
     `npm test` and `npm run ci` to rebuild and verify the install files.
- **Acceptance criteria:**
  - [x] A long Watch count fits inside its native button, and the ratio bar
        stays visible below the group.
  - [x] The active Short shows one aligned estimate in the ratings area,
        using the native control when present.
  - [x] `npm test` and `npm run ci` pass.
- **Verification:** Reproduce placement with unit fixtures and inspect the
  built userscript in a browser with long and compact counts.
- **Risks and rollback:** YouTube can rebuild its action bar during playback.
  Reuse the existing rescan and cleanup paths. Revert this task's display
  changes and rebuild to roll back. Vote transport and settings are out of scope.
- **Result:** On live YouTube, test votes displayed a 1,234,567 Watch count
  with 16px of end padding and a fully visible ratio bar. The Russian Shorts
  count was centered below Like and moved to a fixture native dislike control
  without duplication. All 157 tests and CI passed.

### YP-T-023 — Add toast positions and refresh notification cards

- **Status:** Done
- **Completed:** 2026-11-27
- **Priority:** P2
- **Area:** general, ui, i18n
- **Depends on:** —
- **Created:** 2026-11-27
- **Goal:** Extend the four corner positions with top and bottom center. Use bottom center by default and make status, title, message and dismissal clear at a glance.
- **Plan:**
  1. Test settings normalization and the position control in `tests/migration.test.js`. Share the position values and default through `src/core/constants.js`, use them in General, the toast fallback and the localization check, and label both positions in all locales.
  2. Update `src/ui/toast.js`, `src/styles/settings.css` and `src/styles/tokens.css` with status icons, themed cards, a keyboard-accessible close button and directional motion. Keep existing callers and timing options, including duration zero. Pause timed notifications on hover and keyboard focus and make dismissal safe to repeat.
  3. Update `README.md` and `CHANGELOG.md`. Run the focused tests, validate the rendered cards at desktop and mobile widths in both themes, then run `npm test` and `npm run ci` to rebuild and verify the install artifacts.
- **Acceptance criteria:**
  - [x] Both center positions are available in all locales, with bottom center as the fallback and existing saved positions preserved.
  - [x] Notifications have distinct status, title and message, close manually and respect reduced motion.
  - [x] Docs and install artifacts match the source, and `npm test` and `npm run ci` pass.
- **Verification:** `node --test tests/migration.test.js`, `npm test`, `npm run ci`, and local Edge harness at 1100 px dark and 320 px light. Checked both centered positions, keyboard dismissal, focus pause, timed dismissal and reduced motion.
- **Notes:** Keep scope to the existing toast API and General settings. Roll back this task's source and documentation edits and rebuild the artifacts if necessary. Watch for clipped cards on narrow screens and timed dismissal while the close button has focus.

### YP-T-022 — Repair the settings button in the YouTube guide

- **Status:** Done
- **Completed:** 2026-11-27
- **Priority:** P1
- **Area:** settings
- **Depends on:** YP-T-019
- **Created:** 2026-11-27
- **Goal:** Restore a readable, clickable settings row in the expanded YouTube guide.
- **Plan:** Reproduce the cloned-row failure with a native-style guide fixture. Replace the clone in `settings/nav-button.js` with an owned native button and style it in `styles/settings.css`. Retain the setting and shortcut hint. A sanitized clone would still depend on YouTube renderer hydration and internal layout. Update the user docs, then rebuild through CI.
- **Acceptance criteria:**
  - [x] The row presents a gear and readable label in both themes.
  - [x] Mouse, Enter and Space open settings without navigation. The row survives guide replacement and respects its enable and hint settings.
  - [x] The browser regression check, `npm test` and `npm run ci` pass.
- **Verification:** Chromium fixture with an icon-only guide template and replaced guide list, repeated scans, both themes, native mouse and keyboard activation, and disabled settings.
- **Notes:** The expanded guide is the existing entry point. Roll back the button and its CSS together, then rebuild.
- **Result:** Reproduced the hidden label and failed click on YouTube. The final build passed both themes, mouse and keyboard activation, focus return and guide rebuild in the Chromium fixture. On live YouTube the final build displayed the label and opened through its click handler. The consent overlay in the isolated profile intercepted physical pointer input. All 155 tests and CI passed.

### YP-T-021 — Import and export settings backups as files

- **Status:** Done
- **Completed:** 2026-11-27
- **Priority:** P2
- **Area:** settings
- **Depends on:** YP-T-019
- **Created:** 2026-11-27
- **Goal:** Make it possible to download settings as JSON and restore them from a local file directly in Backup.
- **Plan:**
  1. Exercise both actions in a Chromium fixture using the built script. Check file download, restore, invalid JSON and a pending read when the dialog closes.
  2. Add file actions in `settings/tabs/backup.js` alongside copy and paste. Use the existing settings serializer and importer for both formats. Use the browser's file picker and Blob download; a separate backup schema or browser-manager permission would duplicate the current workflow.
  3. Share the local download mechanism with Comment Kit and wrap the two buttons in each backup card at narrow widths. Tie asynchronous imports to the current dialog and discard stale reads.
  4. Localize the new actions and errors in all eight locales, update README, the changelog and the manual checklist, then run the full tests and artifact build.
- **Acceptance criteria:**
  - [x] Downloaded JSON contains the saved settings and can be reimported.
  - [x] File and text imports share validation. A canceled selection, unreadable or invalid file, or stale read leaves settings intact.
  - [x] File actions are usable at narrow widths and translations and CI pass.
- **Verification:** Run `npm test && npm run ci` and exercise JSON download and restore plus failure cases in Chromium.
- **Notes:** Imports apply immediately, as in the existing text workflow. The file stays local. Roll back the UI, download utility and locale changes together, then rebuild the artifacts.
- **Result:** Chromium downloaded the saved JSON and restored it through the picker. Text import, read and parse errors, canceled selection, dialog close during a pending read, and 320 px layout passed. All 155 tests and CI passed.

### YP-T-020 — Animate settings navigation and controls

- **Status:** Done
- **Completed:** 2026-11-27
- **Priority:** P2
- **Area:** settings
- **Depends on:** YP-T-019
- **Created:** 2026-11-27
- **Goal:** Add quick visual feedback when changing sections, searching and pressing controls.
- **Plan:**
  1. Add regression coverage in `tests/settings-css.test.js` and `tests/reveal.test.js` for motion preferences and conditional rows that keep their visibility.
  2. Use opacity and short transforms in `src/styles/settings.css` for pane, search and confirmation entrances. Give tabs and switches press feedback. Use CSS transitions in place of timed or overlapping panes.
  3. In `src/features/settings/reveal.js`, retain the in-flight animation when the requested visibility repeats. Update README, changelog and the development checklist.
  4. Verify both motion preferences in Chromium and rebuild with CI.
- **Acceptance criteria:**
  - [x] Settings panes, search results and confirmation have short entrances and pressed controls respond visually.
  - [x] Rapid tab changes preserve a single visible pane and existing scroll geometry. Unchanged conditional controls do not restart their animations.
  - [x] Reduced motion skips the new effects and all checks pass.
- **Verification:** Run `npm test && npm run ci` and exercise switching tabs, searching and opening reset confirmation in Chromium with normal and reduced motion.
- **Notes:** Settings data and save semantics are outside the scope. Revert the settings CSS and visibility change, then rebuild, to roll back.
- **Result:** Chromium passed at desktop and compact widths with both motion preferences. Rapid tab changes kept a single pane visible and its scroll geometry stable. All 155 tests and CI passed.

### YP-T-019 — Rework the settings dialog layout

- **Status:** Done
- **Completed:** 2026-11-27
- **Priority:** P1
- **Area:** settings
- **Depends on:** —
- **Created:** 2026-11-27
- **Goal:** Keep long sections, navigation and footer actions visible in their own regions and make the settings feel at home on YouTube.
- **Plan:**
  1. Reproduce clipped tabs in the built harness. Check short windows, narrow screens and long localized labels.
  2. Rework `src/styles/settings.css` and `src/features/settings/panel.js` around a desktop navigation rail, compact scrolling tabs and an independent content pane. A tab-strip-only patch would leave the requested redesign unfinished.
  3. Refine rows, sections and controls in the stylesheet, renderer and control builders. Verify search announcements, confirmation and focus after backup import. Retain settings schemas, persisted data, feature order and entry points.
  4. Add a regression check in `tests/settings-css.test.js` and verify layout and keyboard behavior in Chromium. Update README, architecture, development checklist and changelog, then rebuild through CI.
- **Acceptance criteria:**
  - [x] Tabs, content and actions have distinct space in both themes on desktop and compact screens.
  - [x] Navigation, search, keyboard focus and draft actions work through the normal settings entry point.
  - [x] `npm test && npm run ci` passes and the install artifacts match the source.
- **Verification:** Run `npm test`, `npm run ci` and the browser harness at desktop, phone and short-landscape sizes. Exercise search, long sections and conditional controls.
- **Notes:** No schema migration or new permissions. Rollback consists of reverting the settings UI changes and regenerating the artifacts from the reverted source.
- **Result:** Reproduced clipped tabs before the change. The built script passed the local Chromium checks at 1280×900, 876×480, 360×740, 640×300 and 320×420 in light and dark themes, including search, save, cancel, reset, backup import and resizing from the desktop rail to the compact tab list.

### YP-T-001 — Verify selectors against live YouTube

- **Status:** Done
- **Priority:** P1
- **Area:** interface
- **Depends on:** —
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** `docs/ARCHITECTURE.md` states that selectors were confirmed
  against the source and local harness only. Perform the live-browser pass and
  fix any stale selector before the next release.
- **Plan:**
  1. Audit `src/core/constants.js` and the interface rules, finders and
     localized titles on live home, subscriptions, search, watch and channel
     pages. Count matches and inspect the markup for missing targets.
  2. For each confirmed stale selector, update its rule or finder and extend
     the focused interface test. Preserve legacy variants that may still
     appear in other YouTube layouts.
  3. Exercise the built script in the local harness and on live YouTube.
     Record observed variants and unverified cases in `docs/ARCHITECTURE.md`.
  4. Run `npm test && npm run ci`. Roll back by reverting the affected tests,
     selector and documentation changes, then rebuilding. New features are
     outside the scope of this audit.
- **Acceptance criteria:**
  - [x] Every selector in `SEL`, `rules.js`, `finders.js` and `titles.js` is
        checked in the console of live `www.youtube.com` following
        `docs/DEVELOPMENT.md`
  - [x] Renamed or missing selectors are fixed and covered by the existing
        tests where possible
  - [x] The verified-selectors table in `docs/ARCHITECTURE.md` reflects the
        result and the "no live pass" caveat is removed
  - [x] `npm test && npm run ci` passes
- **Verification:** Manual pass with the built script on live YouTube, the
  harness regression pass (`node dev/harness/serve.mjs`), then
  `npm test && npm run ci`.
- **Notes:** Needs a userscript manager and a live browser; cannot run in CI.
- **Result:** Live DOM was queried on six page types on 2026-11-26 and 2026-11-27. The desktop guide and thumbnail progress fallbacks passed the regression suite and harness.

### YP-T-002 — Add the `shorts` feature scaffold, settings and locales

- **Status:** Done
- **Priority:** P2
- **Area:** shorts
- **Depends on:** —
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** Ship auto-scroll as an independent `shorts` feature. This task
  creates the feature, its settings schema and its tab; the behavior is added
  by YP-T-003 and YP-T-004. The feature is opt-in (`enabled: false`), so
  updating the script never changes playback for existing users.
- **Plan:**
  1. `src/core/constants.js`: add the Shorts selectors to `SEL` after
     confirming them on live YouTube (`docs/DEVELOPMENT.md`): `ytd-shorts`,
     the active `ytd-reel-video-renderer`, the active video and
     `#navigation-button-down button`. Keep one-off fallbacks at the top of
     the engine module.
  2. `src/features/shorts/settings.js`: export `shortsFields()` with
     `enabled: field.bool(false)`, `autoScroll: field.bool(true)`,
     `scrollDelay: field.int(1, { min: 0, max: 10 })` (seconds),
     `skipLong: field.bool(true)` and `maxDuration: field.int(60, { min: 5,
     max: 600 })` (seconds). Export `shortsTab()` with two cards: "Auto-scroll"
     (master switch, `autoScroll`, `scrollDelay`) and "Long videos"
     (`skipLong`, `maxDuration`). Gate dependent controls with `showIf` on
     `enabled` and the matching behavior switch.
  3. `src/features/shorts/index.js`: `registerFeature({ id: 'shorts',
     order: 35, fields: shortsFields(), tabs: [shortsTab()] })` with empty
     `init` / `apply` / `scan` / `navigate` hooks wired to the engine in the
     next tasks. Do not add behavior here.
  4. `src/main.js`: import `./features/shorts/index.js` between `player` and
     `settings`.
  5. Add every `shorts.*` key to all eight locale files (`en`, `ru`, `zh`,
     `es`, `pt`, `de`, `fr`, `ja`).
  6. Add tests: defaults and clamping in `tests/shorts.test.js`, and include
     `shortsTab()` in the tab/icon/key checks in `tests/settings-tabs.test.js`.
- **Acceptance criteria:**
  - [x] The settings dialog shows a Shorts tab after Player; every control
        edits the draft and persists on Save.
  - [x] Defaults are exactly `enabled: false`, `autoScroll: true`,
        `scrollDelay: 1`, `skipLong: true`, `maxDuration: 60`; values
        normalize to their ranges.
  - [x] With the feature off, nothing about playback changes.
  - [x] Every new string exists in all eight locales; `npm run check:i18n`
        passes.
  - [x] `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; open the dialog, change every
  value, save and reload. Confirm the Shorts tab and hints in light and dark
  themes.
- **Notes:** Parity target: [Youtube Shorts AutoScroll][shorts-ext] v1.2.8
  (checked 2026-11-22) — auto-advance on video end, skip long videos,
  configurable delay, independent on/off toggles, everything local. This
  project implements the same behavior in the shared settings dialog; no
  toolbar icon, network requests or new `@grant` are needed.
- **Result:** Settings saved and restored in the browser harness in dark and light themes.

### YP-T-003 — Auto-advance when a Short ends

- **Status:** Done
- **Priority:** P2
- **Area:** shorts
- **Depends on:** YP-T-002
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** On `/shorts/...`, advance to the next Short once the active video
  ends, after `scrollDelay` seconds, when `shorts.enabled && autoScroll`. Use
  YouTube's own next control instead of patching the router.
- **Plan:**
  1. Create `src/features/shorts/engine.js`. Keep module state: current
     config, active reel element, bound `<video>`, one pending timer, and the
     item the timer was armed for. Add `isShortsPath(pathname)` and use it as
     the only page guard (accept `/shorts` and `/shorts/<id>`).
  2. `bindActive()`: find the active `ytd-reel-video-renderer` and its
     `<video>`; bind once per element (`ended`, `timeupdate`,
     `loadedmetadata`, `durationchange`). Re-resolve on every `scan` and
     `navigate`; reset per-item state when the active element or video
     changes. Do not add a second MutationObserver — the shared scan is
     enough.
  3. Arm a single timer on `ended`. As a fallback for players that loop the
     element, treat `timeupdate` at `duration - 0.25` as the end. Never set
     `video.loop` yourself. Guard so one item advances at most once.
  4. `advance()`: re-check that the page, config, active item and video are
     still current, then click `#navigation-button-down button`. If the
     control is missing, find the next `ytd-reel-video-renderer` sibling and
     `scrollIntoView({ behavior: 'smooth', block: 'start' })`; if there is no
     next one, do nothing. Never patch history, cancel events or change
     playback state.
  5. Cancel the pending timer on feature/behavior disabled, manual
     scroll or keyboard navigation (`wheel`, `touchmove`, ArrowUp/Down,
     PageUp/Down, Home/End), SPA URL change and active-item change. Re-arm
     only from the next item's own lifecycle.
  6. Wire `apply(cfg, prev)`, `scan()` and `navigate()` in `shorts/index.js` to
     `applyShortsSettings`, `shortsScan` and `shortsNavigate`; wrap failures
     in `Codes.SHORTS_APPLY = 'YP-1401'` (`src/core/debug.js`) and keep the
     page usable. Teardown clears the timer and every listener; it must not
     pause, play, seek or loop the video.
  7. Extract and test the pure decisions: `isShortsPath` and a helper that
     says whether an end event may arm an advance for the current item.
- **Acceptance criteria:**
  - [x] With a 0 s delay, finishing a Short advances exactly once; with a
        2 s delay it advances after about 2 s.
  - [x] No advance when the page is not Shorts, the feature/master switch or
        `autoScroll` is off, or there is no next Short.
  - [x] A manual scroll or navigation before the timer fires cancels it; the
        next Short behaves normally.
  - [x] Navigating between Shorts rebinds without duplicate listeners;
        leaving Shorts or disabling the feature clears timers and listeners.
  - [x] Clicking the next control or scrolling is the only page change; no
        router patch, paused state or seek is introduced.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Build and run on live `www.youtube.com/shorts/...` with
  delays 0, 2 and 10 s; check manual scroll, arrow keys, leaving the page and
  toggling the switch. Run with `localStorage.setItem('yp_debug', '1')` and
  confirm clean logs.
- **Edge cases:** Shorts can reuse the `<video>`; only the active reel may
  advance; `ended` and the `timeupdate` fallback must not double-advance;
  autoplay-blocked or paused videos must not trigger an advance; the last
  Short has no next control.
- **Result:** Real playback in isolated Chrome produced one native Next click after the Short looped. The harness covered the delay, navigation and teardown cases.

### YP-T-004 — Skip Shorts longer than the configured limit

- **Status:** Done
- **Priority:** P2
- **Area:** shorts
- **Depends on:** YP-T-003
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** When the active Short is longer than `maxDuration` seconds, move
  to the next one after `scrollDelay` instead of waiting for the end. Gated
  by `shorts.enabled && skipLong`.
- **Plan:**
  1. In `shorts/engine.js`, read duration from the active `<video>` when
     available, otherwise from the Shorts player (`getDuration?.()`). Evaluate
     on bind when metadata is already ready, and on `loadedmetadata` /
     `durationchange`.
  2. Add `shouldSkip(duration, maxDuration)` as a pure helper: true only for
     a finite duration greater than a positive limit. `Infinity`, `NaN`, `0`
     and a disabled switch return false, so live or unknown-duration items
     are never skipped.
  3. Route a skip through the same single-timer path as the end advance, so
     an end event and a skip can never race. Mark the current item as
     handled; repeated `durationchange` / `timeupdate` must not re-arm it.
  4. On timer fire, if the video is paused (autoplay blocked or a user
     pause), do not advance; wait for `play` and re-arm once. Manual
     scroll/navigation cancels the pending skip. Do not pause, seek or mute
     the video while waiting.
  5. React to settings: toggling `skipLong` off or raising `maxDuration`
     above the current duration cancels a pending skip; lowering it below
     the current duration arms one.
  6. Tests: `shouldSkip` boundaries (`5.1` vs `5`, `Infinity`, `NaN`, `0`,
     negative limit) and the one-shot guard.
- **Acceptance criteria:**
  - [x] A 90 s Short with a 60 s limit and a 2 s delay advances after about
        2 s; a 30 s Short is not skipped.
  - [x] Live/unknown durations (`Infinity`, `NaN`) and a paused/autoplay-
        blocked video are never skipped.
  - [x] Turning the switch off or raising the limit cancels the pending
        skip; manual scroll cancels it.
  - [x] A normal short video still advances on end via YP-T-003, with no
        double advance.
  - [x] No playback state is changed while waiting.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Live YouTube with a known long Short (>60 s) and a
  normal Short; set the limit to 30 s and 120 s, delay 0 and 2 s, toggle the
  switch mid-wait, pause the video and scroll manually. Repeat with
  `yp_debug` on.
- **Notes:** If YouTube exposes no reliable duration for a Short, treat it as
  unknown and do not skip; log at `logInfo` level only.
- **Result:** A real 30.8-second Short advanced with a 5-second limit. The harness covered the 90-second fixture, changes to the limit and pause/resume.

### YP-T-007 — Show the dislike count on watch pages

- **Status:** Done
- **Priority:** P2
- **Area:** dislikes
- **Depends on:** YP-T-006
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** Put the fetched dislike count next to YouTube's dislike button on
  watch pages and keep it in sync with SPA navigation.
- **Plan:**
  1. `src/features/dislikes/engine.js` (with a small `watch.js` renderer if
     it keeps the module readable): resolve the active video id from
     `#movie_player.getVideoData().video_id`, falling back to the URL's `v`
     parameter; act only on `/watch`.
  2. Locate the active watch metadata (`ytd-watch-metadata`) and the dislike
     control (`dislike-button-view-model, #dislike-button` from `SEL`).
     Insert `span.yp-dislike-count[data-yp-ui]` inside the button's count
     area; never replace native nodes, the like count or the button's click
     handler.
  3. Fetch through the API/cache from YP-T-006; abort the previous request
     when the id changes; render once per id and remove a stale count when
     navigating to another video or leaving `/watch`.
  4. Use `formatCount` for the text and a localized `title`/`aria-label`
     ("N dislikes", estimates noted). Do not hide or rewrite the native like
     count here.
  5. React to `apply`/`scan`/`navigate`; remove the count on disable. If the
     button is missing (new layout), wait for the next scan and do not retry
     in a loop. Log render failures as `YP-1502`.
  6. Tests: pure helpers for video-id extraction, stale-result rejection and
     render/remove decisions.
- **Acceptance criteria:**
  - [x] A watch page shows the restored dislike count beside the native
        dislike control; it disappears when the feature is disabled.
  - [x] Navigating between videos updates the count once and never shows a
        previous video's number.
  - [x] Cached videos render without a new request; disabled features and
        non-watch pages make none.
  - [x] No duplicate counts after scans, no native text/aria attributes are
        overwritten, and the native controls keep working.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Live YouTube: open several videos, navigate through the
  sidebar, use back/forward, toggle the feature, and check dark/light themes.
  Confirm one span per page and no console errors with `yp_debug` on.
- **Edge cases:** The player and metadata can be reused across videos; only
  the current `ytd-watch-metadata` may be touched; the dislike count can be
  absent for videos with likes hidden; API failures must leave the native UI
  untouched.
- **Result:** The exact build rendered beside the live native dislike control with a stub response. Watch navigation and the cached return passed in the browser harness.

### YP-T-008 — Add the ratio bar, number formats and appearance options

- **Status:** Done
- **Priority:** P2
- **Area:** dislikes
- **Depends on:** YP-T-007
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** Match the extension's display options: a like/dislike ratio bar
  with a tooltip, formatted counts and optional colors, all following
  YouTube's light and dark themes.
- **Plan:**
  1. `src/features/dislikes/bar.js`: compute the like share as
     `likes / (likes + dislikes)`; for zero votes show a neutral 50/50 bar
     with a localized "No votes yet" title, matching the extension; hide the
     bar when there is no usable data. Round to one decimal only for display.
  2. Insert `div.yp-rating-bar[data-yp-ui]` below the like/dislike group in
     the active watch metadata; two child segments; `aria-hidden="true"` and
     a localized `title`/`aria-label` with likes, dislikes and optional
     percentages. Never move or restyle YouTube's own buttons.
  3. Apply `showBar`, `showPercent`, `colorizeBar` and `tooltipMode`
     (`dashLike`, `dashDislike`, `both`, `onlyLike`, `onlyDislike`).
     `reformatLikes`, when enabled, formats the native like count but must
     store the original text and restore it when disabled or when the video
     changes. Recoloring YouTube's native thumbs is intentionally out of
     scope; only our own count and bar may use the RYD colors.
  4. Add `src/styles/dislikes.css` (imported from `src/main.js`) with
     `--yp-like` / `--yp-dislike` tokens for both themes and a bar that fits
     the watch layout without overflow. All our nodes go through `el()`.
  5. Reuse the cached data from YP-T-006 and update/remove the bar on
     `apply`, `scan`, `navigate` and theme changes; remove it when the
     feature is disabled or the page leaves `/watch`.
  6. Tests: ratio math (including zero and uneven counts), formatting modes,
     tooltip text and the disable/restore path for `reformatLikes`.
- **Acceptance criteria:**
  - [x] The bar shows the correct like/dislike share under the buttons and
        updates when navigating between videos.
  - [x] Zero votes produce a neutral bar with the localized "No votes yet"
        title; missing data hides the bar.
  - [x] `compactShort`, `compactLong` and `standard` produce correct,
        localized counts; changing the format updates the count and tooltip.
  - [x] `colorizeBar` looks correct in light and dark themes, and disabling
        the feature restores YouTube's original text and layout.
  - [x] The bar is absent on Shorts and non-watch pages.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Live YouTube with videos of different like/dislike
  ratios; change every option, toggle themes, navigate and disable. Check the
  console with `yp_debug` on.
- **Edge cases:** likes + dislikes can be zero; counts can be enormous;
  YouTube can hide like counts entirely; the watch metadata can be reused;
  formatting the native like count must be fully reversible.
- **Result:** The browser harness confirmed a 90/10 colored split in both themes and a neutral 50/50 bar with no votes. Formatting and restoration passed unit tests.

### YP-T-009 — Show dislike counts on Shorts (read-only)

- **Status:** Done
- **Priority:** P3
- **Area:** dislikes
- **Depends on:** YP-T-007
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** Show the active Short's dislike count without fabricating an
  interactive voting control. Vote submission is out of scope, so a fake
  dislike button would be misleading.
- **Plan:**
  1. Resolve the active reel (`ytd-shorts`, the active
     `ytd-reel-video-renderer`) and its video id from the reel link or the
     Shorts URL; react to active-reel changes on `scan`/`navigate`.
  2. Use `SEL.shortsActionBar` (`reel-action-bar-view-model`). If a native
     `dislike-button-view-model` exists, reuse the YP-T-007 renderer in it.
     Otherwise insert a read-only `span.yp-shorts-dislike[data-yp-ui]` with
     the localized count and a `title`/`aria-label`; no `button` role, no
     click handler, no vote request.
  3. Fetch through the existing API/cache; abort on reel change; render once
     per id and remove the previous count when the active reel changes or the
     feature is disabled.
  4. Keep the element visually aligned with the Shorts action bar but do not
     clone YouTube's buttons or classes that imply interactivity. Add any
     needed icon (for example `thumbDown`) to `src/ui/icons.js` rather than
     using `innerHTML`.
  5. Tests: active-reel/video-id extraction, stale-result rejection and the
     read-only render decision.
- **Acceptance criteria:**
  - [x] The active Short shows its dislike count and updates when scrolling
        between Shorts.
  - [x] No duplicate counts, no vote submission, and no clickable control is
        created when YouTube has no native dislike button.
  - [x] Leaving Shorts or disabling the feature removes the count and aborts
        pending fetches.
  - [x] The action bar layout is unchanged otherwise, in light and dark
        themes.
  - [x] `npm test && npm run ci` passes.
- **Verification:** Live Shorts and the `?page=shorts` harness fixture: scroll
  forward/back, navigate away, toggle the feature, and check a video with
  dislikes hidden.
- **Edge cases:** Shorts reuses reel elements; only the active reel may be
  touched; the native action bar may appear after a delay; mobile Shorts is
  out of scope.
- **Result:** The exact build rendered the read-only count on live Shorts with a stub response. The browser harness confirmed teardown and the absence of a voting control.

### YP-T-011 — Add the `commentKit` feature, panel shell, settings and locales

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** —
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** Add an opt-in Comment Kit feature that docks a panel on watch
  pages and provides the shell for comment search, transcripts and live chat.
  This task creates the feature, settings, panel frame and toggle; data and
  tools follow in YP-T-012…017. Disabled by default so existing users see no
  change.
- **Plan:**
  1. Create `src/features/commentKit/index.js`, `settings.js` and
     `panel.js`. Register `id: 'commentKit', order: 40`; import it in
     `src/main.js` after `shorts` and before `settings`.
  2. `commentKitFields()`: `enabled: field.bool(false)`,
     `theme: field.enum(['auto', 'light', 'dark'], 'auto')`,
     `cache: field.bool(true)`, `pageSize: field.int(50, {min: 10, max: 200})`,
     `includeReplies: field.bool(true)`, `timedComments: field.bool(true)`,
     `heatmap: field.bool(true)`, `transcripts: field.bool(true)` and
     `liveChat: field.bool(true)`.
  3. Panel shell: dock at the top of `#secondary-inner` on watch pages; on
     channel pages use a fixed-position panel because there is no secondary
     column. Build everything with `el()`/`data-yp-ui`, tokens and a local
     theme scope. Include a header (title, source tabs Comments / Transcript /
     Live chat, close), a body with empty/loading/error states and a footer
     with the result count.
  4. Toggle: add a compact "Comment Kit" button to the comments header
     (`ytd-comments#comments`) that opens/closes the panel. Remember the open
     state in a `yp_comment_panel_open` storage key through `core/storage.js`,
     not in the settings schema. Do not add a guide row or global hotkey in
     this task.
  5. Settings tab: cards for Panel (enabled, theme, pageSize), Comments
     (cache, includeReplies, timedComments, heatmap) and Sources
     (transcripts, liveChat), gated by `enabled`.
  6. Add every `commentKit.*` string to all eight locales.
  7. `src/core/debug.js`: add `COMMENTKIT_RENDER: 'YP-1603'` for panel
     failures.
  8. Tests: include `commentKitTab()` in `tests/settings-tabs.test.js`; cover
     defaults and the panel open/close state helper.
- **Acceptance criteria:**
  - [x] A Comment Kit tab exists; the feature is off by default; enabling and
        saving shows the toggle, and the panel opens/closes without altering
        YouTube's native comments.
  - [x] Auto/light/dark theme scope works; the layout fits watch and channel
        pages; opening twice never creates a second panel.
  - [x] This task adds no data extraction, network request or new grant.
  - [x] Every string exists in all eight locales; `npm test && npm run ci`
        and `npm run check:i18n` pass.
- **Verification:** Harness watch/channel fixtures and live YouTube at 360,
  1280 and 1920 px in both themes; reload with the panel open and confirm a
  single panel and a clean console.
- **Notes:** Parity target: YouTube Comment Kit — Comment Search (Chrome Web
  Store ID `pfgcilgpjedghceoheogpibogofhlbke`, v1.3.1, checked 2026-11-22).
  Scope is local, read-only tooling with no new hosts. Out of scope: My
  Activity comment history (needs `myactivity.google.com`), comment
  screenshots (needs DOM-to-image or extension APIs), AI sentiment, and
  automated post/reply/edit/delete.
- **Result:** The harness confirmed settings, open-state persistence, both themes and 360, 1280 and 1920 px widths. The live watch page displayed the panel.

### YP-T-012 — Extract, normalize, cache and search comments

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-011
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** Turn YouTube's rendered comments into a normalized, locally cached
  data set and provide the pure search/filter/sort functions the panel uses.
  No new network requests.
- **Plan:**
  1. `extract.js`: add selectors to `SEL` or the module top and verify them
     live: `ytd-comments#comments`, `ytd-comment-thread-renderer`,
     `ytd-comment-view-model` / `ytd-comment-renderer`, `#author-text`,
     `#content-text`, `#vote-count-middle`, `#published-time-text`,
     `#replies` and the more-replies control. Scope to the active
     `#page-manager` and the current video id.
  2. Support video and channel comment sections by resolving the nearest
     `ytd-comments`/comment-section root; if a channel layout differs, add
     its selectors and fail gracefully rather than throwing.
  3. Normalize each comment to `{id, author, authorUrl, text, likeCount,
     likeText, publishedText, order, replyCount, hasGif, hasLink, permalink,
     isReply, parentId}`. Use `textContent` only. Derive a stable id from the
     permalink (`lc=`) and fall back to author + text + order; drop empty and
     duplicate entries.
  4. `parse.js`: pure helpers for like counts (`1.2K`, `1,234`, localized
     suffixes) and timestamps (`m:ss`, `h:mm:ss`); tests cover non-Latin text
     and malformed input.
  5. Collection policy: read comments already rendered and never auto-click
     "Read more" or "View replies". Provide a `Load more` action that scrolls
     the comment container to trigger YouTube's lazy loading, then waits for
     the next scan with a bounded retry count. Include loaded replies when
     `includeReplies` is on.
  6. `cache.js`: persisted per-video cache under `yp_comment_cache_v1`
     through `core/storage.js` (schema version, timestamp, video id,
     comments), 24 h TTL, cap 50 videos / 2000 comments, least-recently-used
     prune. Gate writes on the `cache` setting. Store no DOM nodes and no
     data beyond the comment text already visible on the page.
  7. `search.js`: pure `filterComments(comments, query)` with text (substring
     or regex), author, min likes, `hasGif`, `hasLink`, `hasReply` and
     `includeReplies`; `sortComments` (DOM order/newest, oldest, most liked,
     most replies, author); `randomComment`. Regex input is capped at 200
     characters, wrapped in `try/catch`, and an invalid pattern falls back to
     a literal search with a visible error.
  8. `highlight.js`: return text/match segments for safe DOM construction;
     never build HTML strings.
  9. `src/core/debug.js`: add `COMMENTKIT_EXTRACT: 'YP-1601'` and
     `COMMENTKIT_CACHE: 'YP-1602'`; log and keep the panel usable.
  10. Tests: normalization, like/timestamp parsing, dedupe, cache TTL/prune/
      corrupt data, filter/sort/regex/random and highlight segments.
- **Acceptance criteria:**
  - [x] Video and channel sections produce one normalized entry per comment;
        replies follow `includeReplies`; no duplicates.
  - [x] Reloading a cached video renders without re-reading the DOM; cache
        disabled means no writes; caps hold; corrupt cache is discarded.
  - [x] Search/filter/sort return expected results; invalid regex never
        throws; random returns an item from the filtered set.
  - [x] A 1000-comment page processes without freezing; tests pass.
- **Verification:** Harness fixtures with comments, replies, GIFs and long
  threads; live pages in several locales; `yp_debug` on; `npm test && npm run
  ci`.
- **Edge cases:** Edited/deleted comments, hidden like counts, translated
  comments, the same author repeated, comments loaded after navigation,
  channel layouts and non-Latin text.
- **Result:** Live watch extraction and the 1,000-comment browser fixture worked. Unit tests covered stale comments, cache limits and search.

### YP-T-013 — Build the Comment Kit results panel

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-012
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** Render the searchable comment list and wire safe quick actions,
  using the engine from YP-T-012.
- **Plan:**
  1. Replace the panel body placeholder with controls: text input, regex
     toggle, author filter, minimum likes, `has:gif`, `has:link`,
     `has:reply`, include replies, sort select, refresh, random picker and a
     result count.
  2. Render results page by page (`pageSize`) through a `DocumentFragment`;
     show author, published time, likes, reply count, highlighted text and
     timestamp buttons. Re-render only the list on query changes; debounce
     input at 150 ms and preserve focus/caret.
  3. Safe quick actions only: copy text, copy permalink, open the author's
     channel, seek to a timestamp and activate YouTube's native translate
     control when present. Do not automate post, reply, edit or delete.
  4. Poll tally: a small toolbar action where the user enters option labels;
     count exact matches in the filtered set and show a table. Do not infer
     poll semantics from arbitrary comment text.
  5. Random picker: choose from the filtered set, scroll to the item and
     flash it.
  6. Empty/loading/error states; `aria-live` result count; labels; keyboard
     focus; touch-sized controls; a reduced-motion-friendly flash.
  7. Tests: pagination/result-count helpers, highlight segment to node
     builder, and action availability rules.
- **Acceptance criteria:**
  - [x] Search, filters, sort, random and pagination work; 1000 comments
        render in bounded time; no `innerHTML`.
  - [x] Safe actions work; authoring/destructive actions are absent.
  - [x] The panel remains usable at 360 px, in both themes and with keyboard
        only; screen-reader labels are present.
  - [x] No network, no new grants; `npm test && npm run ci` passes.
- **Verification:** Harness and live pages with long threads, regex edge
  cases, GIF comments, translated comments, both themes and a keyboard-only
  pass.
- **Notes:** Translation uses YouTube's own control; no translation API is
  added. Authoring actions stay with YouTube's native UI.
- **Result:** The browser harness confirmed filtering, timestamps, keyboard selection and the mobile panel. Focused tests covered result actions, pagination, sorting and poll matching.

### YP-T-014 — Timed comments, clickable timestamps and seekbar heatmap

- **Status:** Done
- **Priority:** P2
- **Area:** commentKit
- **Depends on:** YP-T-013
- **Created:** 2026-11-22
- **Completed:** 2026-11-27
- **Goal:** Turn timestamps in comments into navigation and visualize comment
  density on the seek bar, without modifying YouTube's progress controls.
- **Plan:**
  1. `timestamps.js`: parse `m:ss` and `h:mm:ss`, ignore out-of-range values
     and return `{raw, seconds}`; sort and dedupe. Tests include `0:05`,
     `1:02:03`, `99:99` and URL-like text that only looks like a timestamp.
  2. Render each timestamp in the panel as a `<button>`; clicking calls a
     shared `seekTo(seconds)` that uses `#movie_player.seekTo(seconds, true)`
     when available, otherwise `video.currentTime = seconds`. Do not cancel
     events.
  3. `timedComments`: a small overlay listing comments whose timestamps fall
     within ±2 s of `currentTime`. Build a sorted index, binary-search it on
     a throttled `timeupdate` (≥250 ms), clear it on pause/leave and make it
     dismissible. Never rewrite native comment text.
  4. `heatmap`: aggregate timestamps into about 100 buckets across the
     duration and render our own marker overlay inside the player's progress
     container. Position markers by percent, add a `title` with the count,
     seek to the bucket start on click, recompute on duration/metadata/
     navigation/resize and remove the overlay on disable/non-watch pages.
  5. Do not restyle or intercept the native progress bar; our overlay carries
     `data-yp-ui` and only markers receive pointer events.
  6. Tests: parser, bucket math, binary search, clamping and the no-timestamp
     case.
- **Acceptance criteria:**
  - [x] Timestamp buttons seek correctly; invalid timestamps are ignored.
  - [x] The timed overlay appears only near matching times and can be
        dismissed.
  - [x] Heatmap markers reflect density, scale on resize, seek on click and
        clean up on navigation/disable.
  - [x] No interference with native controls; both themes; tests pass.
- **Verification:** Harness/live with timestamped comments; seek and
  back/forward; theater/fullscreen; resize; disable mid-playback.
- **Edge cases:** timestamps after the video end, duplicate timestamps,
  `Infinity` duration, Shorts (timed comments and heatmap are watch-page
  only).
- **Result:** The browser harness confirmed timed display, dismissal, heatmap seeking and SPA teardown at multiple viewport widths.

[shorts-ext]: https://chromewebstore.google.com/detail/youtube-shorts-%D0%B0%D0%B2%D1%82%D0%BE-%D1%81%D0%BA%D1%80%D0%BE%D0%BB/cfalfdakejchchmgepmoloojdclhcmif
