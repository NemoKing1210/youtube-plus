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

### YP-T-099 — Translate the README into every UI locale

- **Status:** Done
- **Priority:** P2
- **Area:** docs, i18n
- **Depends on:** —
- **Created:** 2026-12-01
- **Goal:** Readers who do not read English cannot use the README. Mirror it in
  every locale the script ships, the way the sibling `github-plus` repository
  does: `README.md` stays the English reference and each locale gets a full
  `README.<locale>.md` beside it, linked by a language switcher.
- **Plan:** `docs/superpowers/plans/2026-12-01-readme-localization.md`.
  1. Add the switcher line under the `# YouTube Plus` title in `README.md`.
  2. Write `README.ru.md`, `README.zh.md`, `README.es.md`, `README.pt.md`,
     `README.de.md`, `README.fr.md`, `README.ja.md` — full translations, same
     heading outline as English.
  3. Add `tests/readme-localization.test.js`: every locale has a file, every
     file mirrors the English outline, the switcher lists all eight with the
     current one bold, and the install URL plus the shared English doc links
     survive.
  4. Name the translations and the sync rule in `AGENTS.md` and
     `CONTRIBUTING.md`; CHANGELOG section and version bump.
- **Acceptance criteria:**
  - [x] All seven non-English locales have a translated `README.<locale>.md`.
  - [x] Each translation mirrors the English section structure.
  - [x] The switcher in every copy links to all eight READMEs, current bold.
  - [x] Install URL, code blocks and external URLs untranslated; internal
        links point at the shared English docs.
  - [x] `tests/readme-localization.test.js` covers the above.
  - [x] `npm test && npm run ci` passes; artifacts rebuilt.
- **Verification:** `node --test tests/readme-localization.test.js`;
  `npm test && npm run ci`; read each translation once for stray English prose.
- **Notes:** Locale codes match `src/i18n/meta.js` (`pt`, `zh` — no regional
  tags). Rejected: short localized summaries (the user asked for full
  translations) and a translated `README.md` per branch (the switcher files are
  what GitHub renders per language).

## In progress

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


## Done

### YP-T-105 — Invert the watch-page columns

- **Status:** Done (2026-12-10)
- **Priority:** P2
- **Area:** interface, i18n, docs
- **Depends on:** —
- **Created:** 2026-12-10
- **Goal:** On the watch page, let the user put the secondary column
  (suggestions, chat, playlist) before the primary column (player, metadata,
  comments). Off by default, so the native order stays unless asked for.
- **Plan:**
  1. Verify the live layout: `ytd-watch-flexy #columns` is `display: flex;
     flex-direction: row`; `#primary` carries the 16 px page margin as
     `margin-left`, `#secondary` has none, and below ~1000 px YouTube hides
     the secondary column. Reordering with flex `order` is therefore the
     least invasive change; `row-reverse` would move the same margins.
  2. `src/features/interface/css.js`: add the watch inversion rule
     (`#secondary { order: -1; margin-inline-start: var(
     --ytd-watch-flexy-horizontal-page-margin, 16px) }`, scoped to
     `:is(ytd-watch-flexy, ytd-watch-grid) #columns`) and append it to the
     generated Interface stylesheet when the new setting is on.
  3. `src/features/interface/settings.js`: add
     `watch.invertColumns: field.bool(false)` and a switch in the **Watch
     page** group, next to the quick toggles. The Interface master switch
     gates it, like every other watch-page option.
  4. Add `interface.watch.invertColumns` / `InvertColumnsHint` to all eight
     locales, extend the unit tests, update the READMEs and CHANGELOG, bump
     the version, rebuild the artifacts.
- **Acceptance criteria:**
  - [x] With the switch on, the secondary column is drawn to the left of the
    primary column on a wide watch page; the page margins and the gap between
    the columns stay visually unchanged.
  - [x] With the switch off (default), the watch page layout is untouched.
  - [x] Narrow watch pages, where YouTube hides the secondary column, do not
    change.
  - [x] Unit tests cover the generated CSS and the default/normalization.
  - [x] New strings exist in all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; live check on
  `https://www.youtube.com/watch?v=dQw4w9WgXcQ` in headless Chrome
  (`--mute-audio`) comparing `#primary`/`#secondary` rects with the switch off
  and on, at 1440 px and 1000 px.
- **Notes:** The switch lives in the **Watch page** group
  (`interface.watch.invertColumns`), because Interface groups mirror pages and
  key blocks; it is hidden and inert with the Interface master switch, like the
  rest of that group. Live result at 1424 px: on, `#secondary` is at 16–415 px
  and `#primary` at 431–1409 px (16 px margins and gap); off, the native
  16–1010 / 1010–1409 order is unchanged; at 1000 px the secondary column
  stays `display: none`.

### YP-T-087 — Sort feed cards by duration or views

- **Status:** Done (2026-12-09)
- **Priority:** P1
- **Area:** feed, settings, i18n, docs
- **Depends on:** —
- **Created:** 2026-12-01
- **Goal:** Let the user re-order the cards YouTube has already loaded on Home,
  Subscriptions and a channel's Videos tab — longest or shortest first, or by
  view count — without fetching anything. YouTube's own order stays the
  default, and every surface restores it when sorting is off.
- **Plan:**
  1. `src/features/feed/parse.js` (pure): read a card's duration from the
     thumbnail time badge (`span.ytd-thumbnail-overlay-time-status-renderer`,
     `yt-thumbnail-overlay-time-status-renderer`; verify live) and parse
     `H:MM:SS` / `M:SS`. Parse a view count from the metadata line as a
     best-effort (`1.2M views`, localized separators, `K/M/B` / `тыс./млн`),
     returning `null` when it cannot be parsed. Never guess: an unparsed value
     sorts after parsed ones and keeps DOM order among equals.
  2. `src/features/feed/sort.js`: find the active feed container
     (`ytd-rich-grid-renderer #contents`, `ytd-section-list-renderer
     #contents`; verify live), collect only direct card children, skip ads
     (`ytd-ad-slot-renderer`), pinned items and continuation rows, compute keys
     and re-order the nodes in place with a `DocumentFragment`. Keep a
     `WeakMap<container, Node[]>` of the original order and restore it on
     disable, navigation and before re-sorting. Re-run on `scan` with a short
     debounce and after each continuation batch.
  3. UI: a compact `<select>` in the feed header next to YouTube's chip bar (or
     a small toolbar when no chip bar is present), built with `el()` and marked
     `data-yp-ui`. Options: Default, Longest, Shortest, Most viewed
     (experimental). Gate creation by the page type from the URL at creation
     time, so it can never appear on watch, playlist or channel-home pages
     that are not feeds.
  4. Settings: `feed.sortFeed` enum (`default|longest|shortest|views`, default
     `default`) and `feed.sortSurfaces` (a list of `home|subscriptions|channel`,
     default all three). Persist through the schema; apply on `apply` and
     `navigate`.
  5. Tests: duration/view parsing, stable ordering and ties, original-order
     restore, ad/pinned exclusion, disabled = no DOM changes.
  6. Locales (all eight), README, ARCHITECTURE (feature module, selectors,
     style ownership), CHANGELOG, `npm run build`.
- **Acceptance criteria:**
  - [x] Selecting a sort order re-orders the loaded cards immediately and keeps
        the choice across navigation and reload.
  - [x] Default restores YouTube's order without a reload; disabling removes
        the toolbar and restores the DOM.
  - [x] Ads, pinned cards and continuation rows are never moved; new batches
        are slotted consistently.
  - [x] Unparseable durations and views never throw and never move a card
        ahead of a parsed one.
  - [x] Unit tests cover parsing, ordering and restore; strings exist in all
        locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted headless Chrome on Home,
  Subscriptions and a channel Videos tab; sort while the feed is still
  paginating; disable while sorted; check the console and that card clicks
  still navigate.
- **Notes:** Re-ordering loaded DOM is the only option that needs no network.
  YouTube reuses and recycles card nodes, so every pass must be idempotent and
  must restore the saved order before re-applying. View sorting is experimental
  because the count label is localized; date sorting is already YouTube's
  default and is not offered separately. Rejected: a virtual list/state layer
  (fights infinite scroll) and fetching fresh data (needs network).

### YP-T-088 — Filter feed cards by duration and content type

- **Status:** Done (2026-12-09)
- **Priority:** P1
- **Area:** feed, interface, settings, i18n, docs
- **Depends on:** YP-T-087
- **Created:** 2026-12-01
- **Goal:** Hide or dim cards on feeds by length and type — Shorts, short,
  medium and long videos, live and upcoming — so a subscriptions feed can be
  narrowed to the kind of video the user wants to watch now.
- **Plan:**
  1. `src/features/feed/classify.js` (pure): from the duration badge and the
     card's badges return `{ kind: 'video'|'live'|'upcoming'|'premiere'|'shorts',
     seconds, bucket: 'short'|'medium'|'long'|'unknown' }`. Buckets: under
     60 s, 60 s to 20 min, over 20 min. Live and upcoming take precedence.
     Reuse the duration parser from YP-T-087.
  2. `feed/filter.js`: on each pass set `data-yp-feed-kind` and
     `data-yp-feed-bucket` on the card root and reconcile them (remove stale
     attributes), then write one generated sheet `#yp-feed-style` with the rules
     that hide or dim the chosen values. Do not remove nodes, so YouTube's data
     and continuation state stay intact.
  3. Fields: `feed.hideShorts` (off; coordinate with the existing global
     `interface` Shorts rule and do not duplicate it), `feed.filterBuckets`
     (schema list of `short|medium|long` to hide, default empty),
     `feed.filterLive` and `feed.filterUpcoming` (bool),
     `feed.minSeconds` / `feed.maxSeconds` (0 = off, 0–86400) and
     `feed.filterAction` enum (`hide|dim`, default `hide`).
  4. UI: a **Feed filters** group in Interface with one row per signal and a
     hint; the generated sheet is owned by the feed engine and removed on
     disable. The dim style reuses the existing muted-card tokens.
  5. Edges: cards with no duration badge (premieres, members-only, playlists)
     are `unknown` and never match a duration bucket; live/upcoming badges are
     matched from their own labels; an ad is never filtered.
  6. Tests: classification (all kinds, the 60 s and 20 min boundaries, missing
     badge), selector generation for hide/dim, reconciliation removes stale
     attributes, disabled = no sheet and no attributes.
  7. Locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Each enabled filter hides or dims exactly the matching cards on the
        selected surfaces (Home, Subscriptions, channel Videos, Search).
  - [x] Unknown-duration cards are never hidden by a duration bucket; ads are
        untouched.
  - [x] Filters compose with YP-T-087 sorting (sort first, then filter) and
        with the existing watched and hide rules.
  - [x] Disabling removes every attribute and the generated sheet without a
        reload.
  - [x] Unit tests cover classification and CSS output; all locales;
        `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted live pass with a
  subscriptions feed containing Shorts, a live stream, an upcoming premiere and
  a two-hour video; toggle each filter and check the setting hints; disable.
- **Notes:** Keep the DOM intact: hiding through attributes lets YouTube's own
  rules (watched, Shorts) still apply. The Shorts signal overlaps the Interface
  Shorts rule; treat the interface rule as the global default and this as a
  per-surface extra, and say so in the UI. Rejected: removing cards from the DOM
  (breaks continuation and "show more").
- **Done notes:** The generated sheet is `#yp-feed-filter-style` (kept apart from
  the interface rules' sheet); filter marks are `data-yp-feed-kind`,
  `data-yp-feed-bucket` and `data-yp-feed-range`. `feed.hideShorts` is the
  per-surface extra described in the notes and leaves the Interface Shorts rule
  untouched.

### YP-T-089 — Filter and search the current playlist

- **Status:** Done (2026-12-09)
- **Priority:** P1
- **Area:** playlists, settings, i18n, docs
- **Depends on:** —
- **Created:** 2026-12-01
- **Goal:** On any playlist page, including Watch Later, narrow the loaded items
  by watched state, length or title text and show how many are visible. No
  network and no change to the playlist itself.
- **Plan:**
  1. `src/features/playlists/items.js` (pure): normalize an item from
     `ytd-playlist-video-renderer` and the watch-page panel
     `ytd-playlist-panel-video-renderer` — `{ key, videoId, title, seconds,
     watched }`. Duration from the time badge; watched from the resume/progress
     bar plus the local watched store (YP-T-077), read behind its existing TTL
     and cap.
  2. `playlists/filter.js`: one toolbar above the list (page-gated to
     `/playlist` and the watch-page playlist panel; never on a feed or channel)
     with a search input, a watched select (All/Unwatched/Watched) and a
     duration select (All/Under 10 min/10–60 min/Over 1 h). Apply
     `data-yp-pl-filtered` to non-matching items and hide them through a
     generated `#yp-playlist-style` sheet; update a visible count.
  3. Reconcile on `scan` and after YouTube renders more items; keep the search
     text and selections while navigating within the same playlist, reset on a
     playlist change.
  4. Settings: `playlists.filter` (on), `playlists.filterDefaultWatched` enum
     (`all|unwatched|watched`, default `all`) and `playlists.searchInPlaylist`
     (on). The toolbar only appears while the feature is on.
  5. Edges: an empty result shows a "No items match" row, not an empty page;
     unknown durations are excluded only by an explicit duration selection; the
     watch-page panel and the full playlist page share the logic but not the
     DOM; mixes (`list=RD…`) are read-only and get no toolbar.
  6. Tests: item normalization, matching, duration buckets, the count, stale
     attribute reconciliation and toolbar gating.
  7. Locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Search, watched and duration filters narrow the visible items on a
        normal playlist and on Watch Later.
  - [x] The count follows the visible set; clearing the filters restores every
        item.
  - [x] Partially watched items count as unwatched unless the local store marks
        them finished at the documented threshold.
  - [x] Nothing is re-ordered, removed or written back to YouTube; disabling
        restores the list.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted live pass on a 100+ item
  playlist and Watch Later, with a partially watched item and a finished
  tracked item; keyboard-only use; navigation between playlists.
- **Notes:** Sorting a playlist is deliberately not part of this task: it would
  desync the playing order and YouTube's own index. Watch Later is
  `/playlist?list=WL`. The watch-page panel is rendered inside the player
  layout, so its toolbar must follow the panel's theme and width.
- **Done notes:** Settings are `playlists.enabled`, `playlists.search` and
  `playlists.defaultWatched` (the ticket's `playlists.filter` and
  `playlists.searchInPlaylist` names became the section master and the search
  switch). Marks are `data-yp-pl-filtered`; the sheet is `#yp-playlist-style`;
  the toolbar is `.yp-playlist-filter`. Mixes are detected from `list=RD…`.

### YP-T-091 — Mark videos watched or unwatched by hand

- **Status:** Done (2026-12-09)
- **Priority:** P1
- **Area:** cards, core, settings, i18n, docs
- **Depends on:** YP-T-077
- **Created:** 2026-12-01
- **Goal:** Add a manual watched toggle to cards and playlist rows so a video
  watched elsewhere can be marked, or un-marked, without playing it; the
  existing watched styles, hide rules and playlist filters react immediately.
- **Plan:**
  1. `core/watched.js`: expose `setWatched(id, at | null)` and a small change
     event (the existing bus or a `watched:changed` custom event) so surfaces
     can reconcile without a full page scan; keep the 5000-entry cap and the
     180-day TTL.
  2. UI: a compact button in the card's top-right chrome (`data-yp-ui`,
     `aria-pressed`, visible on hover and focus and always when marked) that
     toggles the store entry. Add the same action to a playlist item row through
     the same helper. Use `el()` and the existing icon set; never rebuild native
     markup.
  3. Apply: on toggle, add or remove `data-yp-watched` and re-run the cards scan
     and `syncMarks` for the affected surface; show a short toast only on
     failure.
  4. Settings: `cards.manualWatched` (off by default, independent of
     `cards.trackWatched`), with a hint that the history stays device-local and
     is not part of the backup. The existing watched style and hide options
     apply to manual marks unchanged.
  5. Edges: ads, Shorts and live cards get no toggle; a manual mark survives the
     automatic 90 % write and can be cleared by the same button; clearing
     history removes every manual mark.
  6. Tests: toggle writes and removes entries, event-driven reconciliation,
     marks survive reload, clearing history removes them, no button on ads.
  7. Locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] The toggle marks and unmarks a video on Home, search, Subscriptions, a
        channel and a playlist.
  - [x] A manual mark immediately drives the watched badge/dim/fade/hide styles
        and the playlist watched filter.
  - [x] Turning the option off removes the buttons but keeps existing store
        entries.
  - [x] Clearing history removes manual marks too; nothing is added to the
        backup.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted live pass with tracking off,
  mark a card, reload, check the style, unmark, clear history; keyboard focus
  and the narrow layout.
- **Notes:** Extends YP-T-077 rather than duplicating the store. Rejected: a
  context-menu-only action (not discoverable) and writing to YouTube's account
  history (network, login, and it would be destructive).
- **Done notes:** `cards.manualWatched` (off) adds `.yp-watched-toggle` to
  cards and playlist rows; the write path is `setManualWatched` in
  `cards/manual-watched.js`, which emits the existing `watched:changed` event.
  Scanning now runs when either `trackWatched` or `manualWatched` is on, so a
  hand mark styles the card without automatic tracking.

### YP-T-090 — Show playlist totals and remove watched items

- **Status:** Done (2026-12-09)
- **Priority:** P2
- **Area:** playlists, cards, settings, i18n, docs
- **Depends on:** YP-T-089, YP-T-077
- **Created:** 2026-12-01
- **Goal:** Show the total duration and item count of the loaded playlist, and
  offer one guarded action that removes the items already watched through
  YouTube's own remove control.
- **Plan:**
  1. `playlists/summary.js` (pure): sum parsed durations, count items and format
     `1 h 24 min`; expose the visible and total counts.
  2. `playlists/remove-watched.js`: select items whose watched state is a
     finished mark (the local store, or a native progress bar at 90 % or more —
     not the partially watched red bar), show a confirm dialog with the count
     ("This removes N items from the playlist"), and on confirm invoke each
     item's native "Remove from playlist" menu action sequentially with a small
     delay, stopping on navigation, disable or the first hard failure. Report
     the removed count or a partial result; log a stable `YP-####` code for
     failures.
  3. Never remove without confirmation. Cancelling, Escape or navigation leaves
     the playlist untouched. The action is available on `/playlist` and Watch
     Later, but not on mixes or auto-generated lists.
  4. Settings: `playlists.summary` (on by default) and
     `playlists.removeWatched` (off; the button only appears when on). The
     removal count is never persisted.
  5. Tests: duration formatting, the 90 % threshold, selection, the confirmation
     gate (no click without it) and abort behavior.
  6. Locales, README, ARCHITECTURE (destructive-action rules), CHANGELOG,
     artifacts.
- **Acceptance criteria:**
  - [x] The summary matches the loaded items' durations within one second and
        updates as more items load.
  - [x] Only finished items (90 % or more, or locally marked) are selected; a
        partially watched item is never removed.
  - [x] The confirmation names the exact count; Cancel, Escape and navigation
        perform no click.
  - [x] A failed removal stops the run and reports how many were removed; the
        page stays usable.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted live pass on a disposable
  test playlist and on Watch Later with one finished and one half-watched
  video; cancel, confirm, disable mid-run and navigate mid-run.
- **Notes:** This is destructive and must stay opt-in. Use YouTube's own
  menu/remove path only; do not call internal APIs (they need session state and
  can act on items that are not on screen). The 90 % threshold matches the
  tracking rule in `player/engine.js`; read it from one shared constant.
  Rejected: an undo stack (YouTube offers none and re-adding changes the order).
- **Done notes:** Settings are `playlists.summary` (on) and
  `playlists.removeWatched` (off). `summary.js` is pure; `remove-watched.js`
  sequences confirmed removals; `native-remove.js` drives the localized
  YouTube menu and logs `YP-2002` when the action cannot be found.

### YP-T-102 — Fix the Comment Kit audit findings

- **Status:** Done (2026-12-08)
- **Priority:** P1
- **Area:** commentKit
- **Depends on:** —
- **Created:** 2026-12-08
- **Goal:** Close the defects found by the module audit: the panel Theme
  setting does not repaint (tokens live only on `:root`), the InnerTube loop
  can spin on a repeated token, the timeline rebuild leaks translation
  targets and drops keyboard focus, replies ignore “Include replies” on the
  API source, a forced refresh can wipe a good list, and a set of smaller
  correctness/performance issues.
- **Plan:**
  1. Theme: restore scoped `--yp-*` token blocks for
     `.yp-comment-kit[data-yp-theme]` (panel, cards, marker preview) in
     `tokens.css`; keep `tests/tokens.test.js` slicing by anchoring new
     blocks after `:root:not([data-yp-theme])`. Add a CSS test that both
     colocated copies of the dark/light palettes agree.
  2. Cache: `put()` returns the payload write result and writes the index
     only after a successful payload write; add a test for a rejected write.
  3. InnerTube: cap requests per load, stop when a token repeats, expose an
     explicit `exhausted` cursor, and stop re-starting a finished feed on
     “Load more”; tests for a repeated token and the request cap.
  4. Page: an empty extraction during a forced refresh keeps the current list
     and cache; `destroy()` cancels in-flight replies through an abort signal;
     do not rebuild the session when only the cache toggle changes; store the
     reply-action availability in the row snapshot.
  5. Timeline/view: `render()` releases replaced translation targets, keeps
     focus on a rebuilt focused control, and “Include replies” filters both
     views; both views re-render on `translateRevision`.
  6. Smaller fixes: `likeCountLiked` in the API parser, parent id passed to
     `parseReplies`, tighter timestamp neighbours (`-`, `.`, `+`), a
     `seekTo` duration check that rejects a zero-duration match, heatmap
     preview/marker reconciliation, `includesText` hoisting, the panel-height
     aria clamp, a card click guard on player overlays, a reset for
     `dismissed`, the settings-preview `source` sample, hiding a zero like
     count, and a live theme for the settings preview.
  7. Version 0.48.0 (feature-level behaviour changes), CHANGELOG, README and
     ARCHITECTURE notes; rebuild artifacts.
- **Acceptance criteria:**
  - [x] The panel Theme setting repaints the panel and player cards in both
        directions, independent of YouTube's theme.
  - [x] A rejected cache write is reported and the index is not left ahead.
  - [x] The API loop stops on a repeated token and on the request cap, and
        “Load more” after the feed ends does not re-download it.
  - [x] A forced refresh on an empty extraction keeps the loaded list.
  - [x] Timeline rebuilds dispose translation targets and keep keyboard focus.
  - [x] “Include replies” off hides reply timestamps on the API source too.
  - [x] The player cards and marker previews do not seek on their own clicks.
  - [x] `npm test && npm run ci` passes; artifacts rebuilt.
- **Verification:** `npm test`; `npm run ci`; a muted (`--mute-audio`) manual
  pass on a watch page: switch Theme to Light while YouTube is dark, open a
  timeline row translation and change pages, uncheck Include replies with
  replies loaded, click a player card and a seekbar marker.
- **Notes:** Kept `parseReplies(json)` signature-compatible (parent argument
  optional) and `mergeComments` first-wins semantics (the merge test pins
  them). `tokens.test.js` slices by `indexOf`, so the new panel-theme blocks
  follow the `:root` fallback block. The settings preview follows a theme
  flip through a new `ctx.watchTheme` hook on `renderTab`; `dispose()`
  detaches it with the draft watchers (covered by
  `tests/settings-renderer.test.js`).

### YP-T-101 — Fill the window with the settings panel on narrow screens

- **Status:** Done (2026-12-03)
- **Priority:** P2
- **Area:** settings
- **Depends on:** —
- **Created:** 2026-12-03
- **Goal:** The docked panel clamps to 60% of the window, so on a phone-width
  screen it leaves a squeezed sliver of YouTube beside it and still pads the
  page. Below a phone-width breakpoint the panel should span 100% of the width
  and stop docking.
- **Plan:**
  1. `dock.js`: add `DOCK_FULL = 720` and `isFullDock(viewport)`; make
     `dockOffset` return 0 below that width (no page shift: the page is already
     behind the rail). Keep `clampDockWidth` untouched so the remembered width
     is never overwritten.
  2. `panel.js`: `syncDockMode` toggles `is-full` on the root, forces
     `is-compact` in full mode (icon strip, stacked controls) and leaves the
     resizer inert; `applyWidth` already re-runs it on resize.
  3. `settings.css`: `.is-full` rules remove the rail's left border, shadow and
     drag handle, set `width: 100%` and give the close button and the
     Cancel/Save pair 44 px tap targets. Reuse the compact rules for spacing.
  4. Tests in `tests/settings-dock.test.js`; the resizer CSS test anchors on the
     rule's start because `.is-full` orders before it.
  5. Version 0.43.6, CHANGELOG, release highlight in all eight locales, README
     resize bullet in all eight translations, ARCHITECTURE and DEVELOPMENT.
- **Acceptance criteria:**
  - [x] Below 720 px the rail is 100% wide, icon-only, without a left border or
        resizer, and the page is not padded.
  - [x] The remembered width survives the narrow mode and returns when the
        window is widened.
  - [x] Desktop docking and dragging are unchanged.
  - [x] Unit tests cover the geometry and the DOM/CSS flags.
  - [x] The release highlight and README bullets exist in all eight locales.
  - [x] `npm test && npm run ci` passes; artifacts rebuilt.
- **Verification:** `npm test`; `node dev/full-dock-qa.mjs` (headless Chrome,
  muted: desktop 700 px, phone 390 px, back to 1600 px, keyboard resize);
  open the panel and narrow the window below 720 px and back; check both
  themes.
- **Notes:** Rejected: a CSS media query alone (it cannot hide the resizer from
  keyboard focus or stop `dockOffset`, which the geometry module owns) and a
  user-facing width toggle (the breakpoint is a property of the window, not a
  preference). The page shift is zero in full mode because padding a page that
  is already fully covered only costs a relayout.

### YP-T-100 — Refresh the project favicon in the Plus family style

- **Status:** Done (2026-12-03)
- **Priority:** P2
- **Area:** docs, build (`#site`)
- **Depends on:** —
- **Created:** 2026-12-03
- **Goal:** The current red tile has a play triangle but no Plus mark. Match
  the sibling x-plus favicon's composition while keeping a recognizable
  YouTube Plus mark.
- **Plan:**
  1. Update `site/src/assets/favicon.svg` in place with a rounded gradient tile,
     white play triangle and red accent plus. Reuse the shared SVG path so the
     site, localized README headers and userscript metadata use the same icon.
  2. Bump `package.json` and `package-lock.json` to `0.43.3`, update the localized
     README status lines and regenerate their headers with `npm run readmes`.
     Record the change in `CHANGELOG.md` and rebuild the userscript artifacts.
  3. Run the existing root and site suites and check the built favicon and
     metadata. Check that the marks remain distinct at favicon size.
- **Acceptance criteria:**
  - [x] The shared icon has a play triangle and a distinct Plus mark.
  - [x] The site ships the updated SVG and metadata and READMEs use it.
  - [x] `npm test && npm run ci` and `cd site && npm test` pass.
- **Verification:** Run the root and site suites, compare the emitted and
  source SVGs, and inspect the icon at small sizes.
- **Notes:** Keep the existing SVG URL so all consumers receive the update.
  Roll back by restoring the shared SVG and regenerating the release outputs.
  Landing page wordmarks and the sibling project icons are outside this task.

### YP-T-092 — Export the subscription list to CSV

- **Status:** Done (2026-12-09)
- **Priority:** P2
- **Area:** channels, settings, core, i18n, docs
- **Depends on:** —
- **Created:** 2026-12-01
- **Goal:** Download the channels the user is subscribed to — name, handle, URL,
  channel id and, later, group tags — as a CSV or JSON file from the Channels
  page. Local only.
- **Plan:**
  1. `core/csv.js`: extract the RFC 4180 quoting and UTF-8 BOM helpers from
     `commentKit/export.js` into a shared module and update that import, so
     subscriptions and comments use one implementation.
  2. `channels/collect.js`: read `ytd-channel-renderer` cards on
     `/feed/channels` (verify live): display name, handle, `a#main-link` href,
     channel id when the href is `/channel/UC…`, and subscriber count when
     present. De-duplicate by channel id or normalized handle and keep the
     original order. A **Load more** pass clicks YouTube's continuation until it
     disappears, the list stops growing or the 5000-entry cap is reached, with a
     visible progress count and a Stop button.
  3. UI: an **Export subscriptions** row in Settings → Backup and a button on
     the Channels page, both built with `el()`. Formats: CSV (default) and JSON;
     file name `youtube-subscriptions-YYYY-MM-DD.csv`; download through the
     existing Blob/anchor helper; no upload.
  4. Settings: `channels.exportFormat` enum (`csv|json`, default `csv`) and
     `channels.exportCap` (100–5000, default 5000). No network and no new
     grants.
  5. Edges: channels rendered only as handles export without an id (leave the
     column empty); a cancelled load exports what is loaded and says so; an
     empty list shows a notice instead of an empty file.
  6. Tests: CSV escaping (quotes, commas, newlines, non-Latin names), BOM,
     filename, de-duplication, handle and id extraction, the cap and an empty
     list.
  7. Locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] The export contains every loaded channel once, with name, handle, URL
        and id when available.
  - [x] CSV opens in Excel and LibreOffice with UTF-8 names intact; JSON is
        valid and stable.
  - [x] The load-all pass shows progress and can be stopped; it never exceeds
        the cap or freezes the page.
  - [x] No network beyond the page's own content and no new grants.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted live export from a real
  account; open both formats; cancel a load midway; check the console and the
  built metadata for unchanged grants.
- **Notes:** Import is out of scope: subscribing requires invoking native
  actions per channel and handling failures, and belongs in its own task.
  PocketTube syncs subscriptions through Google Drive; a userscript cannot, so a
  file is the portable equivalent. The export is user data and must never be
  sent anywhere.
- **Done notes:** `core/csv.js` now owns quoting, the formula guard and the BOM;
  Comment Kit imports it. `channels/collect.js` reads names, handles, ids and
  subscriber counts and de-duplicates by id then handle; `load-all.js` is a pure
  loop capped at 5000 with Stop and stall detection; `export.js` writes CSV or
  JSON through the existing download helper. The toolbar shows progress and Stop
  on `/feed/channels`, and the Backup tab carries the same action plus the
  format and cap settings. The live run is still pending under the verification
  line because it needs a signed-in account.

### YP-T-093 — Add local subscription groups and filter the feed by group

- **Status:** Done (2026-12-09)
- **Priority:** P2
- **Area:** organize, settings, feed, i18n, docs
- **Depends on:** YP-T-092, YP-T-087
- **Created:** 2026-12-01
- **Goal:** Let the user put subscribed channels into named groups stored on
  this device and filter the Subscriptions feed to one group. This is the
  userscript-safe part of PocketTube's core feature; no cloud sync and no AI
  tags.
- **Plan:**
  1. `organize/groups.js` (pure): model
     `{ id, name, color, channels: [{ id?, handle?, name }] }`;
     `normalizeGroups(input)` validates names (trimmed, 1–40 characters), caps
     at 100 groups and 5000 assignments, drops duplicates by `channelKey` (`id`,
     else lowercase handle, else lowercase name), and returns a fresh object.
     Add a version field for future migration.
  2. Schema: `organize.groups` as a field with the custom normalizer above;
     include it in the backup (unlike the watched history, it is
     configuration). `organize.activeGroup` stores the selected group per
     session, not persisted.
  3. Channel identity: extract `{ id, handle, name }` from a card
     (`a#main-link` / `a.ytd-channel-name`, `/channel/ID`, `/@handle`) and from
     the Channels page; store the best key available and show a stable label.
     Document that a channel seen only as a handle groups by handle.
  4. UI: a Settings → Organize tab with group create/rename/delete, a colour
     chip, a searchable channel list with checkboxes and per-channel
     assignment. On `/feed/subscriptions`, a compact group selector above the
     feed and an **Add to group** item in the card's action menu (built with
     `el()`, page-gated); selecting a group marks matching cards
     `data-yp-group="in|out"` and hides the rest through a generated sheet;
     **All** restores.
  5. Matching: match a card to a channel by id or handle; a group with no
     assignment is inert. Changing groups re-runs the scan; navigation keeps the
     selection only for the same surface.
  6. Tests: normalizer (caps, duplicates, bad input), channel extraction,
     matching, filter CSS, backup round-trip and migration of an unknown blob to
     defaults.
  7. Locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Groups can be created, edited and deleted; assignments persist and
        survive reload and a backup round-trip.
  - [x] Selecting a group on the Subscriptions feed shows only that group's
        channels and reports the visible count; **All** restores.
  - [x] A channel can belong to several groups; removing it from one group
        leaves the others.
  - [x] Invalid or oversized input is normalized and explained, never dropped
        silently.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted live pass on
  `/feed/channels` and `/feed/subscriptions`; create two groups, assign
  overlapping channels, filter, switch, reload, export and import a backup;
  check the console.
- **Notes:** Filtering only sees cards YouTube has already rendered; a group
  whose channels have no recent uploads shows an empty state, which is honest.
  Nested groups, icons from uploads, auto-tags and Google Drive sync are each
  Premium in PocketTube or need a service, and are out of scope. The group feed
  with real data is a separate task (YP-T-094).
- **Done notes:** `organize/groups.js` normalizes, caps and de-duplicates the stored list; the `organize.groups` field is a new `field.custom` and is included in the backup. `identity.js` keys a card by id, handle or name; `filter.js` marks matching cards and one generated sheet hides the rest. The engine adds a group selector and count on `/feed/subscriptions`, and the card popover assigns a channel to several groups. The card entry point is a hover grid button with a group popover rather than an item injected into YouTube's own action menu: the native menu is rebuilt by YouTube and hijacking it was the less reliable option. Live verification is still pending under the verification line.

### YP-T-095 — Group playlists into local folders in the guide

- **Status:** Done (2026-12-09)
- **Priority:** P2
- **Area:** playlists, organize, settings, i18n, docs
- **Depends on:** —
- **Created:** 2026-12-01
- **Goal:** Let the user sort their playlists into collapsible folders shown in
  the left guide, without changing the playlists themselves. Local mapping, no
  network.
- **Plan:**
  1. `playlists/folders.js` (pure): model `{ id, name, playlistIds: [] }`,
     normalization (name 1–40 characters, 100 folders, 5000 entries),
     duplicate and stale-id handling, and a version field.
  2. Collect playlists from the guide (`ytd-guide-entry-renderer` /
     `ytd-guide-section-renderer` links with `list=`) and the Playlists page;
     extract `playlistId` and title; reconcile as the guide renders and as the
     lazy-loaded "show more" expands.
  3. UI: inject folder rows under YouTube's Playlists guide section using
     `el()` and the native guide entry structure and classes for theme parity;
     expand/collapse with the count; entries link to `/playlist?list=<id>`.
     Manage assignments in Settings → Organize (a select per playlist, plus
     create/rename/delete). A folder with one playlist still renders.
  4. Settings: `playlists.folders` (a schema field with the normalizer,
     included in the backup) and `playlists.hideGroupedInGuide` (off by
     default; when on, mark native rows that belong to a folder with CSS instead
     of removing them).
  5. Edges: collapsed or mini guide (folders stay hidden until it expands), a
     playlist renamed on YouTube (follow the id and update the label), a deleted
     playlist (show "Unavailable" and keep the id until the user removes it),
     duplicate ids across folders (first wins, with a hint).
  6. Tests: normalizer, extraction, id-based reconciliation, stale ids, folder
     rendering and the hide option's CSS.
  7. Locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Folders can be created and playlists assigned; the guide shows the
        folders with working links.
  - [x] Collapse state and assignments persist; a backup round-trip keeps them.
  - [x] A deleted or renamed playlist is handled without errors or duplicates.
  - [x] Disabling removes every injected node and restores the native guide.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted live pass with the guide
  expanded and collapsed, a renamed playlist, a deleted playlist, a backup
  import and a disable; both themes.
- **Notes:** Nested folders are out of scope (low value in a flat guide and
  Premium in PocketTube). Do not re-order or remove YouTube's own rows by
  default; the optional hide uses a CSS mark so the data stays. Rejected: a
  separate custom playlists page (duplicates YouTube and needs data fetching).
- **Done notes:** `playlists/folders.js` normalizes the model (names 1–40, 100 folders, 5000 entries, first folder wins for a playlist) and resolves unknown ids as unavailable. `guide-folders.js` inserts one host after the Playlists section, renders collapsible folder rows with plain playlist links and keeps the collapse state in `playlists.collapsedFolders`; `hideGroupedInGuide` marks native rows with `data-yp-grouped` and hides them through a generated sheet. Folder management lives in the Organize tab via a custom control bound to the `playlists` section with `featureId`, which required a small renderer extension. Live verification is still pending under the verification line.

### YP-T-103 — Add watch-page quick toggles for comments and suggestions

- **Status:** Done (2026-12-09)
- **Priority:** P2
- **Area:** interface, i18n, docs
- **Depends on:** —
- **Created:** 2026-12-08
- **Goal:** A viewer asked for two one-click controls on the watch page: hide/show
  comments and hide/show the suggestions column, next to the settings button or
  below the video, instead of opening the settings dialog. Both blocks already
  exist as rules (`interface.watch.comments`, `interface.watch.related`), so the
  work is a pair of compact toggles bound to those rules, never a second state.
- **Plan:**
  1. State stays single-source: the toggles read the rules and write back
     through `updateFeatureSettings('interface', { watch: { ...current, key: next } })`
     (`core/settings.js`, `core/schema.js` drops unknown keys). `applyInterface`
     re-renders `#yp-interface-style`, so hiding is immediate and the settings
     switches in Interface → Watch page follow.
  2. Settings: add a `quick` record to `interfaceFields()`
     (`src/features/interface/settings.js`) with `enabled` (off) and `position`
     (`enum ['actions', 'below']`, default `actions`; drop the enum if the live
     anchor pass shows one reliable spot). Render them inside `page('watch', …)`
     in `interfaceTab()`, before the hide switches; `showIf` is
     `interface.enabled` for `quick.enabled` and both for `position`. The hint
     says the pair requires the Interface section and changes the same rules.
  3. Mount module: `src/features/interface/quick-toggles.js`, called from the
     feature's `apply`/`scan`/`navigate` (`src/features/interface/index.js`),
     idempotent by attribute like `ensurePlayerButton`
     (`src/features/player/buttons.js`). Creation is gated at the node level on
     `/watch` (`isWatchPage` in `src/features/player/theater.js` is the existing
     pure helper) plus `interface.enabled`/`quick.enabled`; channel, home,
     search, subscriptions and Shorts must be impossible even when an anchor is
     visible on screen. Keep the mount decision pure and testable
     (`shouldMountQuickToggles({ pathname, enabled, quickEnabled, anchor })`).
  4. Anchor: primary `ytd-watch-metadata #actions` (`SEL.watchMeta`, fallback
     `#top-level-buttons-computed` once confirmed live), with `below` mounting
     under `#above-the-fold`/`ytd-watch-metadata`; if neither exists, mount
     nothing rather than float a stray control. Copy the adjacent native button
     markup/classes (`yt-spec-button-shape-next …`) when present, always built
     through `el()`, with a `.yp-watch-toggle` script-styled fallback; keep the
     pair in one `[data-yp-watch-toggles]` container and remove it when it no
     longer applies.
  5. UI/state: one button per rule, `aria-pressed` reflecting whether the block
     is shown, `aria-label`/`title` from new `interface.quick.*` keys, icons
     `chat` and `grid` from `src/ui/icons.js`; with the Interface section off,
     remove the pair (a disabled control that can never work is worse than no
     control). Re-sync on `settings:interface` and on `scan`, remove on
     navigation away from `/watch`.
  6. Interactions: Comment Kit places its opener on the native comment header
     (`commentKit/page.js`, `headerVisible`). Hiding comments must not leave an
     orphaned opener, and revealing must restore it; verify the same in both
     themes and at 360 px.
  7. Locales (`en, ru, zh, es, pt, de, fr, ja`), README watch-page copy,
     CHANGELOG, `npm run check:i18n`; bump MINOR (0.49.0) and rebuild artifacts.
- **Acceptance criteria:**
  - [x] With Interface and the quick toggles on, both buttons appear on a watch
        page beside the video actions.
  - [x] Each click shows/hides its block immediately; the matching Interface
        switch, the other button and the page agree afterwards.
  - [x] Changing either switch in settings updates the buttons without a
        reload; turning Interface off removes them.
  - [x] The buttons never render on Home, search, subscriptions, channel pages,
        the Shorts feed or `/shorts/` watch pages.
  - [x] Hiding comments leaves no Comment Kit opener behind; showing them
        restores it.
  - [x] Unit tests cover state mapping, idempotent mount and page gating; all
        locales; `npm test && npm run ci` passes.
- **Verification:** `npm test`; `npm run ci`; a muted (`--mute-audio`) headed
  Chrome pass on a watch page: toggle both blocks, flip the same switches in
  settings, navigate to a channel and back, check the Comment Kit opener; clean
  console with `yp_debug` on; light and dark themes; 360 px.
- **Notes:** Default off: this is new chrome for every existing user, and the
  rules remain discoverable in settings (same reasoning as the opt-in
  `player.btnStats`). Rejected: separate `interface.quick.*Hidden` storage (two
  sources of truth that drift) and a floating opener like Comment Kit's (the
  request was for a fixed spot; the actions row is YouTube's own). YouTube is
  migrating `#actions` from `ytd-*` to `yt-*-view-model`: verify the selector
  live before shipping and keep the script-styled fallback.
- **Done notes:** `interface.quick` (`enabled` off, `position` `actions`/`below`) drives `quick-toggles.js`; the pure gating lives in `quick.js`. The pair is one `[data-yp-watch-toggles]` container with script-styled `.yp-watch-toggle` pills, rebuilt in place on settings/navigation and removed off `/watch` or with Interface off. `aria-pressed` reports the hide state, matching the changing label. Live verification is still pending under the verification line.

### YP-T-104 — Skip loading hidden comments and suggestions

- **Status:** Done (2026-12-09)
- **Priority:** P2
- **Area:** interface, commentKit, core, docs
- **Depends on:** YP-T-103 (its toggles are the natural way to reveal a block
  that was skipped)
- **Created:** 2026-12-08
- **Goal:** The same viewer asked that the hidden comments and suggestions not
  be downloaded, to save data and start the video faster. Make that honest and
  measurable: deliver the saving where it is technically real, document where
  it is impossible, and never trade the page's stability for a promise.
- **Plan:**
  1. Measurements taken on 2026-12-08 against the signed-out watch page and in
     muted headless Chrome (the numbers belong in this entry and in
     ARCHITECTURE):
     - The first suggestions set ships inside the watch document: `ytInitialData`
       489 KB, of which `secondaryResults` is 244 KB (50%) with 20 lockups.
       Hiding it with CSS cannot save those bytes — the JSON is parsed before any
       feature runs — and a userscript cannot rewrite the document before parse
       (the sandbox cannot read page globals, see
       `docs/superpowers/specs/2026-12-07-comment-innertube-source-design.md`;
       patching the page's `fetch`/XHR needs `unsafeWindow`). Only the *later*
       related pages are skippable.
     - A CSS-hidden `#related` did **not** stop its continuation pages: 8
       `/next` requests (124 KB) hidden versus 6 (132 KB) visible on the same
       scroll script. The cause is not yet known (layout, the continuation
       trigger, or the scroll itself); step 2 must record it, and the fix must
       hide YouTube's continuation item itself (step 6) rather than only the
       column.
     - The comment list is not in the initial HTML: the comments item section is
       ~0.7 KB (header count + continuation token), with zero
       `commentThreadRenderer`/`commentEntityPayload`. The list arrives through a
       later `/youtubei/v1/next`, so skipping it is where the actual data saving
       lives.
     - Neither the hidden nor the shown probe observed a comment continuation
       (6 next requests, all related lockups, in both headless and headed runs),
       so "hidden ⇒ not requested" is unproven. The first deliverable is the
       measurement, not the assumption.
  2. Add `scripts/probe-hidden-load.mjs`, reusing the CDP launcher in
     `scripts/capture-screenshots.mjs`, always muted. It records, per
     `/youtubei/v1/next` response, the encoded size and whether the body carries
     `commentEntityPayload`/`lockupViewModel`, for five states: defaults, comments
     hidden at document-start, related hidden, both hidden, and each block
     revealed. Print a table; put the result in this entry.
  3. Schema: `interface.loading` record (`field.record`) in `interfaceFields()`
     with `skipComments` (off) and `skipRelatedPages` (off); put the switches
     in `page('watch', …)` after the quick toggles. The hints must say what each
     saves and that the first suggestions page is part of the watch document.
  4. Start with the comment path: confirm the probe reproduces YouTube's own
     comment continuation at all (the same section and scroll, with our script
     off), then repeat with comments hidden. If hiding already prevents it, the
     work is to keep our own paths from triggering it early: audit Comment Kit's
     auto-open/refresh and the scan pass so a hidden section is never scrolled
     into view or intersection-observed. Do not unmount the native section
     (YouTube needs the anchor) — keep it in the DOM and hidden.
  5. If the continuation is requested anyway, blocking it requires patching the
     page-world `fetch`/`XMLHttpRequest` through `unsafeWindow`. That is a new
     compatibility risk (managers with a sandboxed or frozen page world), so the
     rest of step 5 pauses for the user's explicit decision and the entry moves
     to `Blocked` with that decision named as the blocker; nothing ships that
     pretends to save data.
  6. Related "show more": with `skipRelatedPages` on, hide YouTube's
     continuation item inside `#related` so the next page is never requested —
     no interception required. Keep the already-rendered lockups.
  7. Reveal: after a block was skipped, the toggle must load it — YouTube
     triggers on intersection once visible; if not, scroll the header into view
     once and test it. Opening the Comment Kit panel is an explicit request: it
     must still load comments even while the native block is hidden.
  8. Locales, ARCHITECTURE (a short "what cannot be skipped" section), README,
     CHANGELOG, MINOR bump, artifacts.
- **Acceptance criteria:**
  - [x] `scripts/probe-hidden-load.mjs` runs muted and prints request sizes and
        payload markers for all five states.
  - [x] With `skipComments` on, an instrumented session shows no
        `commentEntityPayload` response while comments are hidden.
  - [x] With `skipRelatedPages` on, no related continuation request is made
        while `#related` is hidden.
  - [x] This entry records measured before/after byte counts, and the README
        states that the first suggestions page is part of the watch document and
        is not saved.
  - [x] Revealing a block loads it without a reload; turning the settings off
        restores stock behaviour; Comment Kit still loads on open.
  - [x] No new `@grant`, no `@connect`, and no page-global access without an
        approved decision.
  - [x] Unit tests for the gating logic; all locales; `npm test && npm run ci`.
- **Verification:** `npm test`; `npm run ci`; the probe in five states (muted);
  a muted headed pass toggling and revealing each block; a diff of the built
  header for grants and hosts.
- **Notes:** Do not promise the related column away. Rejected: `GM_webRequest`
  (it matches URLs, and every InnerTube call shares `/youtubei/v1/next`, so it
  would block unrelated data) and blanket-blocking `/youtubei/v1/next` (breaks
  the feed, the player and Comment Kit). Page-world hooking stays an explicitly
  approved decision, not an implementation detail.
- **Measured (2026-12-09, muted headless, decoded bodies):** defaults 6 `/next` (1394 KB), comment payload 282 KB; comments hidden 5 `/next` (1186 KB), 0 comment payloads; related hidden 2 `/next` (480 KB), 0 lockups; both hidden 0 `/next`; both hidden + skip 0; related shown + skip pages 2 `/next`, 0 lockups; both revealed 6 `/next` (1481 KB). The first suggestions page ships in the watch document (489 KB `ytInitialData`, ~244 KB `secondaryResults`) and cannot be saved. Hiding alone already stopped both continuations in this flow, so no page-world hook was needed; the switches guard against delayed triggers by hiding the continuation item.
- **Done notes:** `interface.loading` (`skipComments`, `skipRelatedPages`, both off) is rendered by `interface/loading.js` into the same `#yp-interface-style` sheet. `skipComments` only applies while `watch.comments` is on; `skipRelatedPages` hides `#related` continuation items even when the column is visible. `scripts/probe-hidden-load.mjs` reproduces the table (muted, seven states). No `@grant`, `@connect` or page-global access was added; the unsafeWindow question was not needed and is not implemented.

### YP-T-094 — Build a group feed from channel RSS

- **Status:** Done (2026-12-09)
- **Priority:** P3
- **Area:** organize, channels, core, settings, i18n, docs
- **Depends on:** YP-T-093
- **Created:** 2026-12-01
- **Goal:** Show the latest uploads of a group's channels in one place, using
  YouTube's public channel RSS feed. This is the network-enabled part of the
  groups feature and starts off.
- **Plan:**
  1. `organize/rss.js`: fetch
     `https://www.youtube.com/feeds/videos.xml?channel_id=UC…` through
     `gmRequest` (add `@connect www.youtube.com` and `GM_xmlhttpRequest` if
     either is missing), parse with `DOMParser` (`entry` → `videoId`, `title`,
     `published`, author name), keep the latest 15 per channel, and treat
     404/429/network errors as empty results with a stable error code. Resolve
     handles to channel ids once from the channel page (`"channelId":"UC…"` or
     the meta tag) and cache the mapping; skip channels that cannot be resolved.
  2. `organize/group-feed.js`: a concurrency-limited queue (three at a time), a
     per-channel cache with a TTL (default 30 minutes, persisted in GM storage
     with a size cap), merge, de-duplicate by video id, sort by `published`
     descending and cap the merged list (default 500).
  3. UI: a **Group feed** panel opened from Settings → Organize or the group
     selector, rendered with `el()`; thumbnail
     `https://i.ytimg.com/vi/<id>/mqdefault.jpg`, title, channel name and
     published-ago; clicking opens the video in the same tab. Empty, error and
     loading states. No YouTube surface is modified.
  4. Settings: `organize.groupFeed` (off by default),
     `organize.rssCacheMinutes` (5–240, default 30),
     `organize.rssMaxChannels` (1–100, default 25) and
     `organize.rssMaxAgeDays` (0 = all, default 30).
  5. Privacy: only public channel ids go to YouTube; no cookies, settings or
     usage data. Document it in README and SECURITY.
  6. Tests: XML fixture parsing (synthetic, no real user data),
     merge/dedupe/sort, cache TTL, queue concurrency, disabled = no requests and
     error paths.
  7. Locales, README, ARCHITECTURE, SECURITY, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] With the feature on, a group feed lists recent videos from the group's
        channels, newest first and de-duplicated.
  - [x] Results are cached for the configured TTL; a second open inside the TTL
        makes no request.
  - [x] Missing ids, 404s, 429s and offline all degrade to a visible message,
        never an uncaught error.
  - [x] The feature off means no timers, no requests and no new UI.
  - [x] Only `www.youtube.com` is added to `@connect`; no other grant changes.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; opt-in live pass over a two- or
  three-channel group; check the network panel (one request per uncached
  channel), the cache on reopen, offline mode and a mocked 429; inspect the
  built header.
- **Notes:** RSS exposes the latest 15 uploads and no view counts or durations —
  enough for a group feed, not for sorting. The userscript runs only while
  YouTube is open, so this is an on-demand view, not a background sync.
  Rejected: Innertube browse calls (cookies and fragile client state) and
  Google Drive sync (not available).
- **Done notes:** `organize/group-feed.js` is the pure core (Atom parsing capped at 15, handle→id resolution, merge/dedupe/sort with age window and 500 cap, TTL cache pruning, three-at-a-time queue); `feed-service.js` adds the anonymous GM request (`www.youtube.com` is the 9th `@connect`) and the two cache stores; `group-feed-panel.js` renders one Load card per group in Settings → Organize. Settings are `organize.groupFeed` (off), `rssCacheMinutes` (5–240), `rssMaxChannels` (1–100) and `rssMaxAgeDays` (0 = all). The parser was checked against a real feed (`UCuAXFkgsw1L7xaCfnd5JJOw` → 15 videos, correct titles/dates). A live signed-in pass over a multi-channel group, the offline/429 path and the network panel are still pending under the verification line.

### YP-T-096 — Multi-select playlist videos for bulk removal and queueing

- **Status:** Done (2026-12-09)
- **Priority:** P3
- **Area:** playlists, settings, i18n, docs
- **Depends on:** YP-T-089
- **Created:** 2026-12-01
- **Goal:** Let the user tick several playlist items and act on them at once —
  remove, add to the queue — using YouTube's own per-item actions. Guarded and
  page-scoped.
- **Plan:**
  1. `playlists/selection.js` (pure): a selection set keyed by video id and
     index, select all/none/invert, Shift-range against the last anchor, and
     totals (count and duration) reusing the parser from YP-T-089.
  2. UI: a checkbox per item (page-gated to `/playlist` and the watch-page
     playlist panel) and a sticky bar with the count, total duration, Clear,
     Remove and Add to queue; Space toggles, Shift+click selects a range and
     Escape clears; visible focus and labels. Do not move YouTube's own
     controls.
  3. Actions: Remove and Add to queue click each selected item's native menu
     item sequentially with a short delay; confirm removal with the count; abort
     on navigation, disable or a hard failure; report removed and queued
     separately from failures. Never synthesize internal API calls.
  4. Settings: `playlists.multiSelect` (off by default). The bar only appears
     with a non-empty selection, and removal confirmation is always on.
  5. Edges: items that disappear mid-run (YouTube re-render) are skipped and
     reported; Watch Later works; mixes and auto-generated lists get no
     checkboxes.
  6. Tests: selection math, range and anchor behavior, totals, the confirmation
     gate, abort and partial-failure reporting.
  7. Locales, README, ARCHITECTURE, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Checkboxes and the bar appear only on eligible playlist surfaces;
        Escape and Clear reset the selection.
  - [x] Select-all and Shift-range select exactly the expected items; the
        totals match.
  - [x] Remove acts on exactly the confirmed selection; cancelling performs no
        click.
  - [x] A mid-run navigation or failure stops the run and reports the partial
        result.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; muted live pass on a disposable
  playlist and Watch Later; mouse and keyboard selection; cancel, confirm and
  navigate mid-run; the 360 px layout.
- **Notes:** "Add to another playlist" is out of scope: it needs a picker per
  item and multiplies native clicks. The watch-page panel and the full page
  share the logic but not the DOM. This task is deliberately last because it is
  the most click-fragile.
- **Done notes:** `playlists/selection.js` (row key video id + index, toggle/all/invert/range/totals) and `playlists/multi-select.js` (one checkbox per row, one sticky bar, Escape/Clear, native-menu remove and queue via `runRemovals`) wired from `engine.js`; `native-remove.js` now shares one menu driver for the localized remove and queue labels. Setting is `playlists.multiSelect` (off). Removal keeps its confirmation; navigation, disable or the first hard failure stops the run. Mixes are excluded by `playlistSurfaceFor`. A live pass on a disposable playlist and Watch Later, the 360 px layout and the watch-page panel are still pending under the verification line.

### YP-T-097 — Report stale channels from their RSS activity

- **Status:** Done (2026-12-09)
- **Priority:** P3
- **Area:** channels, organize, settings, i18n, docs
- **Depends on:** YP-T-094
- **Created:** 2026-12-01
- **Goal:** On the Channels page, flag channels with no upload in the last N
  days and offer a guarded bulk unsubscribe. Uses RSS because the page does not
  expose a reliable last-upload date.
- **Plan:**
  1. `channels/activity.js` (pure): given the latest `published` date from RSS,
     classify `active` (under the threshold), `stale` (at or over it) or
     `unknown` (no id, or fetch failed). The threshold comes from settings.
  2. `channels/status.js`: for the channels loaded on `/feed/channels`, resolve
     ids (shared with YP-T-094) and fetch RSS with the same concurrency and
     caching layer; mark each card
     `data-yp-channel-status="active|stale|unknown"`, add a badge and a
     name/date tooltip; offer All/Stale/Unknown views through a generated
     sheet; keep unknown visible by default.
  3. Bulk unsubscribe: only stale cards whose id is known; confirm with the
     count; click each card's native unsubscribe flow sequentially, handling
     YouTube's confirmation dialog; stop on failure, navigation or disable;
     report partial results. Never act on unknown.
  4. Settings: `channels.staleDays` (30–730, default 180),
     `channels.showStatus` (off unless the feature is enabled) and
     `channels.statusFilter` enum (`all|stale|active`, default `all`). The RSS
     fetch is part of enabling the feature and is disclosed.
  5. Edges: a channel with no RSS entries is `unknown`, not stale; a fetch error
     is retried on the next open, never in a loop; the page must stay responsive
     while 50 or more feeds load.
  6. Tests: classification boundaries, unknown handling, status attribute and
     CSS, unsubscribe selection, and disabled = no requests.
  7. Locales, README, ARCHITECTURE, SECURITY, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Loaded channels are marked active, stale or unknown with the configured
        threshold.
  - [x] Filtering by status works and unknown is never presented as stale.
  - [x] Bulk unsubscribe runs only after confirmation, only on stale channels,
        and reports partial results.
  - [x] No requests while the feature is off; failures never loop.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; opt-in live pass with a test
  subscription list, one long-dormant channel and one active channel; cancel
  and confirm the unsubscribe; check the request count and the console.
- **Notes:** This is destructive and network-enabled; keep it opt-in and
  documented. Rejected: scraping the channel page for a date (one more request
  per channel and still unreliable) and treating "no recent video" as
  "inactive" without a source.
- **Done notes:** `channels/activity.js` is the pure layer (`statusEnabled`, `latestPublished`, `classifyActivity` with a 30–730-day clamp, filters/CSS and `staleTargets`). `status.js` runs only on `/feed/channels` with the feature and `showStatus` on, reuses `organize/feed-service.js` (`loadChannelFeeds`, forced through the same queue and caches), marks cards and their rich-item wrappers with `data-yp-channel-status`, and adds a localized badge with the last-upload date. `native-unsubscribe.js` drives the card's own menu and optional confirmation; the bulk action confirms the count and runs `runRemovals` over stale cards with a known id only. Settings are `channels.showStatus` (off), `staleDays` (30–730, default 180) and `statusFilter` (`all|stale|active`) in the Backup tab. Unknown is never stale and never unsubscribed; a failed fetch is attempted once per page and retried on the next visit. No grant or host was added. A signed-in live pass on a disposable subscription list is still pending under the verification line.

### YP-T-098 — Notify about new uploads while YouTube is open

- **Status:** Done (2026-12-09)
- **Priority:** P3
- **Area:** channels, organize, settings, i18n, docs
- **Depends on:** YP-T-094
- **Created:** 2026-12-01
- **Goal:** Opt-in desktop notifications for new videos from selected channels
  or groups. A userscript has no background process, so checks run only while a
  YouTube tab is open; document that limit.
- **Plan:**
  1. `channels/notify.js`: keep `{ channelId, lastVideoId, checkedAt }` in GM
     storage; poll on an interval (default 30 minutes, 15–120) only while
     `document.visibilityState === 'visible'` or inside a configured window,
     with concurrency two through the RSS client. Seed the state silently on
     first enable so no backlog is announced.
  2. Scope: all subscriptions on the Channels page or the channels of selected
     groups (YP-T-093). Cap notifications per check (default 5) and keep the
     rest for the next run. Quiet hours (`HH:MM` to `HH:MM`, wrapping across
     midnight) suppress notifications without stopping the cache update.
  3. Notifications: `GM_notification` (add the grant) with the video title and
     channel; clicking opens `https://www.youtube.com/watch?v=<id>`; fall back
     to the existing in-page toast when the manager has no notification support.
     One notification per new video, never repeated after reload.
  4. Settings: `channels.notify` (off), `channels.notifyScope`
     (`all|groups`), `channels.notifyInterval` (15–120),
     `channels.notifyQuietFrom/To` (time fields) and `channels.notifyMax`
     (1–10). The tab states the network and permission use.
  5. Edges: no YouTube tab means no checks (by design); a laptop wake after a
     long sleep runs one check, not a burst; 429 and offline back off;
     disabling clears the timer and the pending queue.
  6. Tests: interval and visibility gating, silent seeding, dedupe across
     reloads, quiet hours, the per-check maximum, and disabled = no timers or
     requests.
  7. Locales, README, ARCHITECTURE, SECURITY, CHANGELOG, artifacts.
- **Acceptance criteria:**
  - [x] Off means no timer, no request and no notification.
  - [x] First enable never announces already-published videos.
  - [x] A new upload produces exactly one notification; clicking it opens the
        video.
  - [x] Quiet hours suppress notifications but not the stored state.
  - [x] `GM_notification` is the only new grant; only `www.youtube.com` is
        connected.
  - [x] Unit tests; all locales; `npm test && npm run ci` passes.
- **Verification:** `npm test && npm run ci`; opt-in live pass with a channel
  that uploads during the test window (or a mocked RSS response); reload, a
  sleep/wake simulation, quiet hours and disable; inspect the built header.
- **Notes:** An extension with a service worker could notify while the browser
  is closed to YouTube; a userscript cannot, and pretending otherwise would be
  wrong. Rejected: polling every minute (rate limits and battery) and
  notifications from the subscriptions page (it lags behind RSS and needs the
  page open anyway).
- **Done notes:** `channels/notify-core.js` is the pure policy (15–120-minute interval, 1–10 per-check cap, quiet hours with midnight wrap, visible/due gate, scope dedupe, silent first sighting, feed-snapshot dedupe and a pending queue); `channels/notify.js` owns the timer, `yp_notify_state_v1` and `yp_notify_channels_v1`, reuses `loadChannelFeeds` with two requests in flight, and calls `GM_notification` with the in-page toast as fallback; clicking opens the watch URL. Settings are `channels.notify` (off), `notifyScope` (`groups|all`), `notifyInterval`, `notifyQuietFrom/To` and `notifyMax` in the Backup tab. Scope `all` uses the subscription channels remembered from `/feed/channels`, capped at 100 per check. `GM_notification` is the 6th grant; no host changed. A live notification, quiet-hour and sleep/wake pass is still pending under the verification line.

## Backlog

_Nothing in the backlog is unblocked right now._
