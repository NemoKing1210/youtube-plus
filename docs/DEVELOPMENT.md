# Development

## Requirements

- Node.js `>= 20` (`.nvmrc` pins 22 for CI)
- A userscript manager for live testing (Tampermonkey, Violentmonkey or
  ScriptCat)

## Commands

```bash
npm install
npm run dev          # Vite serve; install the generated dev script (prefix "dev:")
npm test             # node:test unit tests
npm run build        # readable + minified builds → dist/ and the repository root
npm run check:i18n   # missing / unused locale keys
npm run verify:artifacts
npm run ci           # check:i18n + build + verify:artifacts
```

`npm run build` runs Vite twice: the first pass writes the readable
`youtube-plus.user.js` (the artifact published to Greasy Fork), the second
writes `youtube-plus.user.min.js`. Keep the readable build unminified; Greasy
Fork rejects minified code.

## Local harness

The git-ignored `dev/harness/` serves a mock YouTube page and the built
userscript, so interface and layout rules can be checked without live
YouTube. Build first, then start the server in a second terminal:

```bash
npm run build
node dev/harness/serve.mjs   # http://localhost:5179 (PORT=<n> overrides)
```

`serve.mjs` answers `/`, `/watch`, `/results`, `/feed/subscriptions`,
`/@channel` and any path carrying `?page=`. The page script picks a fixture
template from `?page=` — `home`, `subscriptions`, `search`, `channel` or
`watch` (the default) — and inserts it into `#page-manager` before the
userscript boots. The existing shim flags keep working: `?corrupt=1`,
`?positions=<seconds>`, `?late-guide=1`, `?theme=light`, `?live=1` and
`?delay-meta=1`. `?shelf=<text>` replaces the subscriptions "Most relevant"
title (use `?page=subscriptions&shelf=Самое%20актуальное` for the Russian
case).

Manual checklist:

Open settings from the **YouTube Plus** row in the expanded guide, or from the
gear in the masthead's top-right cluster. Check both entrances in both themes,
and activate each with a mouse, Enter and Space; the gear should sit beside the
native top-right controls and follow their 40 px round target. Replace the
guide or load it late with `?late-guide=1` and verify only one guide button
renders. Open and close the panel from each entrance and confirm
`aria-expanded` flips on both. Toggle the guide button in **Interface →
Sidebar** and the shortcut hint in **General**.

For settings, open the panel from the guide row, the masthead gear and with
`Ctrl+M`; all toggle it. Confirm the rail slides in from the right and the page
shifts instead of being covered: the page keeps its left edge, still scrolls
underneath, and there is no scrim. Check both themes. At 1600×900 and 1280×800
the page keeps at least 800 px until the window is too narrow for that.
Narrow the window below 720 px with the panel open: it must fill the width, keep
the icon-only tab strip, hide the drag handle and leave no page padding or
border on its left edge; widen it again and the remembered width returns.

With a watch page open, toggle **Interface → Watch → Comments** and confirm
comments disappear immediately; press **Cancel** and confirm they return.
Repeat, then **Save**, reload, and confirm they stay hidden. Do the same for a
Layout column count (the generated stylesheet changes live), a Video card
option, player **Loop** (`video.loop`), Shorts, Dislikes and a Comment Kit
option. While a preview
differs from the saved settings, open **Backup** and confirm the exported JSON
contains the saved value, not the draft; the "Preview not saved" chip is
visible only while dirty.

Use arrow keys and Home/End on the tab rail. Open a page group with Enter or
Space, then search for a control in a closed group and verify it opens and
focuses the control. Disable element hiding and confirm Layout, Video cards and
Shorts can still be configured. Toggle conditional controls, then confirm Reset previews
the defaults and Save persists them.

Point at rows in every tab — including Backup, About, the nested groups and
the page-specific Interface blocks — and confirm each shows the same soft
accent wash, fading in and out without moving the row. The row a live preview
explains stays lit while its control is hovered or focused.

In **Interface → Header**, confirm the miniature follows the masthead order
(menu, logo, country on the left; search, voice and AI in the middle; Create,
notifications and avatar on the right). Toggle each rule on live YouTube and
confirm only that element disappears; the Create switch must not hide the
signed-out Sign in button. The three cluster masters show a mixed state when
only some of their switches are on. Repeat in light and dark, and at the
narrowest rail width where the miniature still fits on one row.

In **Interface → Video card**, confirm the miniature follows every switch:
avatar, metadata, truncated titles and the hover preview each disappear or
change in the example, and the watched styles draw a check, a dark thumbnail,
a faded card or a black-and-white card. Set a strength and confirm the fade and
dim amount change. On live YouTube, check a card with a resume bar on Home,
search and the watch sidebar; scroll, navigate and confirm the mark follows
re-rendered cards. Hover a marked card and confirm fade and grayscale restore.
Repeat with the Layout grid disabled, and with reduced motion enabled.

In **Appearance**, confirm the panel looks unchanged on the defaults, then
pick each theme and confirm the panel follows without changing YouTube. Choose
each accent preset and a hex value and confirm buttons, switches and badges
recolour; check that inputs, tonal and ghost buttons, the settings sidebar and
dropdown menus take soft tints and borders of the accent. Set the background to
tint, then a light custom colour, and confirm text, borders and controls stay
readable, native selects match the light surface, and the miniature agrees with
the panel. Try each font, a custom family, glass and reduced motion. With the
section on, confirm YouTube itself on Home, a watch page and search follows the
palette and that the guide and the popup menus are tinted too; there is no
separate skin switch. Disable the feature and confirm `#yp-appearance-style`
and every appearance `data-yp-*` attribute are gone and YouTube looks stock
again.

In **Interface → Sidebar**, confirm the groups follow the real guide (Top of
the guide, You, Explore, More from YouTube, Footer) and that a group master
hides the whole block while each entry keeps its own switch; an edited group
shows the mixed state. Scroll a group and confirm its miniature stays pinned
at the top of the card (the Sidebar miniature keeps its own scroll). Close and
open a group and confirm the body animates and the chevron turns, that the
open section carries a primary outline and accent edge without a different
background, and that opening a second group closes the first. Repeat with
reduced motion enabled and confirm both are instant.

Resize the rail by dragging its left edge and with Left/Right/Home/End: widths
340, 640 and 800, windows 1024, 1280, 1366 and 1920. Confirm the width survives
a reload, the rail switches to icons below 400 px, and the page never scrolls
horizontally. Open and close rapidly and confirm only one rail exists.
Switch tabs, close the panel and reopen it from the gear, the guide row and
`Ctrl+M`, then reload: it returns to the tab you used last. Open it from the
Comments panel and confirm it jumps to the Comments tab even when another tab
was remembered.
Navigate with the SPA (home, search, a video, Shorts) while the panel is open
and confirm it stays and the page stays shifted. On live YouTube with audio
muted, check watch (default and theater), home and search: the masthead, the
video, the details and the related column all have to end left of the rail,
with no content under it. Also check a miniplayer, a toast, and the Comments
panel in fixed mode — they sit left of the rail.

In Backup, download the JSON, change and save a setting, then select the
downloaded file with **Import from file**. Confirm the original setting returns
immediately. Cancel the picker and try an invalid JSON file to confirm the
saved settings stay intact. At narrow widths, verify the file and text actions
can wrap inside their cards.

With the system motion preference set to its default, check section
transitions, search results and reset confirmation. Switch tabs quickly
while scrolling a long section. Then enable reduced motion and repeat to
check that the new effects are skipped and visibility stays correct.

1. `?page=home`: Shorts are hidden by default (Shorts shelf, Shorts rich items).
   Posts, live, upcoming, watched, mixes and chips are hidden by their own
   switches (`data-fixture="home-*"` marks each target).
2. `?page=subscriptions`: "Most relevant" is hidden; it stays hidden with the
   UI language set to Russian when the title is `Самое актуальное` (`?shelf=`).
3. `?page=search`: shelves (`ytd-shelf-renderer`,
   `ytd-horizontal-card-list-renderer`), Shorts, watched, live and upcoming
   results hide.
4. `?page=channel`: Shorts tab and Shorts shelf, posts, trailer, live and
   upcoming items hide.
5. `?page=watch`: playlist panel, description, actions, transcript and the
   player pause overlay hide.
6. Layout: pick 1/2/3/4/6/auto columns in the Home group and inspect
   `--ytd-rich-grid-items-per-row` (and, for `auto`,
   `--ytd-rich-grid-content-max-width`) on `ytd-rich-grid-renderer` in
   DevTools; resize to 360/768/1280/1920/3440 px and confirm auto columns
   follow. With the default `targetWidth` 320 and item gap 8 the harness
   yields auto columns of about 1 / 2 / 3 / 5 / 8 at those widths.
7. Video cards: on a fixture with cards that carry a resume overlay, switch
   the avatar, metadata, title, hover-preview and watched options and inspect
   `#yp-cards-style` in DevTools. Exercise every watched style (badge, dim,
   fade, grayscale), the 15 and 90 strength bounds, and confirm the rules
   target every `CARD_ROOTS` entry. With the Layout grid off, the stylesheet
   must still apply. Import an old backup containing `layout.compact` and
   confirm the matching switches migrate into the Video card block once.
8. Custom selectors: enable them, add `.mock-target` (watch fixture) and
   confirm it hides; `body { display:none }` must be ignored because of the
   `{`/`}`/`;` check. Confirm a pasted 301-character selector and a 51st entry
   are dropped, and that duplicates are stored once. The limits and rejected
   characters (`{ } ; @`, newline, backslash, `/*`, `*/`) live in
   `src/features/interface/custom.js`; invalid input must never break the
   stylesheet or the settings panel.
9. Volume/loop: enable the volume setting and confirm `video.volume` matches
   the configured percentage. With **Remember volume** on, a volume set by
   hand is restored on the next video (the configured percentage applies
   until then); with memory off the configured percentage always applies.
   Enable loop and confirm `video.loop === true`.
10. Save/reload: settings survive a reload; open with `?corrupt=1` and confirm
   the old/invalid blob does not crash the script.
11. Open `?page=shorts` and enable Shorts in Settings. Use the three
    reels to verify advance on end, the 0 and 2 second delays, and a duration
    limit between the short and long fixture. During a delay, scroll manually
    or use an arrow key and confirm no extra advance. Test pausing a long
    item, raising the duration limit and disabling the feature mid-wait.
12. Enable Dislikes and change the count format, tooltip and ratio
    bar settings. Check the count on watch and Shorts, in both themes. With
    the harness response stub, use `?votes-status=404` and `?votes-status=429`
    on a watch page with a valid `v`. Use `?votes-network-error=1` for a
    simulated offline request.
    Check that the existing controls stay available when no count is shown.
    The harness substitutes a local response for the real API. Use live
    YouTube to verify the userscript manager's actual request.
13. Enable Comments and open the panel on the watch and channel
    fixtures. Test searching, filtering, replies, pagination, seeking, the
    heatmap, transcript tab, and CSV/JSON/TXT export. Use
    `?comments=1000` to exercise a long comment list. Reload in the
    same tab to check open-state and cache restoration. Repeat at 360 px and
    in both themes using only the keyboard, including the focus order and
    announced result count.
14. Appearance: inspect `#yp-appearance-style` and the `<html>` attributes
    (`data-yp-theme`, `data-yp-skin`, `data-yp-glass`, `data-yp-font`,
    `data-yp-scheme`). With the defaults the sheet holds only the skin — the
    `--yt-spec-*` and `--yt-sys-color-baseline--*` overrides — plus the page
    canvas rules, and no `--yp-*` role; an accent writes only the primary,
    accent and brand roles; a custom background adds the surface, text, border
    and layer roles plus a `color-scheme` rule. Disable the section and confirm
    the skin rules disappear and the page is stock again. Repeat with reduced
    motion and with the panel closed.

## Boot timing and flicker

The build metadata declares `@run-at document-start`. The manager must honour
it (Tampermonkey, Violentmonkey and ScriptCat do); a manager that injects at
`document-idle` will show the content this script hides for a frame before the
stylesheets apply. `src/main.js` boots immediately when
`document.documentElement` already exists and otherwise falls back to
`whenReady` (`DOMContentLoaded`). The generated stylesheet injector behaves the
same way: it appends to `document.head || document.documentElement` when one
exists and otherwise defers the append to `DOMContentLoaded`. Nothing in boot
needs `<body>`, so both paths are safe, and the `data-yp-root` guard makes
boot idempotent.

To check for flicker, build the script, install it and open
`www.youtube.com` with DevTools Network throttling set to **Slow 4G**. Hidden
blocks must not paint before the styles apply, the console must stay clean with
`localStorage.setItem('yp_debug', '1')`, and navigation, the player and the
settings panel must still work. This is a manual step: it needs a live
browser with a userscript manager and cannot run in CI.

## Debugging

- `localStorage.setItem('yp_debug', '1')` enables `logInfo` traces.
- Errors print as `YouTube Plus YP-#### message`; grep the code to find the
  throw site (table in [ARCHITECTURE.md](ARCHITECTURE.md#error-codes)).
- Our DOM carries `data-yp-ui`; the settings panel root is
  `#yp-settings-root`; the interface stylesheet is `#yp-interface-style`.

## Screenshots in the README

`docs/screenshots/` holds the pictures in the README's **Screenshots**
section. They are captured from the real site, never from a mock or a redesign:

```bash
npm run build
node scripts/capture-screenshots.mjs            # every capture
node scripts/capture-screenshots.mjs --only cards,comments
node scripts/capture-screenshots.mjs --headed   # watch each capture
```

The script starts headless Chrome, injects `dist/youtube-plus.user.js` and a
`GM_*` shim into `www.youtube.com` at `document-start`, seeds the script's
storage through the `yp-seed` query parameter before boot, and writes the PNGs
straight into `docs/screenshots/`. Every capture runs muted, in the dark theme
(set through YouTube's own `PREF` cookie) and signed out, with the sign-in
promos dismissed. The captures also run with the English interface
(`hl=en`), so the menu labels they click stay stable. `--headed` is the fastest
way to find a selector that moved.

Every capture but one runs with the plain defaults, in YouTube's dark theme.
The watch-page capture alone turns Appearance on with the green preset (accent
`#2ba640`, a custom `#123a22` canvas), so that one picture shows the script
repainting YouTube itself while the rest show the features beside the normal
page. It also turns YouTube's **Ambient mode** off through the player's own
settings menu first: its blurred backdrop spreads the video's colours across
the page and reads as a dark band under any theme.

The set is deliberately small — one capture per feature area the README sells
first: the settings rail, a watch page, the video-card grid, the Comments
panel and the dislike estimate. When a capture stops matching the page, fix the
selector in the script and rerun it rather than editing the PNG.

## Verifying a selector against live YouTube

YouTube's markup changes often. Before adding a selector, confirm it in the
page console:

```js
// Theme
document.documentElement.hasAttribute('dark');

// Structure
[...document.querySelectorAll('ytd-guide-entry-renderer a')].map(a => [a.title, a.getAttribute('href')]);
document.querySelectorAll('grid-shelf-view-model:has(ytm-shorts-lockup-view-model)').length;
document.querySelectorAll('#secondary-inner #related yt-lockup-view-model').length;
document.querySelectorAll('ytd-comments#comments').length;

// Player
const p = document.getElementById('movie_player');
p.getVideoData();
p.getPlaybackQuality();
p.getAvailableQualityLevels();
```

Then paste the selector into `SEL` (`src/core/constants.js`) or the rule list
(`src/features/interface/rules.js`) and add its label to all locales.

## Testing rules

Unit tests cover pure logic (schema normalization, stylesheet generation,
speed/quality/position math, search, i18n). DOM behavior is verified by one
manual pass with the built script on `www.youtube.com`:

1. The guide row appears once and toggles the panel.
2. Shorts shelves and the Shorts entry are hidden; toggles persist.
3. Speed, quality, resume, PiP and hotkeys behave as configured.
4. No uncaught console errors, including with `yp_debug` on.
5. On live Shorts, repeat checks with 0, 2 and 10 second delays and a known
   Short longer than the limit. Test the native next button, manual navigation
   and disabling while a timer is pending.
6. On live watch and Shorts pages, enable Dislikes and inspect requests to
   `returnyoutubedislikeapi.com`. Confirm one request per uncached video ID,
   no requests with the feature disabled, no stale counts after navigation and
   the native rating controls still working. Check the layout in both themes.
7. On a watch page with a long thread, verify that the Comments panel picks up native
   replies after they are opened and adds results after scrolling to load
   more. Open a native transcript with multiple languages and check the panel
   follows the selected language. Disable the feature mid-playback
   and confirm the panel, overlay and heatmap are removed. Check exported CSV
   in Excel and LibreOffice with non-Latin text.
8. On a watch page in a language other than the interface, enable Translation
   and check the button sits next to a comment's three-dot menu and under
   the description. Translate both surfaces and a Comment Kit row; confirm the
   result, **Hide translation**, copy and that the source returns. Switch **Show
   translation** to **Instead of the original** and confirm the original is
   hidden, not removed, and comes back with **Show original**. Reload and
   scroll away and back: the stored translation reopens without a new request,
   including at the same place after a panel rebuild. Run **Automatically**
   with a throttled network and confirm at most two requests at a time. Check
   both themes, a 360 px wide window and the panel in a channel's Community
   tab when it is available. Provider failures must stay inline, and **Hide
   error messages** must silence them. Then disable the feature and confirm
   every button, block and hidden original is gone.
