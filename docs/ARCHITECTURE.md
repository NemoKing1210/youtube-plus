# Architecture

YouTube Plus is a set of independent **features** running on a small **core**.
A feature owns one section of the settings object, may contribute settings
tabs and reacts to a few lifecycle hooks. Everything else — persistence,
normalization, the settings UI, DOM observation, i18n — is shared.

## Repository layout

```text
src/
├── main.js                  # Boot: load settings → init/apply features → observers
├── core/
│   ├── constants.js         # Identity, storage keys, DOM conventions, SEL, timings
│   ├── schema.js            # field.bool/enum/int/string/list/record/color
│   ├── features.js          # Feature registry (registerFeature, hooks)
│   ├── settings.js          # Load / save / import / export + normalization
│   ├── bus.js               # Pub/sub: settings:*, scan, navigate, theme
│   ├── scan.js              # One MutationObserver + SPA navigation watch
│   ├── theme.js             # Mirrors YouTube's dark/light, supports a forced theme
│   ├── storage.js           # Safe GM_getValue / GM_setValue
│   ├── watched.js           # Local watched history: store, TTL, 90% rule
│   ├── parse.js             # Pure timestamp/count helpers shared with Comment Kit
│   ├── csv.js               # RFC 4180 quoting, formula guard and UTF-8 BOM
│   ├── transcript.js        # Shared transcript DOM parser (Comment Kit + player)
│   ├── http.js              # GM_xmlhttpRequest wrapper
│   ├── http-log.js          # HTTP breadcrumbs: method, host, path, status, ms
│   ├── logger.js            # Session log: level gate, ring buffer, redaction
│   └── debug.js             # YP-#### codes, logError/Warn/Info/Debug facade
├── i18n/
│   ├── index.js             # t(key, vars), configureLocale
│   ├── meta.js              # Supported locales, flags, aliases
│   └── locales/             # en ru zh es pt de fr ja — flat 'namespace.key' maps
├── features/
│   ├── general/             # UI language, channel landing tab, guide row, hotkey, toasts
│   ├── interface/           # rules.js, finders.js, custom.js, css.js, engine.js
│   ├── layout/              # grid.js, engine.js, derived settings
│   ├── cards/               # card CSS, preview/thumbnail helpers, watched styles, history scan and manual toggle, live miniature
│   ├── feed/                # card sorting and feed filters: label parsers, stable order, container engine
│   ├── playlists/           # playlist rows, filter rules, toolbar, local guide folders
│   ├── channels/            # subscription collection, activity pass, load-all and CSV/JSON export
│   ├── organize/            # subscription groups, feed filter, card assignment and the RSS group feed
│   ├── appearance/          # color palette, generated sheet, theme/accent/font settings, night overlay
│   ├── dislikes/            # votes, session cache and rating presentation
│   ├── player/              # engine, speed, quality, volume, loop, positions, resume, pip, buttons, actions, buttons-spec, extra-buttons, screenshot, filters, filter-style, theater, cinema, fit, keymap
│   ├── shorts/              # active reel, advance timer and settings
│   ├── commentKit/          # local comment and transcript tools
│   ├── commentFilter/       # weighted rules, detector, native marks and settings
│   ├── translate/           # shared button/result controller, providers, cache, filters
│   ├── cache/               # Cache tab: translation cache + watched history meter and clears
│   ├── logging/             # Logs tab, breadcrumbs, session store wiring, report formats
│   └── settings/            # docked panel + geometry, renderer, controls, search, tabs
├── ui/                      # icons, toast
├── utils/                   # dom, format, keys
└── styles/                  # tokens, base, settings, interface, player, dislikes
```

## Boot sequence

The script declares `@run-at document-start`. Boot runs as soon as
`document.documentElement` exists (falling back to `whenReady`, i.e.
`DOMContentLoaded`, for managers that inject earlier) so the hiding
stylesheets are in the document before YouTube paints its first frame. This is
safe because nothing in the boot path needs `<body>`: `ensureStyle` and the
Vite CSS injector append to `document.head || document.documentElement` when a
root exists, and the CSS injector defers the append to `DOMContentLoaded` when
a manager injects before `<html>` is created (the boot dispatch uses the same
fallback); `core/scan.js` observes `document.documentElement`, and history
hooks plus URL polling do not touch the page body. The `data-yp-root` guard keeps the second
call a no-op if a manager injects the script again. The interface rules then
hide content as soon as nodes are added, and the MutationObserver catches up
with markup rendered after boot.

```text
if (document.documentElement) boot() else whenReady(boot)
  guard: <html> already has data-yp-root → return
  set data-yp-root
  loadSettings()                  # normalize the stored blob against every schema
  observeTheme()                  # data-yp-theme follows html[dark]
  for feature in features (order):
      init()
      apply(cfg, null)
      on('settings:<id>') → apply(cfg, prev)
  on('scan')     → feature.scan(root)
  on('navigate') → feature.navigate(url)
  startScanning(); startNavigationWatch(); scanNow()
```

`general` has `order: 0`, so the UI language is configured before any other
feature renders text. Hook failures are isolated and logged (`YP-1010`); one
broken feature never blocks the rest. The logging feature (`order: 5`) installs
the bus breadcrumbs in `init` and records the boot breadcrumb from its first
`apply`.

## Settings

Settings are `{ [featureId]: featureSettings }`. Each feature describes its
section once with `field.*` builders (`core/schema.js`):

| Builder | Normalization |
|---------|---------------|
| `field.bool(def)` | must be a boolean |
| `field.enum(values, def)` | must be one of `values` (array or function) |
| `field.int(def, {min,max})` | rounded and clamped |
| `field.string(def, {maxLength})` | must be a string; trimmed and truncated |
| `field.time(def)` | must be an `HH:MM` clock (a `H:MM` hour is accepted and zero-padded); anything else falls back to the default |
| `field.list(item, {maxItems})` | must be an array; each item normalized, empty and duplicate items dropped, capped at `maxItems` |
| `field.record(fields)` | nested object, recursively normalized |

The same schema yields the defaults, the normalizer applied on **load, save
and import** (unknown keys are dropped, invalid values fall back to defaults,
so a corrupt or hostile backup can never put the script into an invalid
state), and the defaults used by Reset. `saveSettings()` persists and emits
`settings:<featureId>` for every changed section plus `settings:changed`.

Feature code reads its section with `getFeatureSettings(id)` and changes it
with `updateFeatureSettings(id, patch)`.

### Channel landing tab

`features/general/channel.js` is pure: `CHANNEL_TABS`,
`channelTabTarget(pathname, tab)` and `channelRedirect(locationLike, tab)`.
Only a channel root — `/@handle`, `/channel/ID`, `/c/name` or `/user/name`,
with an optional trailing slash and the legacy `/featured` suffix — is a
candidate. Every tab path, `/channel/ID/live`, percent-encoded roots and
non-channel surfaces are excluded, which is also what makes a redirect loop
impossible: the target the matcher builds never matches the matcher again.
The handle may contain dots; the query and hash are appended by
`channelRedirect`.

`general/index.js` runs the redirect from the boot `apply` call (its
`prev` argument is `null` — a direct URL, bookmark or external link, the case
a click interceptor cannot cover) and from `navigate`, using
`location.replace` so Back never bounces through the channel root. A settings
announcement — a live preview draft or a saved change — never navigates, so
the panel's unsaved draft survives; a saved tab takes effect on the next
channel visit. A module-level guard remembers the last attempted URL, so a
manager that blocks `replace` cannot make the script retry on every event.

## Adding a feature

1. Create `src/features/<name>/index.js`:

   ```js
   import { registerFeature } from '../../core/features.js';
   import { field } from '../../core/schema.js';

   registerFeature({
     id: 'example',
     order: 40,
     fields: { enabled: field.bool(true), mode: field.enum(['a', 'b'], 'a') },
     tabs: [{
       id: 'example',
       titleKey: 'example.title',
       sections: [{
         titleKey: 'example.section',
         controls: [
           { type: 'switch', path: 'enabled', labelKey: 'example.enabled' },
           { type: 'select', path: 'mode', labelKey: 'example.mode',
             options: [{ value: 'a', labelKey: 'example.mode.a' }],
             showIf: (section) => section.enabled },
         ],
       }],
     }],
     init() {},
     apply(cfg, prev) {},
     scan(root) {},
     navigate(url) {},
   });
   ```

2. `import './features/<name>/index.js'` in `src/main.js`.
3. Add every user-facing string to **all** locales (`npm run check:i18n`
   fails otherwise).

That is all: the section is persisted, normalized, exported/imported and reset.
Declared tabs appear in the settings panel.

## Settings UI

- The panel edits a **draft** copy and applies it to the live page through
  `previewSettings(next)` as controls change (a 120 ms debounce). The footer
  shows a "Preview not saved" chip while the draft differs from the `baseline`
  snapshot taken at open. Save flushes the debounce and calls
  `saveSettings(draft)`; Cancel, Escape, the close button, the guide row and
  `Ctrl+M` cancel the debounce and call `previewSettings(baseline)` before the
  rail slides out. Reset previews `getDefaults()` without persisting.
  `core/settings.js` keeps a `persisted` mirror, so Backup export and in-page
  actions never read a preview draft.
- Shell (`settings/panel.js`): a fixed root (`.yp-settings-dock`) with a
  right-hand rail (`.yp-settings`, `role="complementary"`), a header, a
  vertical tab rail with a sliding ink pill, a scrollable content column and
  the action footer. It is **non-modal**: no backdrop, no focus trap and no
  page scroll lock, and interacting with the page never closes it.
- Geometry (`settings/dock.js`): `clampDockWidth(width, viewport)` keeps the
  rail between 340 and 800 px, at most 60% of the window, and leaves the page
  at least 800 px when the window allows it. A fresh dock opens at 640 px; the
  remembered width is stored under `SETTINGS_DOCK_KEY`. The rail's left edge is
  a pointer- and keyboard-resizable separator (`role="separator"`,
  Arrow/Home/End), and widths below 400 px switch the tab rail to icons
  (`is-compact`). Below 720 px (`DOCK_FULL`, `isFullDock`) the window is
  phone-width: the rail carries `is-full`, spans the whole width, hides the
  resizer and pushes nothing (`dockOffset` returns 0 there), since a page next
  to it would only be a sliver. It also carries `is-compact` in that mode, so
  the icon strip and the stacked controls apply; the remembered width is kept
  and comes back when the window grows.
- Page shift: `html.yp-settings-docked body` gets
  `padding-right: var(--yp-settings-dock)`, and `--yp-settings-panel` /
  `--yp-settings-dock` are set on `documentElement`. Body padding alone only
  moves in-flow content, and `ytd-app` is absolutely positioned and sized to
  the viewport, so it is anchored to the dock instead (`right: var(...)`,
  `width: auto`, `left: 0`), which shifts every page inside it. The watch
  columns are sized for the full viewport, so their `min-width` is released
  while docked and the sidebar is clamped to `clamp(300px, 30%, 427px)`, the
  same balance YouTube uses on a narrower window. The shift is capped at the
  layout viewport, so a window narrower than the rail can never overflow the
  page horizontally. Fixed surfaces anchored to the viewport edge follow the
  variable: `#masthead-container` (also narrowed, because YouTube gives it
  `width: 100%`), `ytd-miniplayer`, right-side toasts and the fixed Comment Kit
  panel.
- Closing removes `is-open`, resets the dock variable to `0px`, then removes
  the root after 280 ms (`CLOSE_MS`, immediately under reduced motion). A
  reopen during that animation cancels it, so roots never stack.
- Tabs come from the registry and are then ranked for the rail by
  `NAV_ORDER` (`settings/nav-order.js`): the everyday pages first, the
  maintenance tabs (Backup, Updates, Logging, Cache) after the features and
  About last. A tab missing from the list keeps its registration order at the
  end, so a new tab id belongs there. Each tab may
  carry an `icon`, a `badge(draft)` and a `navBadge(draft)`. The badge is shown
  in the tab head and in the rail pill (set `railBadge: false` to keep a narrow
  rail label intact); the nav badge is a dot on the icon with the badge text in
  the tooltip. A tab is a spec
  (`sections` → `controls`) or fully custom (`render(ctx)`). Tab buttons use
  `aria-current` and `aria-controls` rather than `role="tab"`, so YouTube's
  feed tab styles cannot leak in; Up/Down/Home/End move between them. Opening
  the panel picks the tab from `openSettings(tabId)` when it names a known
  tab; otherwise `resolveActiveTab` (`settings/active-tab.js`) uses the tab
  stored under `SETTINGS_TAB_KEY`, then the first tab. Switching tabs stores
  the new id immediately, so each open returns to the last page looked at.
- Panes are built ahead of the first visit from intent, never from a
  background timer: when the pointer enters a tab (or keyboard focus reaches
  one), its pane is rendered. The click that follows only toggles visibility,
  so the render never runs in the click handler. Idle prefetching was removed
  on purpose: a click arriving while a background render was running waited
  for it (~100 ms on a live page), while hover has no such failure mode. The
  pane is *not* laid out on hover: a synchronous layout read there forced a
  flush of the whole page from inside the input handler and blocked the click
  already on its way (measured at ~0.5 s on a slow machine). Layout belongs to
  the frame that shows the pane, and the geometry the click needs (the rail
  pill) is read before the pane is built or shown. A tab whose render has a
  side effect opts out with `prebuild: false` (Updates marks releases seen).
  Each edit stamps the active pane with a draft revision; opening a pane built
  before that edit refreshes its bindings, visibility and draft watchers
  (`view.refresh()`), or rebuilds a custom pane that has no refresh hook.
- Each section renders as a `.yp-card` with an optional `titleKey`, a
  `descKey` sentence shown under the title, and its controls. Search indexes
  the section description together with the control labels. Sections marked
  `collapsible` render as native `details` elements, closed initially.
- Controls: `switch`, `select`, `number`, `text`, `textarea`, `shortcut`,
  `color`, `group`, `hint`, `button`, `custom`. `path` is relative to the
  feature's section and may be dotted. `shortcut` records one keydown into a
  canonical chord (`event.code` plus modifiers); Escape leaves the field, Tab
  moves focus, Backspace/Delete unbinds and Ctrl/⌘ presses are rejected with a
  short shake because the browser owns them. `color` renders a native swatch, a validated hex
  field and optional preset swatches whose labels join the search index. An
  explicit control `featureId` selects a different draft section,
  which is also passed to its `showIf(section, root)` predicate. `hintKey`
  renders the secondary line under a control. Sections also accept `showIf`.
- A tab may render a visual example with `custom` controls. The control's
  `sampleId` is broadcast through `ctx.watchSample` on hover and focus, and
  the example subscribes to every draft edit with `ctx.watchDraft`. Both
  subscriptions belong to the tab render and die with it when the panel is
  rebuilt, so an example never needs its own listeners on the page. A preview
  whose colours resolve the page theme instead of a draft value (Comments
  **Match YouTube**) subscribes with `ctx.watchTheme`, which fires on every
  `theme` event and is detached with the same `dispose()`. The
  Comments tab uses this for `commentKit/settings-preview.js`: a decorative,
  `aria-hidden` miniature of the player and the panel that redraws from the
  draft and outlines the part a hovered setting affects. `general/`, `player/`,
  `dislikes/` and `interface/` each ship a `settings-preview.js` of their own: a
  miniature page with the guide entry and a notification, a miniature player, a
  miniature rating row with its tooltip, and one mini page surface per
  hiding-rule group. The General board resolves its sample strings with
  `tIn(resolveLocale(draft.language))`, so the example follows the drafted
  language before it is saved. Boards that open their tab carry `yp-tab-demo`,
  which promotes the card to the sticky, accent-tinted preview card.
- `settings/reveal.js` shows and hides conditional rows with a short fade and
  rise. Its per-node timers are cancelled on rapid toggles, so a row can never
  stick. Repeating the same visibility leaves the current animation alone.
  Reduced motion toggles `hidden` instantly.
- Settings pane, search and confirmation entrances use CSS opacity and
  movement on the heading or panel. A pane fades in on its first mount only:
  switching back to a pane that is already built shows it at once instead of
  replaying the fade. These effects and control press transitions are enabled
  only when reduced motion is off.
- `ui/ripple.js` adds the Material-style pointer ripple to buttons. It ignores
  keyboard activation and prefers-reduced-motion.
- Search (`settings/search.js`) builds its index from the tab specs, so a
  control is searchable as soon as it has a `labelKey`. Selecting a result
  opens its tab and any collapsed group containing an available control,
  focuses the control, and highlights the destination. Escape clears the
  query before closing the panel.
- Backup exports the **saved** settings (`persisted`) as text or a local JSON
  download, never the preview draft. File and text imports share schema
  normalization, apply immediately, and reload the panel's baseline and draft.
  A file read can finish only while its panel and Backup view are still
  current.
- Updates (`settings/updates.js` + `tabs/updates.js`) lists the highlights of
  each release, newest first. Only user-visible milestones belong there; fixes
  and small changes stay in `CHANGELOG.md`, which the tab links to. An entry
  marked `upcoming` shows a chip instead of a date and is skipped by the badge
  logic, so the dot appears when the release is actually cut. A tab may declare
  `navBadge() → string` (a translated label, `''` for none); the panel puts a
  dot on that tab's icon and adds the label to its tooltip. Opening the Updates
  tab stores the newest released version in `UPDATES_SEEN_KEY` (userscript
  storage), which clears the dot until a newer release is added.
- Entry points: an icon button in the masthead's top-right cluster
  (`settings/masthead-button.js`, styled like the neighbouring notification and
  account controls) and the native button injected into the expanded guide
  (`settings/nav-button.js`); both keep `aria-expanded` in sync with the panel
  through the `panel:state` bus event. The manager menu command and `Ctrl+M`
  (`settings/hotkey.js`) open it as well. Both buttons own their icons and
  styles and are reinserted after a masthead or guide rebuild. The masthead
  entry falls back to `#buttons`, then `#end`, when YouTube changes the cluster
  markup.
- Comment Kit's open-by-default sync calls `updateFeatureSettings` with
  `{ persist: false }` during preview, so a previewed value is never written;
  the in-page toggle still persists. Known and accepted limitation: an in-page
  action that persists a section while the panel is open updates `persisted`
  and the live object but not the draft, so Save writes the draft's older copy
  of that section (x-plus parity). Language preview swaps the active
  dictionary; strings already rendered keep their previous language until they
  are rendered again.

## Interface feature

A rule is one entry in `features/interface/rules.js`:

```js
{ group: 'watch', key: 'comments', css: ['ytd-comments#comments'] }
{ group: 'subscriptions', key: 'mostRelevant', experimental: true, find: findMostRelevant }
```

A rule's id is `<group>.<key>` (`watch.comments`). `settings.js` derives one
boolean per rule (`interface[group][key]`), plus the groups and the custom
selector fields, and the tab from the same list; `css.js` builds one
stylesheet for the enabled rules. Rules run only when `interface.enabled` is
true.

The tab groups controls by page and includes settings owned by `layout`,
`cards`, `shorts` and `general`. Each control writes to its owning feature's
original draft section. For example, Watch includes the player overlay rules
stored under `interface.chrome`.

The same tab owns the optional watch-page quick toggles (`interface.quick`,
off by default). `quick.js` holds the pure rules; `quick-toggles.js` mounts two
buttons beside the actions row or under the video title, gated by the watch
path **at creation**, and writes the existing `interface.watch.comments` /
`interface.watch.related` rules through `updateFeatureSettings`. The buttons
keep no state of their own, so the switches and the buttons cannot drift.

`interface.watch.invertColumns` (off by default) is the one watch-page option
that does not hide anything: `css.js` appends a flex `order` rule that moves
`#secondary` before `#primary` and carries the page margin to its start edge, so
the column gap and the native margins survive. YouTube hides the secondary
column on narrow pages, where the rule has nothing to move.

### What cannot be skipped

`interface.loading` adds two guards on top of the hiding rules: while a block
is hidden, `loading.js` also hides YouTube's continuation item, the node whose
visibility starts the next `/youtubei/v1/next` call. Nothing is removed, and
nothing touches `unsafeWindow`; revealing the block restores the item and
YouTube loads it on the next intersection.

The first suggestions page is part of the watch document (`ytInitialData`), so
no CSS or setting can save it — the JSON is parsed before any feature runs.
Measurements from `node scripts/probe-hidden-load.mjs` (muted headless Chrome,
2026-12-09, `watch?v=dQw4w9WgXcQ`, decoded bodies):

| State | `/next` | comment payloads | lockups |
| --- | --- | --- | --- |
| Defaults | 6 (1394 KB) | 1 (282 KB) | 5 (1112 KB) |
| Comments hidden | 5 (1186 KB) | 0 | 5 (1186 KB) |
| Related hidden | 2 (480 KB) | 2 (480 KB) | 0 |
| Both hidden | 0 | 0 | 0 |
| Both hidden + skip switches | 0 | 0 | 0 |
| Related shown + skip pages | 2 (480 KB) | 2 (480 KB) | 0 |
| Both revealed | 6 (1481 KB) | 1 (282 KB) | 5 (1199 KB) |

The comment list is not in the initial document (~0.7 KB section with a token);
the probe measured hiding it removes the comment payload without any page-world
hook. `skipComments` therefore only has an effect while `watch.comments` is on,
and `skipRelatedPages` hides the continuation even when the column is visible.

- `css` is a selector or a list, hidden with `display: none !important`.
- `find(root)` handles targets that cannot be expressed as CSS selectors
  (localized titles, overlay-derived state). It returns elements; the engine
  marks them with `data-yp-hide~="<id>"`, which the same stylesheet hides.
- `on: true` makes a rule enabled by default. `experimental: true` makes it
  **off** by default and shows the generic `interface.experimentalHint` when
  the rule has no `labelHint` of its own. Use it for rules that depend on
  localized text or a layout YouTube may change.
- `masterOnly: true` keeps a rule out of the switch list because a sidebar
  group's master switch owns it. `youSection` and `moreFromYouTube` hide the
  whole guide section, header included, so hiding every entry individually
  does not leave an empty heading behind.
- `syncMarks(root, attr, id, matches)` (in `engine.js`) adds the id to every
  match and removes it from elements that no longer match, preserving other
  rules' ids in the same attribute. `runFind` visits every `find` rule on each
  scan and navigation, so a stale mark is cleared when an item stops matching.
  Find passes ride the shared scan debounce (`SCAN_DEBOUNCE_MS`); there is no
  separate throttle.

`NAV_GROUPS` in `rules.js` is the single description of the real guide order
(**Top of the guide**, **You**, **Explore**, **More from YouTube**, **Footer**).
Both the Sidebar settings and its preview walk that list, so the switches and
the miniature never drift apart. `settings.js` turns each group into a
renderer `group` with `master.paths`: the master is a checkbox whose state
derives from every path (checked when all are on, mixed when only some are)
and whose click writes all of them. The renderer re-reads every bound control
from the draft after a change, because a master writes controls the user did
not touch.

The Header group uses the same nested-group mechanism for the masthead's three
regions: left (`menu`, `logo`, `country`), search (`search`, `voice`, `ai`) and
right (`create`, `notifications`, `avatar`). Its preview is one miniature
masthead rather than a page board. Masthead rules use stable element ids and
tags (`#guide-button`, `a#logo`, `#country-code`, `yt-searchbox`, `#voice-search-button`,
`#ai-companion-button`, `ytd-notification-topbar-button-renderer`, `#avatar-btn`).
The logo rule targets the anchor that renders the wordmark, so the country code
keeps its own switch. Create is the plain `ytd-button-renderer` in `#end #buttons`; the selector
excludes an anchor to `accounts.google.com` so the logged-out Sign in button is
never touched. The AI button rule is experimental because YouTube only renders
it in some accounts and experiments.

The Interface miniature wraps `.yp-rule-demo` in `.yp-rule-demo-wrap`, which
is `position: sticky` so it stays visible while the group's switches scroll;
the guide variant caps its height and scrolls internally. Collapsible sections
render as `<details>` with a `.yp-card__body`; the renderer intercepts the
summary click and animates the body height with the Web Animations API, then
lets the native `open` state and keyboard behaviour take over. The cards of a
tab behave as an accordion: expanding one closes the open ones beside it, via
the same animation, whether the expansion came from a click or from search.
Reduced motion skips the animation.

Hovering a rule's switch (the renderer emits `interface:preview`) excludes
that rule from the sheet and returns its selectors so they can be outlined
instead. For a `find` rule the preview marks matches with
`data-yp-preview~="<id>"` and outlines those. Scanning is scoped to the active
`#page-manager` so mark passes never touch previously visited pages.

Custom selectors are stored as `custom.selectors`, a `list` capped at 50
entries; each `string` item's schema `maxLength` is 1000 (a storage guard, so
over-long lines reach the sanitizer intact). `custom.js` has the authoritative
limits: an entry is rejected when it is empty, longer than 300 characters, or
contains `{`, `}`, `;`, `@`, a newline, a backslash or a CSS comment delimiter
(`/*`, `*/`); duplicates are dropped. `css.js` sanitizes again before
generating the stylesheet (defense in depth), so raw input never reaches CSS.
The sanitizer blocks CSS/HTML breakout but does not validate selector grammar,
so a malformed custom selector is dropped or can affect that rule only; no
injection is possible.

## Layout feature

The layout feature emits one generated stylesheet (`#yp-layout-style`) and is
rewritten on apply, scan, navigation and window resize (debounced). Per page
(`home`, `subscriptions`, `channel`) the user picks `auto` or 1–8 columns.
`auto` computes `floor((width + gap) / (targetWidth + gap))`, clamped to 1–8
columns, from the page's `ytd-rich-grid-renderer` width (falling back to
`window.innerWidth`). The stylesheet sets `--ytd-rich-grid-items-per-row` on
each page's renderer, `--ytd-rich-grid-gutter-margin` and
`--ytd-rich-grid-item-margin`. An `auto` page also pins
`--ytd-rich-grid-content-max-width` to `columns * (targetWidth + gap) - gap`, so
YouTube sizes the cards to the requested width instead of stretching them to
fill the row; fixed pages keep YouTube's own cap. Disabling the feature clears
the stylesheet and removes the resize listener.

## Feed feature

`features/feed/engine.js` sorts the cards YouTube has already rendered on
Home, Subscriptions and a channel's Videos tab (`feedSurfaceFor`). It records
the order YouTube rendered once per container in a `WeakMap`, then re-orders
only the card nodes into the positions they already occupy: ads, pinned cards
and continuation rows are never moved. Every pass derives the target from the
recorded order and applies it in one step (it never restores the old order
first), so equal durations keep YouTube's order, a recycled card cannot drift
between passes, and a scan reacting to the engine's own moves finds nothing
left to change. `parse.js` reads `H:MM:SS` / `M:SS` from the thumbnail badge
(the current lockups use `yt-thumbnail-badge-view-model badge-shape`; the older
overlay selectors remain as fallbacks) and localized view labels; `sort.js` is
the pure ordering decision. A sort of `default`, a disabled feature or a
navigation restores the DOM and removes the toolbar. The compact selector is
mounted above the grid, styled by `feed/feed.css` from the shared `--yp-*`
tokens so it follows YouTube's light and dark palettes, and writes
`feed.sortFeed` through `updateFeatureSettings`. Settings live in the Interface
tab's **Feed** section. The feature is opt-in: `feed.enabled` defaults to
`false`, so a fresh install renders no toolbar and writes no filter rules until
the user turns **Feed tools** on.

`classify.js` decides a card's kind (live, upcoming, premiere, Shorts, video)
and length bucket (short under a minute, medium up to 20 minutes, long above)
from the badge, link and duration parsers. `filter.js` turns the settings into
`data-yp-feed-*` attributes on every matching card and one generated sheet
(`#yp-feed-filter-style`) that hides or dims them; cards are never removed, and
a card with no duration badge is never matched by a bucket or range rule. The
engine sorts first, then marks cards on the whole page — so filters also run on
search results — and clears the marks and the sheet when filters are off, on
navigation, or on a surface where they do not apply.

## Playlist feature

`features/playlists/items.js` normalizes one row from either the full playlist
page (`ytd-playlist-video-renderer`) or the watch-page queue
(`ytd-playlist-panel-video-renderer`) into `{ key, videoId, title, seconds,
watched }`. A row counts as watched when the local history has the video or
its resume bar is at the shared 90 % threshold; partial progress is unwatched.
`filter.js` holds the pure matching rules (`playlistSurfaceFor`, `matchesItem`)
and the reconciliation pass that sets or clears `data-yp-pl-filtered`; a
generated `#yp-playlist-style` sheet hides the marked rows, so nothing is
removed and YouTube's index and playback order stay intact. `engine.js` mounts
one toolbar (title search, watched select, length select, live count) above the
list host and inserts the "no items match" row when nothing is visible. The
toolbar appears only on `/playlist` and on a `/watch` page with a real list
parameter; mixes (`list=RD…`) are read-only and get none. The filter state is
kept while moving inside the same list and reset when the list changes.
Settings live in the Interface tab's **Playlists** section.

`summary.js` is pure: it sums the durations it could read and formats them,
and it never guesses a missing length. The destructive action is deliberately
split and opt-in (`playlists.removeWatched`, off): `remove-watched.js` only
sequences calls — it selects rows marked finished (`watched` at the shared 90 %
threshold or in the local history), asks a `confirm` that must resolve true
before anything is clicked, and stops on cancellation or the first failure.
`native-remove.js` drives YouTube's own row menu and localized "Remove from
playlist" label; a missing menu or label throws, the run stops and logs
`YP-2002`, and the toast reports the partial count. Navigation, a settings
change or disabling the feature invalidates the run token, so a removal started
on one playlist can never continue on another. The removal count is never
persisted.

Multi-select (`playlists.multiSelect`, off) keeps its state in `selection.js`:
a row key is `<video id>-<index>`, so a duplicate video stays two rows and a
re-render that keeps the order keeps the selection; Shift-range follows page
order and totals reuse the duration parser. `multi-select.js` inserts one
checkbox per row through `el()` and one sticky bar above the list, and leaves
YouTube's rows and menus untouched. Remove and Add to queue reuse the same
native-menu driver and `runRemovals` sequencing as remove-watched, one row at a
time; removal keeps its confirmation with the exact count, Escape/Clear reset
the selection, and navigation, disable or the first hard failure stops the run
and reports the partial result (`YP-2002` / `YP-2004`). Mixes never get
checkboxes because `playlistSurfaceFor` returns null for them.

## Channels feature

`features/channels/` exports the subscription list as a local file. `collect.js`
reads `ytd-channel-renderer` cards on `/feed/channels` into
`{ name, handle, url, id, subscribers }`: the id comes from a `/channel/UC…`
href, the handle from `/@name`, and a handle-only card simply leaves the id
column empty. De-duplication is by channel id first, then by case-insensitive
handle, and keeps the first occurrence in page order. `load-all.js` is a pure
orchestration loop: click YouTube's own continuation, re-collect, stop when the
continuation disappears, the list stops growing for a few rounds, the user
presses Stop or the configured cap (default 5000) is reached. It clicks at most
one continuation per round and yields in between, so the page stays responsive;
it never removes or reorders anything.

`export.js` writes a BOM-prefixed CSV (RFC 4180 quoting, handles exempt from the
formula guard because they are read from the URL) or pretty-printed JSON through
the shared `core/csv.js` and the existing Blob/anchor helper. The toolbar above
the list shows the loaded count and a Stop button; the Backup tab carries the
same action plus the format and cap settings. The file is written locally —
there is no upload, no new grant and no YouTube action beyond the page's own
continuation. A failure to read the list or start the download logs `YP-2101`.

`activity.js` is the pure activity layer: `classifyActivity` turns the newest
RSS `published` date into `active`, `stale` or `unknown`, clamping the threshold
to 30–730 days; a missing id, a failed fetch, an empty feed and a bad date are
all `unknown`, never stale. `status.js` runs only on `/feed/channels` and only
when both the feature and `showStatus` are on. It collects the cards, asks
`organize/feed-service.js` for the unseen channels in one bounded pass (the same
queue, anonymous request and `yp_rss_cache_v1` / `yp_rss_ids_v1` caches as the
group feed), marks each card and its rich-item wrapper with
`data-yp-channel-status`, and adds a badge plus a last-upload tooltip. Statuses
live in a session map keyed by id and handle; a failed channel is remembered as
attempted for this page only, so it is retried on the next visit and never in a
loop. One generated sheet hides the statuses the All/Stale/Active filter does
not keep. `native-unsubscribe.js` drives the card's own menu and YouTube's
confirmation dialog with localized label matching; the bulk action confirms the
count, runs `runRemovals` over stale cards with a known id only, and stops on a
failure, navigation or disable. Unknown cards are never offered.

`notify-core.js` is the pure notification policy: interval (15–120 minutes) and
per-check cap (1–10), scope selection, quiet-hour parsing with midnight wrap,
the visible/due gate, and `planCheck`, which seeds a channel the first time it
is seen, keeps only ids absent from the previous feed snapshot (so a late RSS
entry is not lost to clock skew), merges a deduped pending queue and leaves the
over-cap uploads for the next run. Quiet hours still record the state. `notify.js` owns the timer, the stored
`yp_notify_state_v1` state and the `yp_notify_channels_v1` cache of channels
seen on the Channels page; checks reuse `loadChannelFeeds` with two requests in
flight and stay off unless the page is visible. A notification comes from
`GM_notification` when the manager supports it and otherwise from the in-page
toast; clicking it opens `/watch?v=<id>`. Disabling stops the timer and clears
the pending queue. The userscript cannot check while no YouTube tab is open,
which the settings card states.

`folders.js` is the pure model for guide folders: names are trimmed to 40
characters, folders cap at 100 and entries at 5000, a playlist belongs to one
folder (first folder wins), and `resolveFolders` keeps an id YouTube no longer
returns with `available: false` so the guide can label it "Unavailable".
`guide-folders.js` inserts one host block right after YouTube's Playlists
section, never inside it: each folder expands to plain `/playlist?list=<id>`
links, the collapsed state lives in `playlists.collapsedFolders`, and the
optional `hideGroupedInGuide` marks native rows with `data-yp-grouped` and
hides them through one generated sheet, so the rows stay in the page. The
folders themselves are edited in the Organize tab through a custom control
bound to the `playlists` section with `featureId`.

## Organize feature

`features/organize/` owns local subscription groups. `groups.js` is pure:
`normalizeGroups` is the only path a stored or imported blob takes, so names are
trimmed to 40 characters, groups are capped at 100, assignments at 5000, ids and
channels are de-duplicated, and every value is freshly allocated. A channel is
keyed by id, then case-insensitive handle, then name; `sameChannel` compares by
the best identity both sides share, which is how a handle-only card still
matches a channel stored with an id. The `organize.groups` field uses
`field.custom`, so the list normalizes on load, save and import and still lives
in the settings backup. The selected group is session-only and never persisted.

`identity.js` reads a card's channel from `a#avatar-link` or `ytd-channel-name`,
and `filter.js` marks cards `data-yp-group="in|out"`; a generated
`#yp-organize-style` sheet hides the "out" cards, so YouTube's continuation and
order are untouched. `engine.js` mounts one selector above the subscriptions
grid on `/feed/subscriptions`, reports "N of M shown", shows an honest empty
notice, and clears the marks on **All**, navigation or when the last group is
deleted. `card-groups.js` adds the per-card grid button and its popover; both
write assignments through `updateFeatureSettings`, so the filter, the popover
and the Organize tab stay in step. The tab edits the same draft as the rest of
the settings panel and discovers channels from the groups, the channels page and
the subscriptions feed — no request is made.

The optional group feed is the one network path of this feature and is off by
default. `group-feed.js` is pure: it parses YouTube's Atom response (latest 15
entries per channel, malformed entries dropped), resolves a handle to a channel
id from the public channel page, merges by video id into a newest-first list
with an age window and a 500-video cap, prunes a TTL cache, and runs at most
three requests at a time. `feed-service.js` wires that core to anonymous
`GM_xmlhttpRequest` calls (`www.youtube.com` is the only new `@connect`) and to
the `yp_rss_cache_v1` / `yp_rss_ids_v1` stores, which are caches, never settings
and never part of a backup. `group-feed-panel.js` renders the Organize-tab card;
a request happens only on its Load button, and a second click inside
`rssCacheMinutes` makes none.

## Video cards feature

The `cards` feature owns everything that changes how an individual video card
looks, independent of the grid. It emits one generated stylesheet
(`#yp-cards-style`) from `features/cards/css.js` and needs no scan pass for
layout: `:has()` follows YouTube's cards as they are added or re-rendered.

Every selector starts from `CARD_ROOTS` — the rich grid, search results,
subscriptions and channel grids, the watch sidebar, playlist rows and the new
`yt-lockup-view-model` markup — wrapped in a single `:is()` so a comma list
cannot attach a descendant only to its last member. Avatar, metadata, title,
thumbnail-chrome and watched rules are CSS-only and never cancel YouTube
events. The hover preview is removed with `opacity: 0` (never `display: none`),
because YouTube can route the thumbnail's click through the preview surface.

The thumbnail-chrome group emits `.ytp`-free rules for the "…" button
(`ytd-thumbnail-overlay-more-button-renderer` and its view-model twin), the
hover toggle buttons, `border-radius: 0` on the thumbnail and its image, and
one `filter: blur()` rule for the image. Its radius is clamped by
`thumbBlurRadius` (0–20, 0 = off), and the watched `dim` / `blur` styles fold
that filter into their own chain through `filterChain` rather than adding a
second rule that could win — hover restores only the watched part and leaves
the global blur in place.

Two behaviours need runtime code, in `features/cards/preview.js`:

- **Muted preview** (`hoverPreview: 'mute'`) installs capture listeners for
  `pointerover`, `focusin`, `play` and `loadeddata` and silences the inline
  preview video (`muted = true`, `volume = 0`). `isPreviewVideo` excludes
  `#movie_player` and `#shorts-player`, so the main player's audio is never
  touched; the listeners are removed when the mode changes.
- **Static thumbnails** (`animatedThumbnails: 'disable'`) rewrite an
  `an_webp` source to the `/vi/…jpg` still and remember the original in
  `data-yp-animated-src`, so turning the option off restores it. YouTube also
  swaps the source in place when a hover preview starts, which the shared
  added-node scan cannot see, so while the option is on a narrow
  `MutationObserver` watches `src` attributes and swaps those too.

Watched detection uses YouTube's own resume marker:
`ytd-thumbnail-overlay-resume-playback-renderer` or
`yt-thumbnail-overlay-progress-bar-view-model`, plus the opt-in local history
mark described below. The seven styles are:

- `badge` — a 22 px check drawn with `::after` on the thumbnail (above the
  duration chip and resume bar).
- `dim` — `brightness()` on the thumbnail image only, so the duration and
  resume bar stay readable.
- `fade` — card opacity, restored on `:hover` and `:focus-within`.
- `grayscale` — `grayscale(1)`, restored the same way.
- `blur` — `blur(Npx)` on the thumbnail image only (the chip and resume bar are
  siblings, so they stay crisp); the thumbnail clips the overgrown edge. N is
  `watched.blur` (1–24 px, default 8) and the card restores on hover/focus.
- `collapse` — the card root becomes a 54 px labelled strip: its children are
  zero-opacity but stay focusable, so tabbing into one restores the card, and
  the strip's check icon and label are `::before` / `::after` content. The
  label is localized, so `engine.js` rewrites the sheet on a language change
  and the string is escaped for CSS.
- `hide` — `display: none`; the grid slot stays empty rather than reflowing
  the page, which would need a scan and could fight YouTube's renderer.

`dim` and `fade` read `watched.strength` (15–90), `blur` reads
`watched.blur` (1–24 px). The schema clamps both and `clampStrength` /
`clampBlur` clamp again, so an imported or stale value cannot escape.
The old `layout.compact` card switches (`hideAvatars`, `hideMetadata`,
`fullTitles`) are migrated into the `cards` section once by
`migrateSettings` in `core/settings.js`; a section that already exists is
never overwritten.

### Local watched history

YouTube only marks a partially played video, so a fully watched one never gets
a resume marker. With `cards.trackWatched` on, `core/watched.js` keeps a
device-local map of finished video ids (`yp_watched_v1`, `{ at }` per id,
`MAX_WATCHED` 5000, `TTL_MS` 180 days) behind one in-memory store, the same
shape as `player/positions.js`. `player/engine.js` writes an entry on `ended`
and once playback reaches `WATCHED_AT` (90%, checked on `timeupdate`), but only
while tracking is on and never during an ad or on a live stream. The history is
deliberately not part of the settings backup.

`features/cards/watched-scan.js` is the feature's only scan pass: it maps each
card's link to a video id (`videoIdFromHref`), sets `data-yp-watched` and
`data-yp-watched-at` on matches, removes stale marks and, with
`cards.lastWatched`, adds the `.yp-watched-date` chip inside the thumbnail. It
visits at most 240 cards per pass and returns immediately when tracking is off
and nothing is marked. The stylesheet's `WATCHED_SELECTOR` includes
`[data-yp-watched]`, so the stored mark uses the same badge/dim/fade/grayscale/
blur/collapse/hide path, and `interface/finders.js` counts a marked card as
watched for the hide rules. Because the interface feature runs before cards,
the scan emits `watched:marks` when a mark changed and the interface re-runs its
finders; clearing the history from settings writes immediately and takes the
same path. `features/cards/manual-watched.js` adds the opt-in hand toggle: a
check button on cards and playlist rows writes `watchedStore` and emits
`watched:changed`; the same scan paints the button from the store, so manual
marks drive the watched styles, the hide rules and the playlist filter without
playing the video. `shouldOfferToggle` keeps the button off ads, Shorts and
live/upcoming cards. Because manual marks share the store, scanning is enabled
by `trackWatched` or `manualWatched`, and clearing the history removes them
too. The **Cache** tab (`features/cache/`) reads `watchedStore` and the
translation cache directly and clears either one — or both — from there.

## Cache feature

`features/cache/` owns no settings and no page behaviour: it contributes the
Cache tab, which gathers the two things the script keeps on the device. Each
control binds to another feature's section through `featureId`
(`translate.cacheHours`, `cards.trackWatched`), so saving goes through the
normal panel flow. `cacheEntities(draft)` is the meter model — the translation
cache's byte usage from `translate/cache.js` and the watched count against
`MAX_WATCHED` — and the tab draws one coloured lane per entity with a legend
below. Clearing writes immediately: `clearCache()` and `watchedStore.clear()`
persist on the spot, `watched:changed` reconciles the cards on screen, and the
tab repaints through `ctx.refresh()`. The feature registers at order 55;
`NAV_ORDER` shelves its tab with the maintenance pages at the end of the rail.

## Appearance feature

`features/appearance` styles the script's own interface and repaints YouTube
with the same palette. It is pure until the final step: `palette.js` turns the
draft into roles (`surface`, `fg`, `muted`, `border`, `primary`, `accent`,
`brand`, …) and `buildAppearanceCss` returns one sheet; `engine.js` writes that
sheet into `#yp-appearance-style` and toggles attributes on `<html>` —
`data-yp-skin`, `data-yp-glass`, `data-yp-reduce-motion`, `data-yp-font` and
`data-yp-scheme`. The skin is not a setting: `applyAppearance` always sets
`data-yp-skin` while the section is enabled, so turning Appearance off is the
only way to get the plain page back. Disabling the feature removes the sheet
and every attribute, and clears the forced theme, so nothing is left behind.

The base palette mirrors `src/styles/tokens.css` (`THEME_BASE`), but the
engine reads the live `--yp-*` values from the document first, with the
generated sheet temporarily disabled so it cannot read back its own overrides.
That keeps a tokens change working without duplicating it. Accent overrides are
written only when the accent differs from the theme's own accent, so an
untouched install looks exactly like the plain theme. A changed accent or a
tinted/custom background also emits `--yp-accent-tint`,
`--yp-accent-tint-strong`, `--yp-accent-border`, `--yp-accent-ring` and
`--yp-accent-ink`; buttons, inputs, the settings sidebar and native option
lists read them with neutral fallbacks, so controls take accent tints only once
the user customises the look.

Readability is derived, not assumed. `utils/color.js` provides hex
normalisation, mixing and WCAG contrast; a tinted or custom surface picks its
text with `bestTextColor`, its muted text, primary and brand with
`ensureContrast`, and its layers and borders from the text colour. A custom
light surface also flips `color-scheme` for our surfaces through
`data-yp-scheme`, so native selects and scrollbars match. The skin maps the
stable `--yt-spec-*` subset and the newer `--yt-sys-color-baseline--*` tokens
onto the palette; because it ships with the look, these overrides are emitted
for every enabled Appearance section, including the untouched defaults. The
skin also paints the app shell directly (YouTube sets a
literal background there), and gives the guide, the visible menu cards and the
rounded search pill the accent tints and borders described above. Positioning
wrappers (`tp-yt-iron-dropdown`, `ytd-popup-container`) and the search input
inside the pill stay transparent, because painting them would square off the
rounded card or the pill. Skin selectors skip `[data-yp-ui]` elements, so the
script's own fields (the Comments search pill, filter inputs, settings
controls) keep their own `--yp-accent-*` styling instead of receiving a second,
forced background.

`core/theme.js` supports a forced theme (`setForcedTheme`, read back with
`getForcedTheme`). `auto` clears it and follows YouTube through the existing
`MutationObserver`; a forced value commits `data-yp-theme` itself and still
emits `theme`, so every other consumer follows. Applying is guarded against
re-entry, because committing a forced theme emits synchronously into the same
listener. Listeners live in a `Set`, so `observeTheme` can be called more than
once and every returned disconnect removes only its own listener.

`settings-preview.js` draws the miniature: it derives the palette and writes
the same roles as `--yd-*` variables, so the preview and the real panel cannot
drift apart. `sampleId` links each control to a part of the board; the night
layers are mirrored there with the same `mix-blend-mode: multiply` stack.

### Night overlay

`appearance/night.js` is pure: `NIGHT_SCHEDULES`, `parseTime`, `nightActive`
(a `fixed` window may cross midnight and treats equal or invalid bounds as
off) and `nightLayers` (0–80 %; the dim is black, the blue-light layer a warm
amber capped at half the strength). `appearance/night-mode.js` turns them into
two fixed, `pointer-events: none` layers in `#yp-night-overlay`, with the
static rules in their own `#yp-night-style` sheet so the theme sheet stays
untouched.

The overlay is used instead of `filter: brightness()` on `<html>`: a filter
makes the root a containing block for fixed descendants, which would break the
masthead and the player. Fullscreen renders its element in the top layer,
above a normal fixed node, so the overlay is moved inside the fullscreen
element while it is active (never into a `<video>`, which cannot host
children). A scheduled window is re-evaluated on a one-minute timer and on
`visibilitychange`; `applyNight` starts and stops both, and `clearNight`
removes the overlay, the sheet, the timer and the listeners. Night mode is
gated by `appearance.enabled`, like the rest of the section.

## Player feature

State is keyed by video id (`getVideoData().video_id`, fallback to the URL's
`v` parameter). Per video, exactly once: apply speed, apply quality, restore
position, apply volume and loop. Quality preferences map to YouTube levels up
to `highres` (4320p / 8K); the level is applied once, verified after 2 s and
retried at most once. A manual speed change is never overwritten; changing
the speed setting re-applies it deliberately.

Volume is opt-in (`volumeEnabled`): the configured percentage is applied
unless `rememberVolume` finds a value saved from the user's last manual
change. The programmatic assignment records the applied value and suppresses
its own `volumechange`, so it never overwrites that memory; only a genuine
change writes the new value (at most every 500 ms). A pending save is
cancelled when the `<video>` element is swapped, so a stale default volume is
never persisted. `timeupdate` saves the resume position at most
every 5 s; entries expire after 90 days and are capped at 500. The PiP button
mirrors the browser's `enterpictureinpicture` /
`leavepictureinpicture` events. Disabling the feature removes the button,
unbinds hotkeys, and resets `playbackRate = 1` and `loop = false`.

Shortcuts are a keymap, not a list of `if`s. `player/keymap.js` owns the
action ids and their defaults (`Alt+KeyP` for PiP, `[` / `]` for speed, every
other action unbound), and stores one canonical chord per action in
`player.hotkeys`; `player.hotkeysEnabled` is the master switch.
`normalizeChord` uses `event.code` plus modifiers, so a binding follows the
physical key across layouts, and `resolveAction` returns the first action
whose chord matches. `conflicts` reports chords shared by two actions and the
settings section renders that warning live. `hotkeys.js` keeps the page
guards (repeat, Ctrl/⌘, typing targets, open settings or confirmation) and
calls `preventDefault()` only for a matched action; every action runs inside
a try/catch (`YP-1203`). The old boolean value is migrated once by
`migrateSettings`: `true` restores the shipped defaults, `false` keeps the
shortcuts enabled with nothing bound.

Player buttons share one mount helper. `player/buttons.js` inserts a
`.ytp-button` before YouTube's settings gear, marks it as our own UI and keeps
mounting idempotent, so a control-bar rebuild never duplicates it; PiP and the
screenshot button are built on it. `player/screenshot.js` draws the current
frame into a canvas at the video's intrinsic size and resolves a PNG blob —
no network involved. The file name comes from the video id and the rounded
position (`youtube-<id>-0105.png`), with every character the filesystem might
reject collapsed to `-`. The blob is either downloaded through an object URL
or written to the clipboard as a `ClipboardItem`; when the browser denies the
clipboard write the download runs instead, and when the canvas itself is
tainted (`drawImage` or `toBlob` throws, e.g. during an ad) one toast reports
it under `YP-1204`. The button is hidden while the player carries the
`ad-showing` / `ad-interrupting` classes: engine.js observes the player's class
list for that and re-attaches if YouTube swaps the element, because ads fire
no event of their own.

Extra control buttons are described once. `player/buttons-spec.js` lists each
button (id, settings field, class, icon, label and hint keys) and is kept free
of runtime imports, so the settings tab and the runtime can both read it
without a userscript manager; `player/settings.js` turns the list into one
switch per button and `player/extra-buttons.js` mounts the enabled ones through
the same helper. `player/actions.js` holds the seek, speed-step and
timestamped-link actions the keyboard shortcuts already used, so a button and
its shortcut can never disagree. The transcript button reads the shared
`core/transcript.js` parser; when the description's transcript panel is closed
it clicks YouTube's own "Show transcript" button and polls briefly for the
segments. Copy uses the TXT formatter from Comment Kit's export, which is what
makes the copied text and an exported `transcript.txt` identical; Shift-click
drives a hidden anchor through the same formatter. The stats button is
deliberately heuristic: the menu item has no stable class, so it is matched by
its localized label (the eight shipped languages plus English), the menu is
opened only when the item is not already in the DOM, and a player without the
item hides the button for that page instead of showing a dead control. A
failure in any button action is logged under `YP-1205` and never escapes the
click handler.

Picture filters are one generated stylesheet, `#yp-player-filter-style`.
`player/filters.js` is pure: a preset or the four custom sliders resolve to
`filterValues`, every number is clamped to its range and rounded, and
`filterCss` returns a complete `brightness() contrast() saturate()
hue-rotate()` chain or `''` (the option off, or the preset `normal` — writing
nothing leaves no trace). `player/filter-style.js` turns that into a single
rule whose selector is
`#movie_player:not(.ad-showing):not(.ad-interrupting) video.html5-main-video`:
it skips thumbnails and hover previews (separate `<video>` elements outside the
player), leaves the controls and captions alone (they are not inside the video)
and keeps ads unfiltered while the player carries an ad class. The sheet is
rewritten on every settings change and removes itself when the option is off;
the settings miniature applies the same `filterCss` to its screen, so the
example matches the video.

Viewing modes are decisions plus one attribute each. `player/theater.js` is
pure: `isWatchPage` gates everything to `/watch`, `shouldForceTheater` allows
exactly one size-button click per video (the engine latches the video id, so a
manual exit is never overridden and a new video gets a fresh attempt), and
`cinemaState` yields to fullscreen and, with `cinemaAuto`, to a paused video.
`player/cinema.js` owns `data-yp-cinema` on `ytd-watch-flexy` and the
play/pause/fullscreen listeners that re-evaluate it; the CSS in
`styles/player.css` fades `#secondary` and `#below`, so the player, controls
and captions stay untouched and nothing has to be measured or stacked.
`player/fit.js` owns `data-yp-fill` on `#movie_player`: the CSS pins the player
to the viewport, and because YouTube sizes its `<video>` from the player box it
measured, every toggle dispatches a `resize` so the layout recomputes. Fill
mode is deliberately not persisted: leaving the watch page, entering browser
fullscreen or disabling the option calls `resetFit`, which removes the
attribute and restores the normal layout.

## Shorts feature

The Shorts group in Interface exposes independent end-of-video and long-video rules
behind one opt-in switch. The engine binds to the video in the active reel on
scan and navigation. Both rules use one timer per item. Manual scrolling,
navigation and disabling the feature clear pending work. While auto-scroll
is enabled, the engine suppresses the active video's native loop so it can
receive `ended`, then restores the loop when releasing the video. For a
delayed advance after playback, it holds the video paused and mounts the replay button
from `countdown.js` and uses the same delay for the timer and the ring.
Replaying clears both and seeks the active video to the beginning.
An advance uses YouTube's next button. If the button is unavailable or the
same reel remains active after the click, the engine scrolls to the next reel.

## Dislikes feature

The Dislikes tab enables an anonymous request to Return YouTube Dislike for
the current video ID. The session cache holds up to 300 responses and expires
positive results after 24 hours. Missing results expire sooner. Navigation and
disabling the feature cancel obsolete requests, and HTTP 429 applies a client
cooldown. Watch pages display the estimate in YouTube's rating group, with an
optional ratio bar. Shorts display the estimate below the native dislike
control. The fallback inserts a read-only icon and count as a sibling of
the top-level Like item in the active action bar. When a compatible neighboring
action is present, the renderer recreates its presentation with an inert button
and a localized estimate label. Local CSS supplies the indicator while that
markup is unavailable.
Rates and counts are estimates from the service.

## Comments

The opt-in panel reads comments and transcripts rendered by
YouTube. Comment extraction normalizes records and can cache them per video
for 24 hours, keeping the ten most recently used videos so the stored payload
stays bounded. The panel filters the current source and paginates results
through `paginate`; **Results per page** 0 disables pagination and keeps every
result on one page, which is the default.
`filterComments` matches the search text against both the comment body and the
author name (`matchesText`), each field on its own so anchored patterns stay
meaningful, and the row highlights a name match like a text match. The separate
author field in Filters narrows by name only.

### Comment sources

`commentKit/sources.js` decides where records come from; the **Comment source**
setting (`auto`, `native` or `api`) picks between two adapters that expose the
same surface to `page.js`:

- `native` drives the page's own comment list through `createNativeSource`
  (a thin wrapper over `createCommentLoader`). Each load subscribes a
  `MutationObserver`; a relevant DOM change wakes the loader immediately
  instead of waiting for its 400 ms stall poll, and the poll remains the stall
  guard. The native section stays the source of `commentNodes`, and while it
  owns the list it also owns `comments` and the cache.
- `api` reads YouTube's comment API. `innertube.js` is the pure layer:
  `continuationToken` builds the initial `comments-section` continuation
  byte-for-byte (`{2: {2: videoId}, 3: 6, 6: {4: {4: videoId, 6: sort, 15: 2},
  8: 'comments-section'}}`, base64), `parsePage`/`parseReplies` pair
  `commentEntityPayload` with `commentSurfaceEntityPayload` through the view
  model's `commentKey`/`commentSurfaceKey` and normalize them with the same
  `normalizeComment` the DOM extractor uses. `innertube-source.js` is the
  network adapter: same-origin `fetch` to `/youtubei/v1/next` (no extra
  `@grant`/`@connect`), `hl` from `<html lang>`, an abortable cursor, a client
  version read from script text (re-read once and retried when the first call
  answers 400, so a build change mid-session cannot break the whole video), and
  a per-session reply-token map. The top-level cursor is session state too:
  **Load more** resumes after the last fetched page instead of downloading the
  feed from the start again. A load stops on a continuation it has already
  requested (a looping feed), on a page that adds neither a comment nor a
  reply token, and after 100 requests; a feed that returns no token is
  `exhausted`, so a later **Load more** reports the end instead of restarting
  from the top. `parseReplies` accepts the parent id that owns the token, with
  the dotted id prefix as the fallback for an id without a dot.

`auto` prefers the API on watch pages that are not live streams; channel and
post pages, live streams and an explicit `native` choice use the page list.
An API failure keeps every record already merged and switches the session to
native; two consecutive failures without a successful page lock that video's
session to native (`recordResult`), so a broken API cannot flicker between
sources. A successful page resets the count, and a manual **Load more** clears
the lock once so the user's chosen source gets another chance. A fallback
carries the interrupted target over to the page list, so the count the panel
already promised still arrives; an explicit `api` choice has nowhere to fall
back to, so it reports the stopped load instead of pretending it finished.
Only the active source writes the shared list: while the API feeds it, native
scans maintain `commentNodes` (for reply controls and translation) but never
replace `comments` or the cache. While the API owns the list, a reply is loaded
only through its token — the page's own reply control would feed rows the
panel never reads — so a record without a token shows its reported count with
no load button. Reply tokens live on the page session, not on a record, so the
cache format and `normalizeComment` are unchanged; a reply page's "show more"
token replaces its parent's token.

Comment avatars use HTTPS image URLs from YouTube's renderer or comment data.
The same URL can be retained in the local cache. Rows lazy-load the image
and fall back to the author's initial when it is unavailable.
Comment image attachments (the animated WebP GIFs YouTube renders as
`ytw-comment-image-attachment-view-model`) are extracted as `imageUrl` through
`youtubeCommentImageUrl`, which accepts only HTTPS URLs from YouTube image hosts
(`i.ytimg.com`, the `yt3.ggpht.com`/`yt3.googleusercontent.com` avatar hosts and
`lh3.googleusercontent.com`) with no credentials or port. A comment may have an
image and no text at all, so `normalizeComment` keeps it when either is present;
`hasGif` is true for it, which makes the **Has a GIF** filter and the shared
`commentImage` thumbnail apply on the panel rows, the player cards and the
seekbar previews. The thumbnail is a link to the full-size file and is also
carried in CSV, JSON and TXT exports.
Reply rows are associated with their enclosing comment thread and can be
expanded in Search and Timeline. Additional batches use YouTube's native
reply controls and continuation elements, or — when the API source owns the
list and holds that thread's reply token — the API's reply continuation.
While a batch is on its way the branch shows the list's shimmer placeholders.
Once a thread is fully expanded
with nothing left to request, the toggle shows the loaded reply count, because
YouTube's label can count replies that are no longer rendered.
Clickable comment and transcript timestamps seek through the native player.
`timestampSegments` splits a comment body into plain and timestamp runs, so
the row renders each time inline as an accent-tinted seek button in the same
text flow (search highlighting works on the plain runs); it keeps every
occurrence and skips URLs, out-of-range values and a time glued into a larger
token (`v0:05`, `1-0:05`, `+0:05`), while `parseTimestamps` still dedupes for
the timestamp index. The player cards render the same inline
times.
On watch pages, the Timeline tab groups comments by timestamp and can scroll
to the latest timestamp reached by playback. It attaches video listeners only
while the tab is active and rebinds them when YouTube replaces the video.
The Timeline uses the playback position independently of scrolling to decide
when to show upcoming comments. Manually revealed comments stay open while
the panel is open.

The Theme control writes `data-yp-theme` on the panel and on the player
overlays. Every `--yp-*` token is declared on `:root`; the dark and light
selectors in `tokens.css` also list `.yp-comment-kit[data-yp-theme]`, so the
panel picks the chosen palette whatever YouTube is using.

A Timeline rebuild (pagination, a node-map change, a reply finishing)
disposes the translation targets of the rows it replaces and restores
keyboard focus to the control at the same position. Both the Search and
Timeline views filter `isReply` records themselves when **Include replies** is
off, because the API source merges replies into one list whatever the setting
is.
The timed overlay and optional progress-bar heatmap share a timestamp index
while a watch video is active. `limitTimedIndex` orders and truncates each
same-timestamp run before any timed surface reads the index, so the Timeline,
the player cards and the seekbar previews agree on **Comments per timestamp**
and **Order within a timestamp** (two, most liked first, by default).
The overlay reads a configurable playback window ending at the current time
and renders cards with the shared avatar and like count.
Its rest opacity is stored in settings and raised to 1 while a card is hovered
or focused; with **Keep cards while hovering** on, a card under the pointer or
keyboard focus is left untouched by time updates and playback events until it
is released. Its **Show comments** switch gates the cards everywhere, while
**Hide cards in fullscreen** (off by default) removes them from fullscreen only;
**Minimum likes on cards** drops cards below that count from the overlay.
Like counts on every comment surface share one optional popularity accent:
`like-accent.js` maps a count against the most-liked loaded comment on a log
scale, and `ui.js` writes the 0–1 level into `--yp-ck-like-level` for the
shared stylesheet; zero-like comments stay neutral.
the fullscreen hide rule targets `#yp-comment-kit`, so the panel leaves
fullscreen without taking the player overlays that share its class. Fullscreen is recognised through the Fullscreen API, YouTube's own
`fullscreen` / `ytp-fullscreen` markers and a viewport that fills the screen
with no browser chrome (F11). The heatmap groups nearby timestamps according to the progress bar
width, capped by the configurable marker limit, and opens a shared preview with up to five comments for the active
marker. CSV, JSON and TXT exports are generated locally.

The panel measures the active player through a ResizeObserver while open.
A manual height and opening tab are saved with the feature settings.
Live streams keep both the opener and the panel off the page: YouTube renders
their discussion in chat, and the chat frame is also the signal that survives
SPA navigation, with the player's live marker and an endless media duration as
fallbacks.
The comment loader brings offscreen native continuations into the viewport
using an invisible CSS translation that preserves their layout position.
It measures progress from live comment nodes and removes the temporary
placement when the batch changes, loading stops, or the route changes.

## Comment filter

`features/commentFilter/` classifies a comment once and applies the result to
two surfaces. `rules.js` holds the built-in weighted rules — `field`
(`author`/`text`), `weight`, default `on` and `test(input)` — together with the
spam-TLD and exact-handle data. `detector.js` is the pure engine:
`cleanText` / `normalizeText` / `normalizeAuthor`, `compileCustomRule`, and
`createDetector(config)`, which sums the weights of the enabled built-in and
custom rules and filters at `threshold` (default 4). Its LRU cache is keyed by
privilege, raw author (the capitalization rule needs the preserved form) and
normalized text, so a late owner or verified badge reclassifies the comment.
`filter.js` is the module-level configured facade other features read
(`configureFilter`, `classifyComment`, `filterMode`, `visibleComments`,
`filteredCount`, `getFilterRevision`); `allow.js` is the only write path
(`allowAuthor`). `fields.js` derives the schema — one boolean per built-in rule
under `builtin` — from `rules.js`. `settings.js` and `preview.js` render the tab,
the live test box and the custom-rule editor; `native.js` marks YouTube's own
comments; `index.js` registers the feature at order 45 and resyncs on apply,
scan, navigation and a language change.

Scoring is `score = sum(weights of matching enabled rules)`; `filtered` means
`score >= threshold` unless the normalized author is in `allowAuthors` or
`exemptPrivileged` covers the owner/verified author. The score is preserved on
an exemption so the test box still explains it. The panel evaluates the same
result at render time through `filterMode` (`normal`, `hidden`, `blur`, `mark`),
so stored and cached comments are never rewritten; Search and Timeline share the
panel's transient `showFiltered` state, and a hidden parent takes its replies
with it. `commentKit/index.js` rescans on `settings:commentFilter` in a
microtask, after the filter feature's own apply has installed the new
configuration.

The native surface is scoped to the active `SEL.pageManager` and reads comments
through `core/comment-dom.js`: `findCommentSection` (falling back to a bare
`ytd-comments`, which also covers channel-post comments), `commentItems`,
`commentAuthor`, `commentText` and `isPrivilegedComment`. The shared selectors
live in `SEL` (`commentItem`, `commentAuthor`, `commentText`,
`commentAuthorBadge`) and are also used by `commentKit/extract.js`. Each scan
queries the live items and strips `yp-cf-*` state from nodes that no longer
match; a WeakMap keyed by revision, inputs and mode skips unchanged nodes, and a
filtered comment containing `document.activeElement` is not hidden until focus
leaves. Styles come from one generated stylesheet (`#yp-comment-filter-style`),
cleared when the feature or the surface is disabled. Rule evaluation is wrapped
per rule and a throwing rule is logged once (`YP-1701`) and treated as
non-matching.

## Translation

`features/translate/` decorates three surfaces — YouTube comments, the video
description and Comment Kit rows — with one shared controller. `controller.js`
owns the lifecycle: `createTarget({ key, text, anchor, buttonHost, hideRoot,
kind })` builds the button and inserts the result block. Targets are addressed
by a stable key (`lc:<id>`, `h:<hash>`, `desc:<videoId>`, `ck:<commentId>`) in a
session `Map`, so a YouTube re-render or a panel rebuild reopens the stored
translation instead of requesting it again. `stateFor(key)` keeps the LRU order
and prunes beyond `SESSION_LIMIT`; `disposeTargetsWithin(root)` and
`relabelTargets()` handle panel teardown and locale or display changes.

`native.js` scans every visible `ytd-comments` (so channel-post threads get
buttons too) and the description expander. It only adds nodes: the original
markup stays YouTube's, `hideRoot` is hidden with `data-yp-tr-original` in
replace mode, and `destroy()` removes everything it mounted. A comment's
button lives in `#action-menu`, the top-right container that holds the
three-dot menu, and CSS places it just left of the dots; older markup falls
back to the like / dislike / Reply row, resolved with separate
`querySelector` calls in priority order — `#action-buttons #toolbar`, then
`#toolbar`, then `#action-buttons` — because a selector list returns the first
node in document order and `#action-buttons` is the parent of the toolbar. If
YouTube re-renders the host, the next scan rebuilds the target and the session
restores the open translation. YouTube's own `.translate-button` is marked
with `data-yp-tr-native` and hidden by `translate.css`.

`comment-kit.js` is the bridge into the panel: `createKitTranslation` wraps
`createTarget` under the `ck:` prefix and returns `null` unless the feature,
the panel switch and the settings are all on. The row marks the control with
`yp-ck-translate-slot`, which `panel.css` keeps at the end of the action row
so it always sits beside the row's ⋮ menu. `commentKit/comment-row.js` stores
the target on `row.__ypTranslate` and releases it when a row is recycled;
`timed-view.js` and `page.js` release the rest when entries are rebuilt or the
panel is destroyed, so sessions outlive rows but nodes do not leak.

`api.js` is the only network path: language-filter check, cache lookup,
in-flight dedupe, `splitTextForTranslation` (paragraph → sentence → CJK
boundary, no character loss, `MAX_CHUNK_CHARS`, and never between the two
halves of a surrogate pair), provider dispatch, result
merge and `setCached`. `providers/registry.js` declares the six providers and
their credential schema; each client module maps the shared request to its
endpoint. `cache.js` persists into GM storage behind a soft 1.5 MB budget with
a sliding TTL (`cacheHours`, 0 turns it off) and `persistCacheNow` on
`pagehide`; `filters.js` applies the allow/block lists to the detected source
language (a block always wins); `languages.js` maps locale codes to provider
codes.

`settings.js` renders the Translation tab (provider fields rebuilt on provider
change and language chip editors); `settings-preview.js` is the live miniature
at the top of the tab. The
feature registers at order 50. `apply()` resets sessions only when the target
language, the provider or the language filters change (editing the current
provider's key does not), stops the automatic queue when leaving automatic
mode, and rescans the page. Automatic mode uses one `IntersectionObserver`;
`auto.js` owns the queue capped at `AUTO_MAX_INFLIGHT` (2) requests,
`AUTO_RETRY_MS` (60 s) before a failed target is retried, and the `queued` flag
`stopAuto()` clears. A target remembers the element it is observed on, so
`dispose()` unobserves it: the observer holds a strong reference to its
element, and a Comment Kit row recycled for another comment would otherwise
keep firing for the dead target.

## Verified selectors and platform facts

The 2026-11-26 live pass queried the selector catalog on YouTube home,
subscriptions, search, watch, Shorts and channel pages. The table records
observed variants. Other variants remain in the catalog for older layouts
and account-specific content. Repeat the checks when adding selectors
(see [DEVELOPMENT.md](DEVELOPMENT.md#verifying-a-selector-against-live-youtube)).

| Fact | Selector / API |
|---|---|
| App root | `ytd-app`, `#page-manager` |
| Guide row | `ytd-guide-entry-renderer` with `a#endpoint[href]`; desktop Shorts also appeared as `a#endpoint[title="Shorts"]` with no `href`, while the mini guide used `/shorts/` |
| Guide section | `ytd-guide-section-renderer` wraps the You and More from YouTube blocks; their links use `/feed/history`, `list=WL` / `list=LL`, `/premium`, `https://music.youtube.com`, `https://www.youtubekids.com` and `/feed/storefront` |
| Theme | `document.documentElement[dark]` |
| Shorts shelf | `grid-shelf-view-model:has(a[href^="/shorts/"])`, `ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts])` |
| Resume overlay | `yt-thumbnail-overlay-progress-bar-view-model` in the current subscriptions grid. `findWatched` also supports the earlier `ytd-thumbnail-overlay-resume-playback-renderer`. |
| Most relevant shelf | `ytd-rich-shelf-renderer #title` on subscriptions with Russian text `Самое актуальное`. `titles.js` recognizes matching titles in eight languages. |
| Rich grid | `ytd-browse[page-subtype="…"] ytd-rich-grid-renderer`, `--ytd-rich-grid-items-per-row` |
| Video cards | Roots: `ytd-rich-item-renderer`, `ytd-video-renderer`, `ytd-grid-video-renderer`, `ytd-compact-video-renderer`, `ytd-playlist-video-renderer`, `yt-lockup-view-model`. Thumbnails use `ytd-thumbnail` / `yt-thumbnail-view-model`; the hover preview appears as `ytd-video-preview`, `yt-video-preview`, `ytd-thumbnail-overlay-loading-preview-renderer`, `#inline-preview-player` and `.ytp-inline-preview-*`. |
| Watch page | `ytd-watch-metadata`, `#secondary-inner #related`, `yt-lockup-view-model` |
| Comments | `ytd-comments#comments`, `ytd-comment-thread-renderer`, `ytd-comment-view-model` and its author, content, vote, publishing and replies IDs |
| Comment filter | Catalog/fallback selectors the shared readers accept (not observed markup): `SEL.commentItem` `ytd-comment-view-model, ytd-comment-renderer`; `commentAuthor` `#author-text, #author-text a, #author-endpoint`; `commentText` `#content-text, #comment-content`; `commentAuthorBadge` `ytd-author-comment-badge-renderer`; channel posts through the bare `ytd-comments` fallback |
| Transcript entry point | `ytd-video-description-transcript-section-renderer button` in expanded watch metadata |
| Live chat container | `#chat-container` on Watch pages |
| Live stream | `ytd-live-chat-frame#chat`, `ytd-watch-flexy[live-chat-present]`, `#movie_player.ytp-live` |
| Shorts playback | `ytd-shorts`, `#shorts-player video`, `#navigation-button-down button`. The mounted player identified the active reel in both `ytd-reel-video-renderer` and `ytd-reel-video-renderer-cow` layouts. |
| Ratings | Watch metadata contained `like-button-view-model` and `dislike-button-view-model` inside a segmented control. Shorts used `reel-action-bar-view-model` with a native Like button. |
| Player | `#movie_player`, `getVideoData`, `getPlaybackQuality`, `setPlaybackQualityRange`, `seekTo`, `setPlaybackRate`, `getDuration` |
| Quality levels | `highres` (4320p / 8K), `hd2160` (2160p / 4K), `hd1440`, `hd1080`, `hd720`, `large`, `medium`, `small`, `tiny` |
| Navigation | `yt-navigate-finish`, `yt-page-data-updated`, `yt-player-updated` |

YouTube keeps previously visited pages in the DOM. Hiding is CSS-only and
harmless there; JS `find` passes are scoped to the active `#page-manager`.

## Logging and diagnostics

`core/logger.js` is a session-only store: a level gate, a circular buffer, a
safe snapshot/redaction pass, dedupe and microtask subscribers. It imports no
DOM, storage or bus module, so it is safe at document-start and in Node.
`core/debug.js` remains the public facade (`logError`, `logWarn`, `logInfo`,
`logDebug`), so no feature call site changed. `core/http-log.js` is the pure
HTTP breadcrumb helper shared by `core/http.js` and the InnerTube `fetch` path.

Levels are `off`, `error`, `warn`, `info`, `debug`; the default is `warn`,
which preserves the old console behavior. A level gates **new** entries only;
entries already captured stay until cleared or pushed out. The buffer holds
1 000 entries by default (100–5 000) and is lost on reload — no storage key is
added.

Breadcrumbs reuse the existing bus plus three small core hooks:

| Source | Level | Area |
|---|---|---|
| Script start (once) | info | `boot` |
| SPA navigation | info | `navigation` |
| Settings change (400 ms per section) | info | `settings` |
| Feature `init` / `apply` and `scan` | info / debug | `features` |
| HTTP completed / failed | debug / info | `http` |
| Theme flipped | info | `theme` |
| Panel opened/closed, script button click | info / debug | `ui` |
| DOM scan (5 s throttle) | debug | `scan` |

Error entries take their area from the `YP-####` code range (1000s `core`,
1100s `interface`, 1200s `player`, 1301 `layout`, 1302 `cards`, 1400s
`shorts`, 1500s `dislikes`, 1600s `commentKit`, 1700s `commentFilter`, 1800s
`translate`).

Privacy: the logger drops request/response bodies, headers, cookies and
authorization fields at every depth; redacts credential-like keys by name;
strips URL tracking parameters; and truncates and bounds every value. Comment
text, author names, allowlists and translation source text are never logged.

The **Logging** tab (`features/logging/`) shows the live tail with level and
area filters, search, pause/follow, per-level counters, session context
(version, redacted URL, locale, manager from `GM_info`), expandable details and
stacks, copy filtered / copy all, text and JSON downloads, and Clear. It
renders at most 300 rows; exports always cover the full buffer. Custom settings
tabs may return `{ root, onShow, dispose }`, which the renderer and panel pass
through so the Logs tab can subscribe and clean up. The page reads `GM_info`
(declared as its own grant) only for the session context's manager and version;
when the manager does not expose it, those fields fall back to `unknown`.

Both legacy verbose spellings (`localStorage.yp_debug = '1'` and
`window.__YP_DEBUG__ = true`) still force `logInfo`/`logDebug` to the console.
The flag never bypasses the capture level, and the explicit `console: false`
switch still wins.

## Error codes

| Code | Meaning |
|---|---|
| `YP-1001` | bus listener threw |
| `YP-1002` | settings persist failed |
| `YP-1003` | settings import failed |
| `YP-1004` | settings download failed to start |
| `YP-1010` | feature hook threw |
| `YP-1101` | interface rule threw while previewing |
| `YP-1201` | player apply failed |
| `YP-1202` | position storage failed |
| `YP-1203` | a player shortcut action threw |
| `YP-1204` | a screenshot capture or save failed |
| `YP-1205` | an extra player button action (transcript, stats) failed |
| `YP-1301` | layout render failed |
| `YP-1302` | video card render failed |
| `YP-1401` | Shorts auto-scroll failed |
| `YP-1501` | dislike count request failed |
| `YP-1502` | dislike count rendering failed |
| `YP-1601` | Comments feature could not read page content |
| `YP-1602` | Comments cache operation failed |
| `YP-1603` | Comments panel could not render |
| `YP-1701` | a comment-filter rule threw while classifying |
| `YP-1801` | translation provider request failed |
| `YP-1802` | translation cache read/write failed |
| `YP-1803` | translation UI injection failed |
| `YP-1901` | feed sorting failed |
| `YP-1902` | feed filter pass failed |
| `YP-2001` | playlist filter pass failed |
| `YP-2002` | playlist removal through the native menu failed |
| `YP-2003` | playlist folders in the guide failed to render |
| `YP-2101` | reading the channel list or starting the subscription download failed |
| `YP-2102` | loading channel activity feeds failed |
| `YP-2103` | a native unsubscribe through YouTube's menu failed |
| `YP-2104` | a new-upload notification check or notification failed |
| `YP-2201` | the subscription-group filter pass failed |

Verbose traces: `localStorage.setItem('yp_debug', '1')` or
`window.__YP_DEBUG__ = true`. Both only force `logInfo`/`logDebug` to the
browser console; the Logs tab level still decides what is captured.

## Artifacts

`youtube-plus.user.js`, `youtube-plus.user.min.js` and
`youtube-plus.meta.js` are generated by `npm run build` (a readable
`vite build`, then `vite build --mode min` → `dist/`, then copied to the
repository root) and committed. The readable build is the one published to
Greasy Fork; `youtube-plus.user.min.js` is an optional smaller install and
updates itself from its own raw URL. `npm run verify:artifacts` proves the
root files match `dist/` and keeps the readable build unminified.
