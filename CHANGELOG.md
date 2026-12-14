# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [0.69.0] - 2026-12-14

### Added

- **Hold to preview a timestamp.** Press and hold a timestamp in a comment (or
  a timecode in the Timeline and Transcript) and the player seeks there and
  plays until you release it, then returns to where playback was. A short click
  still seeks normally. While previewing, the held timecode shows the same
  pulsing dot as the player badge on its right, a softly pulsing accent ring
  and glow mark the player edge next to a badge naming the time, and the
  Timeline and player comment cards stay on the moment the press started from,
  so comments do not open, close or scroll until playback is restored. The
  Timeline still opens the group whose timestamp is being previewed, even when
  it sits ahead of the playhead and its comments would otherwise stay hidden,
  and hides it again on release.

## [0.68.1] - 2026-12-14

### Changed

- **Readable builds.** The committed `youtube-plus.user.js` is no longer
  minified, so Greasy Fork's code review sees readable source. A minified
  `youtube-plus.user.min.js` is built alongside it for smaller installs and
  updates itself from its own raw URL.

## [0.68.0] - 2026-12-10

### Added

- **Watch page column order.** **Settings → Interface → Watch page** can put
  the secondary column (suggestions, chat, playlist) before the player and
  comments. Off by default; narrow pages, where YouTube hides that column, are
  unchanged.

## [0.67.0] - 2026-12-10

### Changed

- **Feed tools are opt-in.** Feed sorting and filters are off on a fresh
  install: enable **Feed tools** in **Settings → Interface → Feed** to use them.
  A choice already saved in the settings is kept.

## [0.66.2] - 2026-12-10

### Fixed

- **Feed sorting flicker.** Choosing any order but YouTube's no longer makes the
  cards blink: the engine applies the planned order in one step instead of
  restoring YouTube's order first, which mutated the grid on every scan and kept
  re-triggering itself.

## [0.66.1] - 2026-12-10

### Fixed

- **Feed sort control spacing.** The order picker above the video grids now has
  a top gap, so it no longer sticks to the heading or chip row above it.

## [0.66.0] - 2026-12-10

### Changed

- **Feed sort control.** The order picker above the Home, Subscriptions and
  channel video grids is now a compact, themed pill with a visible label and a
  chevron, aligned to the grid's right edge, instead of a bare native select.

### Fixed

- **Sorting by duration.** Longest-first and shortest-first read the duration
  badge YouTube renders today (`yt-thumbnail-badge-view-model badge-shape`), so
  both options re-order the cards again, alongside most-viewed.

## [0.65.1] - 2026-12-10

### Changed

- **Updates page.** Settings → Updates now covers every release through 0.65.0:
  feed sorting and filters, playlist filters, multi-select and folders, watched
  marks, subscription groups and export, the RSS group feed and channel
  activity, new-upload notifications, and the reordered settings rail. The
  website's Updates page reads the same list.

### Fixed

- **Website docs build.** The docs section map now knows the Feed, Playlists,
  Playlist folders, Channels, Subscription groups and Logging headings, so the
  site builds again and its documentation and Updates pages match the current
  READMEs.

## [0.65.0] - 2026-12-09

### Changed

- **Settings navigation order.** The rail now puts the everyday tabs first —
  General, Appearance, Interface, Dislikes, Player, Organize, Comment Kit,
  Comment Filter and Translation — followed by Backup and Updates. The
  maintenance tabs, Logging and Cache, and About move to the end.

## [0.64.0] - 2026-12-09

### Added

- **New-upload notifications.** An opt-in periodic check of the selected
  channels' public RSS feeds while a YouTube tab is open and visible, with a
  15–120 minute interval, a per-check cap, quiet hours and a desktop
  notification per new video (an in-page toast when the manager has no
  notification support). Scope is the stored groups or the subscription
  channels remembered from the Channels page. The first check seeds silently,
  the per-channel state survives reloads, extra uploads wait in a pending
  queue, and disabling clears the timer and the queue. Adds the
  `GM_notification` grant; no host changes.

## [0.63.0] - 2026-12-09

### Added

- **Channel activity on the subscriptions page.** An opt-in pass marks every
  loaded channel **active**, **stale** or **unknown** from its public RSS feed, with
  a configurable threshold (30–730 days, default 180), badge, last-upload
  tooltip and All/Stale/Active filter. **Unsubscribe stale** confirms the count
  and then clicks each stale card's own YouTube menu in turn; only channels
  with a known id are touched, unknown is never treated as stale, and a
  failure, navigation or settings change stops the run and reports the partial
  result. Requests are anonymous and reuse the group-feed cache; nothing is
  requested while the pass is off.

## [0.62.0] - 2026-12-09

### Added

- **Multi-select on playlists.** An opt-in switch adds a checkbox to every row
  of a playlist and of the watch-page queue, plus a bar with the selection
  count, total duration, Clear, Invert, Remove and Add to queue. Shift-click
  selects a range, Space toggles a focused checkbox and Escape clears. Both
  actions click each row's own YouTube menu item in turn; removal is confirmed
  with the count, and a navigation, a settings change or a failed row stops the
  run and reports the partial result. Mixes get no checkboxes.

## [0.61.0] - 2026-12-09

### Added

- **Group feed from channel RSS.** Settings → Organize can load the latest
  public uploads of a group's channels from YouTube's RSS feed, one group at a
  time. It is off by default; a click is required, requests are anonymous and
  carry only public channel ids or handles, results are cached for the
  configured TTL, and the age window and channel cap are configurable. RSS
  returns the latest 15 uploads per channel and no view counts. Adds
  `www.youtube.com` to `@connect`; no other host or grant changes.

## [0.60.0] - 2026-12-09

### Added

- **Skip loading hidden comments and suggestions.** While a block is hidden,
  YouTube's continuation marker is hidden too, so scrolling cannot request its
  next page. Measured on the watch page, hiding both blocks removed every
  `/next` request; the first suggestions page ships inside the watch document
  and cannot be saved. Both switches are off by default and never touch the
  page world.

## [0.59.0] - 2026-12-09

### Added

- **Quick toggles on the watch page.** An optional pair of buttons beside the
  like buttons, or under the video title, shows or hides the comments and the
  suggestions column without opening Settings. They are a second view of the
  existing Interface rules, so every click moves the matching switch. Off by
  default; the Interface feature must be enabled.

## [0.58.0] - 2026-12-09

### Added

- **Playlist folders.** The left guide can show local folders that link to the
  playlists assigned to them. Create, rename and delete folders in
  Settings → Organize and pick a folder for each playlist the guide or the
  Playlists page shows; a playlist belongs to one folder. Folders expand and
  collapse, keep their state across reloads and render even with one playlist.
  An optional switch hides the native guide rows that belong to a folder with
  CSS instead of removing them, and a playlist YouTube no longer returns stays
  labelled "Unavailable" until it is removed.

### Changed

- A custom settings control may now set `featureId`, so the Organize tab can
  edit the playlist-folder settings through the same draft as the rest of the
  panel.

## [0.57.0] - 2026-12-09

### Added

- **Subscription groups.** Settings → Groups creates, renames, recolours and
  deletes named groups and assigns channels to them; one channel can belong to
  several. On the subscriptions feed a selector shows only the chosen group's
  cards with an "N of M" count, an honest empty notice, and **All** restores the
  feed. A grid button on each card opens the same groups for assignment without
  leaving the page. Groups are stored on this device, travel in the settings
  backup and are never sent anywhere.
- **Custom settings fields.** The schema accepts a `custom` field with its own
  normalizer and a deep-cloned default, used by the group list.

## [0.56.0] - 2026-12-09

### Added

- **Subscription export.** On `/feed/channels`, a bar above the list exports
  the subscribed channels — name, handle, URL, channel id and subscriber count —
  as a CSV or JSON file. **Export** clicks YouTube's own continuation until the
  list is complete, shows the loaded count and a Stop button, and ends at a cap
  chosen in Settings → Backup (100–5000, default 5000). The same action and the
  format/cap controls live in the Backup tab. The file is written locally;
  nothing is uploaded and no subscription is changed.

### Changed

- CSV quoting, the formula guard and the UTF-8 BOM now live in `core/csv.js`
  and are shared by comment and subscription exports.

## [0.55.0] - 2026-12-09

### Added

- **Playlist totals.** The playlist filter bar can show how many items are
  loaded and their total duration, updating as more items arrive.
- **Remove watched.** An opt-in button removes only finished items (the local
  history or a resume bar at 90 %), always after a confirmation that names the
  exact count, through YouTube's own "Remove from playlist" menu. A failure,
  navigation or disabling stops the run and reports how many were removed.
  Nothing is persisted and no internal API is called.

## [0.54.0] - 2026-12-09

### Added

- **Mark watched by hand.** An opt-in check button on cards and playlist rows
  marks or unmarks a video without playing it. It writes the same device-local
  history as the automatic tracking, so the watched styles, the **Hide watched**
  rules and the playlist filter react immediately. The button stays off ads,
  Shorts and live cards, works with **Remember finished videos** disabled, and
  clearing the history removes manual marks too.

## [0.53.0] - 2026-12-09

### Added

- **Playlist filters.** A bar above any playlist — including Watch Later — and
  above the watch-page queue narrows the loaded items by title, watched state
  and length, shows a live "N of M" count, and reports when nothing matches.
  Partially watched videos count as unwatched; only the 90 % mark or the local
  history counts as finished. Nothing is re-ordered, removed or written back,
  and mixes get no bar.

### Changed

- The Interface tab has a new **Playlists** section with the master switch, the
  search-box switch and the watched filter a playlist opens with.

## [0.52.0] - 2026-12-09

### Added

- **Feed filters.** Shorts, live streams, upcoming streams and premieres, cards
  in a chosen length range (short, medium, long, or an exact seconds window) and
  cards a rule matches can be hidden or dimmed. Filters also run on search
  results, never remove a card from the page, and leave cards without a
  duration badge alone.

### Changed

- The Interface **Feed** section now holds the filters alongside the sort
  order.

## [0.51.0] - 2026-12-09

### Added

- **Feed sorting.** Home, Subscriptions and a channel’s Videos tab can re-order
  the cards YouTube has already loaded — longest, shortest or most viewed
  first — from a compact selector above the grid. Ads, pinned cards and
  continuation rows never move, and YouTube’s own order returns immediately
  when sorting is set back to default.

### Changed

- The Interface tab has a new **Feed** section with the sort order and the
  surfaces it applies to.

## [0.50.0] - 2026-12-09

### Added

- **Feed columns down to one.** Home, Subscriptions and Channel can now be set
  to 1 or 2 fixed columns in addition to 3–8, and an **Auto** page can settle on
  a single column on narrow screens.

### Changed

- **Exact thumbnail width.** **Thumbnail width** for Auto pages now spans
  160–640 px (default 320 px) and fits the cards to that width instead of
  letting them stretch to fill the row.

## [0.49.0] - 2026-12-09

### Added

- **Results per page** in Comments now accepts 0. With 0 the panel shows the
  whole loaded list on one page and hides the pager; Search, Timeline and
  Transcript share the setting.

### Changed

- Comments start without pagination: **Results per page** now defaults to 0
  instead of 50.

## [0.48.0] - 2026-12-08

### Fixed

- **Comments panel theme.** Choosing **Light** or **Dark** in the panel settings
  now repaints the panel, the player cards and the seekbar previews even when
  YouTube uses the other theme; before, only native form controls changed.
- **API comment loading.** A feed that returns the same continuation again, or
  returns a page that adds no comment and no reply thread, now stops instead of
  requesting forever. **Load more** after the feed ended reports the end
  instead of downloading the list from the top again, and the client version
  is no longer cached from its fallback.
- **Timeline rebuilds.** Every rebuild disposes the translation targets of the
  rows it replaces, and keyboard focus stays on the control at the same
  position.
- **Include replies** now also hides reply timestamps on the Timeline when the
  API source owns the list, not only in Search.
- A refresh click that lands while YouTube is rebuilding the comment section
  no longer wipes the loaded list and the cache.
- Opening a reply thread loads its token-less reply count under the API, a
  profile with a liked comment keeps its like count, and a reply whose id has
  no dot keeps the parent that owns its token.
- Timestamps glued into a larger token (`1-0:05`, `+0:05`, `v0:05`) stay plain
  text; a dash or dot between words still separates timestamps.
- Clicking a player card or a seekbar marker no longer toggles playback or
  ignores a failed seek, and closing the cards hides only the set on screen.
- The panel closes with **Escape**, its resize handle reports the clamped
  height, and comments with no likes show no “0” counter.
- The Comments settings preview follows a YouTube theme flip while it is
  open, so **Match YouTube** no longer shows the previous palette until the
  next edit.

### Changed

- The comment cache keeps the ten most recently used videos instead of twenty,
  bounding storage near 10 MB.

## [0.47.0] - 2026-12-07

### Added

- Logging page in Settings: session-only diagnostic log with levels, live
  tail, filters, search, copy, download as text or JSON, and clear.
- Breadcrumbs for boot, navigation, settings changes, feature lifecycle,
  HTTP requests and actions in the script's UI.
- `logDebug` and a structured logger with redaction, dedupe and a safe
  detail snapshot.

## [0.46.0] - 2026-12-07

### Added

- **Comment source setting.** Comment Kit can now read comments from YouTube's
  comment API instead of scrolling the page's own list. The new **Comment
  source** control offers **Automatic** (API first, falling back to the page
  list when the API fails; two failures in a row keep that video on the page
  list), **Page list** (the previous behaviour) and **YouTube API** (always the
  API). Loading is several times faster: the page is not scrolled and no
  hidden comment DOM is built.
- The API path loads replies through the same endpoint, with more reply pages
  when a thread has them. **Load more** continues from the last fetched page
  instead of downloading the list from the start again, and the client version
  is re-read when YouTube rejects it mid-session.
- A fallback keeps the target the panel already promised and finishes it from
  the page list; choosing **YouTube API** explicitly reports a stopped load
  instead of ending silently.

### Changed

- **Page-list loading reacts to new comments instead of waiting for the next
  poll**, so each batch is followed by the next request as soon as YouTube
  renders it.

## [0.45.0] - 2026-12-06

### Added

- **Comment Kit supports image and GIF attachments.** Comments that carry an
  image show a lazy-loaded thumbnail under the text in the panel, in the player
  cards and in the seekbar previews; selecting it opens the full-size image.
  Such comments are kept even without text, count for the **Has a GIF** filter,
  and their link is included in CSV, JSON and TXT downloads.
- **Comments search matches the author name.** The search box looks at the
  comment text and the author nickname, and highlights a match in the name
  too.
- **Timestamps inside comments are highlighted and clickable.** Every time in
  a comment body (and in the player cards) is an inline seek button; URLs and
  out-of-range values stay plain text.

## [0.44.0] - 2026-12-06

### Added

- **Comments per timestamp** limits how many comments sharing a timestamp
  appear in the Timeline, the player cards and the seekbar previews (two by
  default, 0 shows every comment), and **Order within a timestamp** chooses
  their order (most liked first by default).

## [0.43.6] - 2026-12-03

### Changed

- The settings panel fills the window on a phone-width screen (below 720 px)
  instead of docking beside a sliver of page: it spans 100% of the width, the
  tab strip stays icon-only, the width drag handle is hidden and the close,
  Cancel and Save controls get full tap targets. The page is no longer padded
  in that mode, and the remembered width comes back when the window grows.
  Dragging the panel wider on a desktop is unchanged.

## [0.43.5] - 2026-12-03

### Changed

- CI and Pages workflows move to the current major action releases
  (`checkout@v7`, `setup-node@v7`, `upload-artifact@v7`, `configure-pages@v6`,
  `upload-pages-artifact@v5`, `deploy-pages@v5`), which run on Node 24 and
  clear GitHub's Node 20 deprecation warning.

## [0.43.4] - 2026-12-03

### Fixed

- The website builds again in CI: `site/package-lock.json` carried stale
  `fsevents`/`chokidar@3` entries (left over from an earlier install) that made
  `npm ci` fail with `EBADPLATFORM` on Linux, so both the **CI** and
  **Deploy website** workflows failed after 0.43.3. The lock file is
  regenerated clean (`legacy-peer-deps`, no extraneous packages) and
  `site/.npmrc` pins that mode for every install.

## [0.43.3] - 2026-12-03

### Changed

- Refresh the shared website, README and userscript icon in the Plus family
  style, with a white play triangle and a red plus on a dark gradient tile.

## [0.43.2] - 2026-12-03

### Added

- A project website at <https://nemoking1210.github.io/youtube-plus/>: a
  localized landing page, the full documentation generated from the eight
  READMEs, a release highlights page and a language-detecting redirect, in
  eight languages, styled after YouTube itself.
- Every README gains a **More Plus scripts** section linking the sibling
  scripts in the family.

### Changed

- Every README now opens with a generated header — project icon, CI, website,
  install, licence and version badges and the language switcher — kept in sync
  by `npm run readmes`; `npm run check:readmes` fails when it drifts.
- The userscript icon points at the site's own icon, so the manager entry,
  the README and the website share one mark.

## [0.43.1] - 2026-12-01

### Changed

- Every README, English and translated alike, now opens like the sibling
  project's: status badges (CI, install, licence, version) under the language
  switcher, a short **Status** block and an update note, a **Quick install**
  section with dashboard and manual steps and a one-click install button, an
  **Updates** section, and Settings promoted to a top-level section that names
  the `yp_settings_v1` storage key. The licence headings end with the
  no-affiliation note, and `tests/readme-localization.test.js` now also checks
  the badges and the version line in every language.

## [0.43.0] - 2026-12-01

### Added

- The README is translated into every interface language: `README.ru.md`,
  `README.zh.md`, `README.es.md`, `README.pt.md`, `README.de.md`,
  `README.fr.md` and `README.ja.md` mirror the English `README.md` section for
  section. A language switcher under the title of every copy links between all
  eight, and `tests/readme-localization.test.js` fails when a translation is
  missing or its outline, links or switcher drift.

## [0.42.1] - 2026-12-01

### Fixed

- The header search pill now follows the Appearance accent as one piece. Its
  input half kept YouTube's neutral grey edge, so a customised look left a grey
  line and a square notch beside the accent-coloured search button; the whole
  pill now takes the accent edge, and focusing the field turns that edge into
  the accent with a soft ring in its place.

## [0.42.0] - 2026-12-01

### Changed

- Turning Appearance on now repaints YouTube itself with the same theme,
  accent and background — the separate “Apply colours to YouTube” switch is
  gone and the palette always reaches the page. **Use for YouTube too** stays
  in Typography and now appears whenever a font other than the default is
  chosen. Turning the section off still restores YouTube as it was.

## [0.41.1] - 2026-12-01

### Added

- A **Screenshots** section in the README: five captures of the script on live
  YouTube pages in the dark theme — the settings rail, a watch page repainted
  by Appearance in a green theme, the video card grid with watched marks, the
  Comments panel and the dislike estimate. `npm run screenshots` regenerates
  them by injecting the built userscript into real pages through Chrome
  DevTools, so the pictures never drift from the shipped build.

## [0.41.0] - 2026-12-01

### Added

- The Backup tab is now a guided page: a summary of what a download contains
  (sections, options changed from the defaults, size), dated file names,
  drag-and-drop or a file picker, and a live validity check that keeps the
  Apply button disabled until the pasted or dropped JSON parses as a backup.
  Nothing is written until Apply, a chosen file is shown by name, and the page
  warns when the panel holds unsaved changes that a download would not include.
- A guarded "Reset all settings" card restores every default; the button arms
  on the first click and resets on the second.

### Fixed

- While the Shorts replay countdown is up, a click on the Short itself now
  replays it like the countdown button. YouTube covers the paused video with
  its cued-thumbnail overlay and stops the press at the document, so the press
  is caught on the window in the capture phase; the player's control bars keep
  their own clicks, and a Short paused without the countdown keeps the native
  pause.
- The replay countdown draws its ring from empty to full, matching the time
  left, instead of starting full and draining.

## [0.40.0] - 2026-12-01

### Added

- The About tab introduces the script: a hero with the version, author and
  repository links, a tour of the six feature areas with their own icons and
  descriptions, a details card (version, author, licence, the eight interface
  languages and the changelog), a privacy card with its three guarantees, and
  the non-affiliation note. Every string is translated into the eight locales,
  the panel shortcut is shown in the hero, and the layout stacks cleanly in a
  narrow dock.

## [0.39.3] - 2026-12-01

### Changed

- The Updates tab is current again: every feature release through 0.39 is
  listed with its date, including the Comments-panel refinements, translation,
  the watched-video styles, configurable shortcuts, screenshots, picture
  filters, viewing modes, the local watched history, extra player buttons,
  thumbnail chrome, night mode, the channel landing tab and the Cache tab. The
  earlier 0.17–0.20 entries no longer claim to be upcoming, and all new
  highlights are translated into the eight locales.

### Fixed

- The Shorts watch-while navigation rail no longer draws its own background
  when the site skin is on. YouTube fills that rail from an internal custom
  property with a literal colour, which the token overrides never reached, so a
  white strip sat beside the page; the rail is now transparent and the canvas
  shows through.
- The Shorts cinematic ambience layer is hidden while the site skin is on. It
  is a blurred canvas behind the player that ignores the page's tokens and
  reintroduces the video's colours around an otherwise tinted canvas.

## [0.39.2] - 2026-12-01

### Fixed

- Shorts dislike estimates keep the action column's colours. YouTube's overlay
  layout draws white labels over the video in both themes, while the estimate
  fell back to the page theme and could turn dark or invisible; it now reads
  the adjacent action's colours, or the video surface when the actions have not
  rendered yet.

## [0.39.1] - 2026-12-01

### Fixed

- The Cache meter uses dedicated storage colours instead of the accent, so its
  lanes no longer blend into the panel. Translations are violet and the watched
  history is orange; each entity also tints the empty part of its lane, which
  keeps a small fill identifiable. Both palettes are tuned per theme.

## [0.39.0] - 2026-12-01

### Added

- A **Cache** tab that gathers what the script keeps on this device. The
  translation cache and the watched-videos history share one meter — a colour
  and a legend value per entity — and can be configured in place, cleared one
  at a time, or cleared together.

### Changed

- The watched-history row (stored count and clearing) moved from the
  video-card group to the Cache tab. The card group keeps the tracking switch
  and the watched mark styles.

## [0.38.4] - 2026-11-30

### Fixed

- "Fit to window" now shows only the video. YouTube's `#player-container`
  is a stacking context because of its `view-transition-name`, so the
  player's own z-index was scoped inside it and the related list, metadata
  and comments painted over the pinned player; the container is lifted
  above YouTube's page chrome while fill mode is on.

## [0.38.3] - 2026-11-30

### Fixed

- Our player control-bar icons sit dead center in their buttons on every
  layout. YouTube's narrow control-bar CSS overrides the button's
  `display: inline-flex`, which quietly turned flex centering off and pushed
  the glyph to the button's left edge; the icon is now centered absolutely
  and does not depend on the button's computed display.

## [0.38.2] - 2026-11-30

### Fixed

- The icons of the buttons we add to the player control bar — seek, speed,
  copy, transcript, stats, screenshot, picture-in-picture and fill — render
  again. Chromium never paints an inline `<svg>` inside a button that was
  mounted while the player drew its own control bar (the button background
  and sibling buttons paint, the icon does not); the glyph is now drawn as a
  CSS mask on a span, which paints in that exact context.

## [0.38.1] - 2026-11-30

### Fixed

- The **Video cards** master switch now also stops the animated-thumbnail
  swap and the local watched-history write, not just the card styling: a
  disabled feature no longer rewrites thumbnails or records finished videos.
- The **channel landing tab** no longer navigates while the settings panel is
  open. The redirect runs on a direct channel URL and on YouTube navigation
  only, so a live preview draft is never discarded; a saved tab applies to the
  next channel visit.
- **Hide watched** now also covers playlist rows and the new lockup markup,
  which the interface finder had been skipping.

## [0.38.0] - 2026-11-30

### Added

- **Channel landing tab**: **General → Channels** can open a channel link on
  **Videos**, **Shorts**, **Playlists**, **Live**, **Community** or **About**
  instead of YouTube's Home. It works for every channel root — `/@handle`,
  `/channel/ID`, `/c/name`, `/user/name` and the legacy `/featured` — on
  direct URLs and SPA navigation alike, keeps the query and hash, and uses
  `replace` so Back does not bounce through the redirect. Channel tabs, live
  pages, videos, search and percent-encoded roots are left alone, and
  **Default** keeps the current behavior.

## [0.37.0] - 2026-11-30

### Added

- **Night mode**: Appearance gains a **Night** section that dims the whole
  page (0–80 %) and adds a warm **blue-light filter** (0–80 %), applied
  always, **when the page is dark**, or **on a schedule** between two times —
  including a window that runs across midnight. Both are click-through
  overlays rather than a filter on the page root, so the masthead, player and
  settings panel keep their positioning; a scheduled window is re-checked
  every minute and when the tab becomes visible, and turning the switch off
  removes the overlay, the timer and the generated sheet. The settings
  miniature shows the same two layers, and `field.time` adds a native
  `HH:MM` control whose invalid or cleared values fall back to a valid clock.

## [0.36.0] - 2026-11-30

### Added

- **Preview and thumbnail chrome**: the hover preview is now a three-way
  choice — **Allow**, **Play muted** (keeps the moving preview, silences it,
  and never touches the main player) or **Hide** — and a new **Thumbnail
  chrome** group hides the thumbnail's **“…”** button and hover buttons, gives
  thumbnails **square corners**, **blurs** every thumbnail by 0–20 px, and
  replaces **animated thumbnails** with their still image (experimental; it
  also catches the in-place source swap YouTube makes when a preview starts).
  The global thumbnail blur composes with the watched dim and blur instead of
  overriding them. A stored boolean for the old hover-preview switch migrates
  to the matching mode without losing the choice.

## [0.35.0] - 2026-11-30

### Added

- **Extra player buttons**: the control bar can now carry seek −10 s / +10 s,
  speed −0.25× / +0.25×, **copy link at the current time**, **copy video ID**,
  a **transcript** button and **Stats for nerds**, each with its own switch.
  The transcript button copies the text and Shift-clicks download the same TXT
  that Comment Kit exports; it asks YouTube to open the transcript panel when
  it is closed and reports when no transcript exists. **Stats for nerds** is
  experimental and off by default: it opens YouTube's own menu item when the
  player has one and hides the button when it does not. The transcript parser
  and the timestamp/count helpers moved into `core/` so Comment Kit and the
  player share one implementation.

## [0.34.0] - 2026-11-30

### Added

- **Local watched history**: YouTube never marks a video you watched to the
  end, so the watched badge and the **Hide watched** rules used to miss it.
  **Interface → Video card → Remember finished videos** now keeps a list of
  finished videos on this device — written when a video ends or reaches 90% —
  and feeds the same badge, dim, fade, grayscale, blur, collapse and hide
  styles plus the hide rules. **Show when it was watched** puts the stored date
  on the thumbnail, the group shows how many videos are remembered, and
  **Clear history** removes them immediately. Entries expire after 180 days,
  the list is capped at 5000 ids, the scan only runs while the option is on,
  and the history stays on this device: it is not part of a settings backup.

## [0.33.0] - 2026-11-30

### Added

- **Viewing modes**: **Player → Viewing** can open every video in theater
  automatically — once per video, so leaving theater yourself is respected —
  and add **cinema dimming**, which fades the related videos and comments
  around the player and can follow playback. A **fill-window button** in the
  player controls stretches the video over the browser window without browser
  fullscreen; pressing it again, leaving the page or entering fullscreen
  restores the normal layout.

## [0.32.0] - 2026-11-30

### Added

- **Picture filters**: **Player → Picture** can tint the video with the
  **Vivid**, **Cinema**, **Warm** and **Cool** presets, or with **Custom**
  sliders for brightness, contrast, saturation and hue. The values update the
  settings miniature while you drag. Only the playing video is filtered —
  thumbnails, hover previews, captions and the controls keep their colours,
  ads are skipped, and turning the option off removes the stylesheet and
  restores the original picture immediately.

## [0.31.0] - 2026-11-30

### Added

- **Screenshot button**: **Player → Screenshots** adds a camera button to the
  player controls that saves the current frame as a PNG named after the video
  and its position (`youtube-dQw4w9WgXcQ-0105.png`). Choose whether it downloads
  a file or copies the image to the clipboard; when the browser denies the
  clipboard write the file is downloaded instead. The capture is local and
  nothing is uploaded. The button hides during ads, a frame the browser
  refuses to read shows a toast instead of an error, and the action can also
  be bound to a key like any other player shortcut. The PiP and screenshot
  buttons now share one mount helper, so neither can be duplicated by a
  control-bar rebuild.

## [0.30.0] - 2026-11-30

### Added

- **Configurable player shortcuts**: every player action can now be bound to a
  key from **Player → Keyboard shortcuts** — play/pause, seek, speed, volume,
  previous/next video, fullscreen, theater, PiP, loop, captions, like/dislike
  and copying the current link or video ID. `Alt+P` and `[` / `]` keep working
  out of the box and everything else starts unbound, so no native YouTube
  shortcut is shadowed. Bindings persist, survive a settings backup, warn
  about shared chords and can be reset to the shipped defaults.

## [0.29.3] - 2026-11-30

### Fixed

- **Settings tabs no longer freeze before they switch**: building a pane on
  hover also laid it out synchronously, which forced the browser to lay out
  the whole page from inside the pointer event. On a slow machine that
  measured around half a second, and the click that was already on its way
  waited for it. Hover and keyboard focus now only build the pane; its layout
  belongs to the frame that shows it, and the geometry the click needs is read
  before anything is built or unhidden. The exported settings JSON in the
  Backup tab no longer soft-wraps, so that pane lays out only the visible
  lines when it opens.

## [0.29.2] - 2026-11-30

### Changed

- **Settings tabs are built when you point at them, not in the background**:
  the rail no longer renders unopened tabs during idle time. A tab's pane is
  built and laid out once the pointer rests on it (or keyboard focus reaches
  it), so the click that follows only swaps visibility. Idle prefetching was
  removed after measuring it on a live page: a click arriving while a
  background pane render was running waited for that render (up to ~107 ms),
  which made switching feel randomly laggy. Hover has no such failure mode; a
  tab whose render has a side effect (Updates marks releases as seen) is still
  built only by a real visit.

## [0.29.1] - 2026-11-30

### Changed

- **Settings tabs open without a stall**: the rail now renders and lays out
  the tabs you have not opened yet in idle time, shortly after it slides in,
  so a first visit no longer builds the whole pane and forces a page layout
  inside the click. Switching back to a pane that is already built no longer
  replays its entrance animation. A background build never runs while you are
  typing in the rail, is cancelled by closing it, and the Updates tab (which
  marks releases as seen when it renders) keeps rendering only on a real
  visit.

### Fixed

- **Comments**: reading a cached video no longer rewrites its stored comment
  list — only the small index that tracks the 20 most recently used videos —
  and a video that expires out of that index now has its payload deleted
  instead of left in storage. The transcript view now notices segments whose
  text or selected state changes in place, not only segments that are added
  or removed.

## [0.29.0] - 2026-11-30

### Added

- **Blur watched thumbnails**: the **Video card → Watched videos** mark now
  also offers **Blur thumbnail**, with its own radius from 1 to 24 px. Only
  the picture is blurred, so the duration chip and the resume bar stay
  readable, and hover or keyboard focus restores the full thumbnail. The
  video-card miniature previews it at the chosen radius.

## [0.28.0] - 2026-11-30

### Added

- **Collapse or hide watched videos**: the **Video card → Watched videos**
  mark now also offers **Collapse to a strip** and **Hide card**, so a video
  with a resume bar can leave the feed instead of only being styled. The strip
  names the state in the current UI language and restores the full card on
  hover and keyboard focus; **Hide card** removes it with `display: none`
  (on the home grid the slot stays empty). The video-card miniature previews
  both states. Every other mark is unchanged.

## [0.27.2] - 2026-11-29

### Changed

- **Comments panel** stays responsive while comments load. The panel no longer
  re-extracts the comment list three to eight times per YouTube mutation
  batch, and the filter classifier runs once per render instead of twice. The
  comment cache is stored per video instead of one large blob, so saving a
  page no longer re-serialises every cached video, and it keeps the 20 most
  recently used videos instead of 50.
- **Automatic translation** stops watching elements it has released. A
  recycled Comment Kit row used to leave the old, disposed target observed, so
  it could keep firing; turning automatic mode back on now resumes cleanly.

### Fixed

- Editing the **current translation provider's settings** (for example its API
  key) no longer discards every open or stored translation; only switching
  provider or language does.
- A comment already in the target language is no longer re-queued for
  automatic translation on every pass.
- **Resume playback** no longer restores a position into an ad, and a stored
  position is applied once per video; saving the position no longer re-reads
  the whole stored map on every 5-second tick.
- **Alt+[ / Alt+]** (or the speed hotkeys) no longer race through the whole
  speed range when the key is held down.
- Switching the **UI language** with the settings rail open now relabels the
  rail (tabs, search field and footer), its content and the search index in the
  new language; previously only the already-opened tab body refreshed.
- Long text sent for translation is never split between the two halves of an
  emoji or other surrogate pair.
- Interface clean-up and comment-filter marks no longer touch elements YouTube
  has left hidden from the previous page.

## [0.27.1] - 2026-11-29

### Fixed

- **Hide hover preview** no longer stops a thumbnail click from opening the
  video. The preview surfaces are made transparent with `opacity` instead of
  being removed from the layout, so YouTube's click target stays where it was.

## [0.27.0] - 2026-11-29

### Added

- **Accent popular likes** (off by default) tints a comment's like count with
  the accent colour in proportion to its popularity among the loaded comments,
  in the Comments panel, the timeline, reply rows, the seekbar preview and the
  player cards. Zero-like comments stay neutral and the most-liked comment
  reaches the full accent.
- **Minimum likes on cards** hides player comment cards below the chosen like
  count. 0 keeps every comment, and the setting is shown only while the player
  cards are on.

## [0.26.0] - 2026-11-29

### Added

- **Translation** for YouTube comments — including the comments on channel
  posts — the video description, including text behind “Show more”, and rows
  in the Comments panel. The Translate button sits next to a comment's
  three-dot menu, at the right end of a Comments-panel row and under the
  description, and the result appears below the original or in place of it;
  the original text is never removed.
- A Translation tab with a provider choice (Google Translate without a key,
  plus DeepL, Microsoft Translator, OpenAI, Yandex Translate and a self-hosted
  LibreTranslate), the target language, on-click or automatic translation,
  inline or replace display, the three surfaces, allow and block language
  lists, and a cache meter.
- Translations are cached for 24 hours by default, survive re-renders and
  panel rebuilds, and are requested two at a time in automatic mode with a
  one-minute retry after a failure.
- A live preview in the Translation tab shows the current display mode and
  language as you edit. Every new string is available in all eight locales.

## [0.25.0] - 2026-11-29

### Added

- **Hide cards in fullscreen** (off by default) keeps the player comment cards
  off the picture in fullscreen only; they still appear in the normal player.

### Fixed

- Comment cards over the player no longer disappear in fullscreen. The rule
  that keeps the Comments panel out of fullscreen matched every element with
  the shared `yp-comment-kit` class, including the cards and the seekbar marker
  preview.

## [0.24.0] - 2026-11-29

### Added

- A **Maximum markers on the seekbar** setting caps how many comment markers
  the optional heatmap draws on the progress bar; nearby comments merge into
  the remaining markers, and 0 keeps the width-based layout.

## [0.23.0] - 2026-11-29

### Added

- Reply threads in the Comments panel show one shimmering placeholder row per
  reply still on its way while YouTube loads them instead of a plain loading
  sentence.

### Fixed

- The reply count under a comment now matches the replies its thread shows once
  everything has loaded. YouTube's own label can count replies that are no
  longer rendered; the toggle now uses the real list in that case and no longer
  reports a load failure when a thread simply has nothing more to offer.

## [0.22.0] - 2026-11-29

### Added

- **Comments in the player** can rest at a chosen opacity and become fully
  opaque while hovered or focused. A new **Keep cards while hovering** switch
  leaves a card on screen while the pointer or keyboard focus is on it, even
  after its playback window has passed.

## [0.21.0] - 2026-11-29

### Changed

- The Comments panel's filters, the timeline follow toggle, the "Show filtered"
  controls and the export-all option now use the same switches as the settings
  dialog instead of native checkboxes.

## [0.20.0] - 2026-11-29

### Added

- An **Appearance** tab that styles YouTube Plus: an auto, light or dark theme
  for the script's interface, a custom accent with nine presets and a colour
  picker, a theme, tinted or custom background, a font choice (default,
  system, serif, monospace or a custom family) and optional glass and
  reduced-motion effects. Text and controls are derived from the chosen
  surface, so custom backgrounds stay readable. An optional, experimental
  **YouTube skin** repaints the site itself, and the tab opens with a live
  miniature that follows every edit.

### Changed

- Buttons, inputs, the settings sidebar and dropdown menus now take soft tints,
  borders and ink derived from the accent, so a custom colour reaches the
  controls themselves, not only switches and highlights. The YouTube skin does
  the same for the site's guide, popup menus, buttons and form fields.

### Fixed

- Appearance colours now reach every YouTube Plus surface, not just the
  settings panel: the Comments panel and its cards, toasts and dialogs follow
  the chosen background. The optional YouTube skin now also paints the page
  shell (masthead and app canvas), so colours visibly change the site instead
  of only its design tokens, and a hint in Colors points to that switch while
  custom colours are set.
- The YouTube skin now tints the visible menu cards and the rounded search
  pill, not the square positioning layers around a dropdown or the square
  field inside the search bar; menu corners and the pill's rounding are kept.
  It also leaves the script's own controls alone: the Comments search pill and
  the filter fields take the accent tint through their own tokens instead of a
  forced background nested inside the pill.

## [0.19.0] - 2026-11-29

### Added

- A **Video card** block in Interface settings with its own switch and a live
  miniature: hide channel avatars, metadata or the hover preview, show titles
  in full, and mark watched videos with a check badge, a dimmed thumbnail, a
  faded card or a black-and-white card. The old Layout card options migrate
  automatically, and the block works with the grid on or off.

## [0.18.0] - 2026-11-29

### Changed

- Merged the configurable comment filter, the Updates tab and the Header group
  into the main line.

## [0.17.0] - 2026-11-29

### Added

- A **Header** group in Interface settings: a live miniature of the top bar and
  a switch for the menu button, logo, country code, search box, voice search,
  AI assistant button, Create, notifications and profile picture. The left,
  search and right clusters each have a master switch.
- The settings panel reopens on the tab you looked at last, even after a
  reload; an explicit jump into a tab, such as the Comments panel's settings
  button, still wins.
- An **Updates** tab listing the highlights of each release, newest first, with
  an **Upcoming** block for work in the script, a link to the full changelog
  and a dot on the tab while a newer release has not been opened.
- **Interface → Sidebar** now mirrors the real guide: **Top of the guide**,
  **You**, **Explore**, **More from YouTube** and **Footer**. Each group has a
  master switch that hides the whole block, and every entry keeps its own
  switch. YouTube Premium, YouTube Music, YouTube Kids and Store are hidden
  separately.
- Every Interface hiding rule carries a one-line description, and the sidebar
  groups, the You block and More from YouTube also explain what they contain.

### Changed

- Every setting row now shows the same soft accent wash on hover, not only the
  rows a live preview explains. The wash fades in and out over 180 ms, and
  reduced motion turns the fade off.
- The miniature at the top of each Interface rule group stays pinned to the
  top of the card while its switches scroll, so the effect of every edit stays
  in view.
- Collapsible settings sections animate open and closed, and the chevron turns
  with the section. Opening one section closes the open one beside it, and the
  expanded section is marked by a primary outline and accent edge, leaving its
  fill unchanged. Reduced motion turns the animation off.

### Fixed

- The Comments panel and its opener stay off live streams, where YouTube
  shows chat instead of the comment list.
- Comment loading reports progress against the total YouTube shows in the
  comments header instead of the configured limit.

## [0.16.0] - 2026-11-29

### Added

- An opt-in comment filter with weighted nickname and text rules, per-rule
  switches, custom rules, an author allowlist and a live rule tester, applying
  hide, blur or mark to YouTube's comments and the Comments panel, with
  one-click author allowing.

## [0.15.1] - 2026-11-29

### Added

- The same live preview in the Player and Dislikes tabs, and a miniature page
  board at the top of every Interface rule group that ghosts the elements an
  enabled rule hides. Hovering a switch outlines what it affects, and every
  option now explains itself in one line.
- A live preview in General: the guide entry with its shortcut tooltip, the
  `Ctrl+M` keys and a notification in the configured corner, all drawn in the
  drafted language. The language section and every option now have a
  description.

## [0.13.0] - 2026-11-29

### Added

- A live example at the top of the Comments settings: a miniature player and
  panel that redraws with every value. Every setting now carries a one-line
  description, and hovering or focusing one outlines the part of the example
  it changes.
- A settings button in the masthead, next to the other top-right controls, that
  opens and closes the docked panel.

### Changed

- The **Comments in the player** section keeps one switch, **Show comments**,
  for automatic comment cards in windowed and fullscreen playback; the separate
  fullscreen and normal-playback switches were removed.
- A settings search with no matches now shows a composed empty state: an icon,
  the message, a hint and a **Clear search** button, instead of a bare line of
  text.

### Fixed

- The Comments panel and its opener stay out of fullscreen instead of floating
  over the player, and come back when fullscreen ends.

## [0.11.0] - 2026-11-29

### Changed

- Settings open in a docked side panel that pushes the whole page aside — the
  masthead and the content of watch, home, search and channel pages alike —
  and previews every edit live; Save persists, Cancel or closing restores the
  saved settings. The panel opens at 640 px, resizes between 340 and 800 px,
  and the width is remembered.

## [0.10.1] - 2026-11-29

### Changed

- The Comments loading progress bar has a rounded gradient fill with a flowing
  shimmer and smooths each batch instead of jumping. Motion follows the system
  reduced-motion preference.

## [0.10.0] - 2026-11-29

### Added

- Shimmering placeholder rows while the Comments list loads, and a staggered
  fade-in for new rows.

### Fixed

- Keep existing comment rows, focus and scroll position in place while YouTube
  loads or re-renders a batch instead of rebuilding the visible page.

## [0.9.1] - 2026-11-29

### Changed

- The active pin button in the Comments panel uses a softer fill.

## [0.9.0] - 2026-11-29

### Added

- A pin button on the Comments panel that keeps it at the player height and
  hides manual resizing; the pinned state is remembered.

## [0.8.0] - 2026-11-29

### Added

- An **Open by default** option for the Comments panel, on for a new install.
  The panel's open or closed state is remembered across videos and reloads.

## [0.7.3] - 2026-11-29

### Fixed

- The Comments opener is shown on watch pages only and never on channel pages.

## [0.7.1] - 2026-11-29

### Fixed

- Keep comment and transcript focus, scroll position and open menus when the
  list re-renders.

## [0.7.0] - 2026-11-29

### Changed

- Group Interface settings by YouTube page in collapsible sections. Find grid
  columns in the relevant page group, and shared layout and Shorts settings
  in the Interface tab.

## [0.6.5] - 2026-11-28

### Changed

- The Shorts replay countdown has a larger button and clearer progress ring.
  It uses a dark translucent background, a white replay icon and a red ring.
  The default advance delay is now five seconds.

### Fixed

- Keep finished Shorts paused during the countdown and recover when YouTube's
  next button cannot advance to a following Short.
- Smooth comment timeline following and pause it during manual scrolling.
- Keep dislike estimates inside the Watch rating button.
- Give Shorts dislike estimates their own slot below Like when the native
  dislike button is absent, using the adjacent controls' native markup and
  styles.

## [0.5.0] - 2026-11-28

### Added

- Opt-in Shorts auto-scroll with a configurable delay and a duration limit.
- A circular countdown over finished Shorts with a button to replay the video.
- Opt-in dislike estimates from Return YouTube Dislike for watch pages and Shorts.
- An opt-in Comments panel for searching loaded YouTube comments and
  transcripts, with timestamp navigation and local exports.
- Download settings as a JSON file and restore them from a local file in Backup.
- Show YouTube author avatars in Comments search and timeline results.
- Expand replies below their parent comment and load more replies on demand.
- Control automatic comment cards in the player, including their position,
  display duration, count limit and animations.
- Hide future timeline comments by default, with an option to show a comment
  early or show all comments in settings.

### Changed

- Automatic comment cards appear at the timestamp and show author avatars and
  YouTube like counts. Entry and exit animations respect reduced-motion settings.
- Restyled comment markers directly on the seekbar, with animated previews
  and per-comment like counts on hover and keyboard focus.
- Filters, Actions, Download, and comment overflow menus open in animated popovers.
- The Comments button sits beside YouTube's native comment sort control.
- The Comments panel has dedicated Search and Timeline tabs, playback-following
  timestamp groups, and a compact toolbar with the loaded comment count.
- The Comments panel follows the player height, supports a saved custom height
  and opening tab, and loads up to 1,000 comments by default with progress and
  cancellation. Panel transitions respect the system motion preference.
- Restyled the Comments panel with compact tab chips and controls, avatar-led
  comment rows, and a timeline that marks the active playback position.
- Renamed Comment Kit to Comments in the interface.
- Notifications have themed cards with status icons and a close button, plus
  motion that follows the system preference. They can appear at the top or
  bottom center, with bottom center as the default.
- Redesigned settings to match YouTube's light and dark themes, with desktop
  side navigation, scrollable tabs on smaller screens, and larger controls.
- Added quick transitions for sections, search and reset confirmation, plus
  press feedback on tabs and switches. The effects follow the system
  reduced-motion preference.

### Fixed

- The Comments panel loads comment batches without scrolling the page or
  moving the panel.
- Hide the desktop Shorts guide entry when YouTube omits its link destination.
- Recognize watched videos with YouTube's newer thumbnail progress component.
- Keep settings tabs and footer actions visible while long sections scroll.
- Restore the label and click and keyboard activation of the YouTube Plus
  button in the expanded YouTube sidebar.

### Removed

- Removed the Live chat tab and message capture from the Comments panel.

## [0.2.0] - 2026-11-12

### Added
- Guide, home, subscriptions, search, watch and channel hiding rules.
- Layout feature: per-page grid columns, auto mode, gutters, compact cards.
- Custom hiding selectors with validation.
- Player quality up to 8K, volume memory and loop.
- Early document-start boot for flicker-free hiding.

### Changed
- Shorts guide matching now uses `href`, not the localized title.
- Settings schema supports string and list fields.

### Fixed
- Stale `find`-rule marks are removed when an item no longer matches.

## [0.1.0] - 2026-10-20

### Added

- Userscript scaffold with a declarative settings schema, a settings dialog
  with search, backup and about tabs, eight UI locales and committed install
  artifacts.
- Interface clean-up rules: Shorts shelves and the Shorts guide entry,
  Premium / Music / Kids / Storefront links, related videos, comments, live
  chat, merch and player end cards and info cards. Rules can be previewed on
  hover and are applied through one generated stylesheet.
- Player improvements: default speed, preferred quality, optional position
  restore, a picture-in-picture button and `Alt+P` / `[` / `]` hotkeys.
- Entry points: a YouTube Plus row in the left guide, a userscript-manager
  menu command and `Ctrl+M`.
- `node:test` unit tests for the pure modules.
