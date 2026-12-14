# YouTube Plus

<!-- yp:readme -->
<p align="center">

<img src="https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/site/src/assets/favicon.svg" width="72" height="72" alt="YouTube Plus">

</p>

<p align="center">

[![CI](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml/badge.svg)](https://github.com/NemoKing1210/youtube-plus/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/website-nemoking1210.github.io-1f6feb?style=for-the-badge&labelColor=0d1117)](https://nemoking1210.github.io/youtube-plus/)
[![Install userscript](https://img.shields.io/badge/Install-userscript-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/LICENSE)
[![Version](https://img.shields.io/badge/version-0.69.0-green?style=for-the-badge)](https://github.com/NemoKing1210/youtube-plus/blob/main/CHANGELOG.md)

</p>

<p align="center">

**English** · [Русский](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ru.md) · [中文](https://github.com/NemoKing1210/youtube-plus/blob/main/README.zh.md) · [Español](https://github.com/NemoKing1210/youtube-plus/blob/main/README.es.md) · [Português](https://github.com/NemoKing1210/youtube-plus/blob/main/README.pt.md) · [Deutsch](https://github.com/NemoKing1210/youtube-plus/blob/main/README.de.md) · [Français](https://github.com/NemoKing1210/youtube-plus/blob/main/README.fr.md) · [日本語](https://github.com/NemoKing1210/youtube-plus/blob/main/README.ja.md)

</p>
<!-- /yp:readme -->

A userscript for [YouTube](https://www.youtube.com) that removes clutter from
the interface and adds a few player improvements — configured from a settings
panel that docks on the right and shows every change on the page as you make
it.

> **Status:** `0.69.0`. Interface clean-up with live preview and a page
> miniature per group, layout and video-card controls, Appearance that repaints
> YouTube itself, player tools and shortcuts, Shorts auto-scroll, dislike
> estimates, a Comments panel with a spam filter and translation, eight
> interface languages, and a session-only diagnostic log with breadcrumbs.

> The script's `@updateURL` / `@downloadURL` point at GitHub `main` — the raw
> install URL below is always the newest build.

## Quick install

1. Install a userscript manager ([Tampermonkey](https://www.tampermonkey.net/),
   [Violentmonkey](https://violentmonkey.github.io/) or
   [ScriptCat](https://scriptcat.org/) recommended).
2. Install from GitHub (raw URL below).

**Install URL (GitHub — newest):**

```
https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js
```

[![Install](https://img.shields.io/badge/Install-GitHub_raw-1f6feb?style=for-the-badge&labelColor=0d1117)](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js)

### Install from URL (dashboard)

| Manager | Path |
|---------|------|
| Tampermonkey | Dashboard → **Utilities** → **Install from URL** |
| Violentmonkey | Dashboard → **+** → **Install from URL** |
| ScriptCat | **Install from URL** with the raw URL |

### Manual install

1. Open the built [`youtube-plus.user.js`](https://github.com/NemoKing1210/youtube-plus/blob/main/youtube-plus.user.js) in this repository (or run `npm run build` after cloning).
2. Copy the entire file contents.
3. In your userscript manager, create a new script and paste the code.
4. Save and enable the script.

Open the settings from the **YouTube Plus** gear in the masthead, from the
**YouTube Plus** row in YouTube's left guide, from the userscript manager's
menu command, or with `Ctrl+M`.

## Updates

Supported userscript managers update the script automatically from the raw
GitHub file through its `@updateURL` / `@downloadURL` metadata — there is
nothing to reinstall. Every release and its date is recorded in
[CHANGELOG.md](CHANGELOG.md), and the **Updates** tab in the settings lists the
highlights of each release.

Release steps for maintainers: see [AGENTS.md § Releases](AGENTS.md#releases).

## Screenshots

The real userscript running on live YouTube pages.

![Settings panel with the Interface page open](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/settings-panel.png)

**Settings** — one docked rail for every option, previewing each change on the page as you make it.

| | |
|---|---|
| ![A video page repainted in a green appearance theme](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/watch-page.png)<br>**Video page** — Appearance repaints YouTube itself in your theme, accent and background; here the whole page runs in a green theme | ![A channel grid with watched badges and watch dates](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/cards.png)<br>**Video cards** — your own grid columns, and a check badge with the watch date on every finished video |
| ![Comments panel with search, filters and timestamps](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/comments.png)<br>**Comments** — load up to 1,000 comments, then search, filter, jump by timestamp and translate in place | ![The dislike count and rating bar under a video](https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/docs/screenshots/dislikes.png)<br>**Dislikes** — an opt-in estimate from Return YouTube Dislike, shown beside the like count with a ratio bar |

## Features

### Notifications

In **General → Notifications**, choose left, center or right along the top
or bottom edge. The default is **Bottom center**. Each notification has a
status icon, title, message and close button. Set the duration to `0` to keep
notifications visible until dismissed. Animations follow the system's
reduced-motion preference.

### Interface

Open a group in **Settings → Interface** to choose which elements to hide.
Changes preview on the page as you make them; **Save** keeps them and
**Cancel** restores the saved settings.

- **Header**: the top bar on every page. Hide the menu button, YouTube logo,
  country code, search box, voice search, AI assistant button, Create,
  notifications or your profile picture. The left side, search area and right
  side each have a master switch that hides the whole cluster.
- **Sidebar**: the guide in its real order — **Top of the guide** (Home,
  Shorts, Subscriptions), **You** (History, Playlists, Watch later, Liked
  videos, Downloads), **Explore**, **More from YouTube** (YouTube Premium,
  YouTube Music, YouTube Kids, Store) and **Footer**. Each group has a master
  switch that hides the whole block, and every entry keeps its own switch.
  The YouTube Plus guide row has its own toggle.
- **Home**: Shorts shelves and Shorts cards (on by default; this rule is
  global, so it also hides Shorts results in Search), posts, live, upcoming,
  watched videos, mixes and the filter chips.
- **Subscriptions**: the "Most relevant" shelf (experimental), watched
  videos, live, upcoming and mixes.
- **Search**: shelves, watched videos, live and upcoming results.
- **Watch**: related videos, comments, live chat, merch and products, the
  playlist panel, description, actions, transcript, end-screen suggestions,
  info cards and the pause overlay.
- **Watch columns**: put the secondary column (suggestions, chat, playlist)
  before the player and comments. Off by default.
- **Watch quick toggles**: optional buttons next to the like buttons, or under
  the video title, that show or hide the comments and the suggestions column
  without opening Settings. Off by default.
- **Skip hidden loading**: while a block is hidden, also hide YouTube's
  continuation marker so scrolling cannot request its next page. Measured on
  the watch page, hiding both blocks removed every `/next` request; the first
  suggestions page ships inside the watch document and cannot be saved.
- **Channel**: the Shorts tab (experimental), posts, the trailer and live or
  upcoming items.

Hover a switch to isolate its effect: the rule is lifted and its targets are
outlined on the page. With live preview, every edit is already visible. Each
group also opens with a miniature of the page part it changes: elements hidden
by an enabled rule are ghosted, and hovering a switch outlines them in the
example. The miniature stays pinned to the top of its group while its switches
scroll, and collapsible groups animate open and closed while opening one
closes the one you had open; the expanded group is marked by an accent outline
while its background stays the same (reduced motion turns the animation off).
Every hiding rule carries a one-line description, and each sidebar group can
be hidden at once or entry by entry.

#### Layout

- **Columns per page** for Home, Subscriptions and Channel: `auto`, or a fixed
  1–8 columns. `auto` picks 1–8 columns from the available width and follows
  window resizes. Set the column count in each page's group.
- **Thumbnail width** for `auto` mode (160–640 px, default 320 px), the
  grid **gutter** (0–64 px) and the **item gap** (0–32 px). `auto` fits the
  cards to the target width instead of stretching them to fill the row.

Use **Interface → Layout** for the shared grid. The layout has its own switch,
independent of the element hiding switch.

#### Video cards

Use **Interface → Video card** for how every video card looks, wherever it
appears (Home, search, subscriptions, the watch sidebar). It has its own
switch, so it works with the grid on or off:

- **Hide channel avatars**, hide the view/date **metadata**, or show video
  **titles in full** instead of truncating them.
- **Hover preview**: **Allow** keeps YouTube's preview as it is, **Play
  muted** keeps the moving preview but makes it silent (the main player is
  never touched), and **Hide** removes it while the thumbnail stays clickable.
- **Thumbnail chrome** (its own group): hide the **“…” action button**, hide
  the **hover buttons** (Watch later, Add to queue), use **square corners**,
  **blur every thumbnail** by 0–20 px, and replace **animated thumbnails** with
  their still image (experimental — YouTube swaps the source in place, so the
  switch reacts to that swap).
- **Watched videos**: YouTube's resume marker (a partially played video) gets
  a check **badge**, a **dimmed** thumbnail, a **faded** card, a
  **black-and-white** card, a **blurred** thumbnail with its own radius
  (1–24 px), or the card is **collapsed to a labelled strip** or **hidden**
  entirely. Dimming and fading take a strength from 15% to 90%; hover and
  keyboard focus restore the card, including the blur and the strip. Hiding
  uses `display: none`, so on the home grid the collapsed slot stays empty;
  the strip is the recommended option for a tidier feed. Unplayed videos are
  never marked, because YouTube exposes no reliable "fully watched" flag.
- **Remember finished videos** (opt-in): YouTube only marks a video you
  stopped halfway, so a video watched to the end is never marked. With this
  on, the script keeps a list of finished videos on this device — written when
  a video ends or reaches 90% — and the same badge/dim/fade/grayscale/blur/
  collapse/hide styles and the **Hide watched** rules apply to it too.
  **Show when it was watched** adds the stored date to the thumbnail. The
  **Cache** tab shows how many videos are remembered and clears the history;
  entries expire after 180 days, the list is capped at 5000 ids, and it stays
  on this device (it is not part of a settings backup).
- **Mark watched by hand** (opt-in): a check button on cards and playlist rows
  marks or unmarks a video without playing it. It writes the same device-local
  history, so the watched styles, the **Hide watched** rules and the playlist
  watched filter react at once; it works with **Remember finished videos** off
  and is skipped on ads, Shorts and live cards.

The block opens with a miniature that follows your edits, and hovering a
switch outlines the part it changes in the example.

#### Appearance

**Settings → Appearance** styles YouTube Plus itself and repaints YouTube
itself with the same palette — there is no separate switch for the site. The
section has its own switch and opens with a live miniature of a settings
panel:

- **Theme**: **Auto** follows YouTube's own light or dark theme, or pin the
  script's interface to **Light** or **Dark**.
- **Accent colour**: nine presets — red, orange, yellow, green, teal, blue,
  violet, pink and slate — or any colour through the picker or a hex value.
  The accent drives buttons, inputs, the settings sidebar, dropdown menus,
  switches and highlights, and controls take soft tints and borders of it
  rather than a flat wash; the header search pill takes it as one outline, and
  focusing it brightens the edge with a soft ring. The default keeps
  YouTube's red.
- **Background**: keep the theme's surface, **tint** it with the accent, or
  choose a **custom** colour.
- **Font**: the default stack, the system UI font, a serif or a monospace
  stack, or a custom font-family. **Use on YouTube too** applies it to the
  page, and appears once a font other than the default is chosen.
- **Effects**: **Glass** blurs the panel, toasts and dialogs behind a
  translucent surface; **Reduce motion** removes the script's animations and
  smooth scrolling.
- **Night**: dim the whole page (0–80 %) and add a warm **blue-light filter**
  (0–80 %). Both are click-through overlays, so the masthead, player and panel
  keep working; apply them always, **when the page is dark**, or **on a
  schedule** between two times (a window such as 22:00 to 07:00 runs across
  midnight). The overlay is re-checked every minute and when you return to the
  tab, and the switch turns it off entirely.

With Appearance on, YouTube's own surfaces, text, icons and call-to-action
colours follow the chosen theme, accent and background, and its guide,
dropdown menus, buttons and inputs take accent tints. Turning the section off
restores YouTube as it was.

Text, borders and controls are derived from the actual surface, so a custom
light background stays readable and native controls follow its colour scheme.
Every option has a one-line description, and hovering it highlights the part of
the miniature it changes.

### Feed

Sort the cards YouTube has already loaded on Home, Subscriptions and a
channel's Videos tab — longest, shortest or most viewed first — with the
selector above the grid or in **Settings → Interface → Feed**. Ads, pinned
cards and newly loaded batches keep their place; nothing is fetched and
YouTube's own order returns immediately when sorting is off.

Filters on the same grid hide or dim Shorts, live and upcoming cards, cards in
a chosen length range, or cards without a duration badge; they also apply to
search results.

Feed tools are off by default: enable **Feed tools** in **Settings → Interface
→ Feed** to use sorting and filters.

### Playlists

A filter bar above any playlist — including Watch Later — and above the
watch-page queue narrows the items YouTube has already loaded by title, watched
state and length, with a live "N of M shown" count. Partially watched videos
count as unwatched; only the 90 % mark or the local history counts as finished.
Nothing is re-ordered, removed or written back, and mixes get no bar.

The bar can also show the loaded item count and total duration, and an opt-in
button removes finished items through YouTube's own menu after a confirmation
that names the exact count.

An opt-in multi-select adds a checkbox to each row and a sticky bar with the
count, total duration, Clear, Invert, Remove and Add to queue. Shift-click
selects a range, Space toggles a focused checkbox and Escape clears. Both
actions click each row's own YouTube menu item in turn; removal is confirmed
with the count, and a navigation, a settings change or a failed row stops the
run and reports the partial result. Mixes get no checkboxes.

### Playlist folders

Folders in the left guide group your playlists without changing them: create,
rename and delete folders in **Settings → Groups**, then pick a folder for each
playlist the guide or the Playlists page shows. A folder expands to plain
links, keeps its collapsed state and still renders with one playlist. An
optional switch marks the native rows that belong to a folder and hides them
with CSS, so the rows stay in the page; a playlist YouTube no longer returns is
labelled **Unavailable** until you remove it.

### Channels

On **youtube.com/feed/channels**, a bar above the list exports the channels you
are subscribed to — name, handle, URL, channel id and subscriber count — as a
CSV or JSON file. **Export** clicks YouTube's own continuation until the list is
complete, shows the loaded count and a Stop button, and ends at the cap you
choose (100–5000, default 5000) in **Settings → Backup**. The file is written
locally; nothing is uploaded and no subscription is changed.

**Channel activity** (off by default) marks each card **active**, **stale** or
**unknown** from the channel's public RSS feed, and can filter the list by that
status. The threshold defaults to 180 days. **Unsubscribe stale** acts only on
stale channels with a known id, confirms the count and clicks each card's own
menu; unknown channels are never touched. Requests are anonymous and carry only
public channel ids or handles.

**New-upload notifications** (off by default) check the chosen channels every
15–120 minutes while a YouTube tab is open and visible, store the newest video
per channel, and show one desktop notification per new upload. The first check
only remembers current videos, quiet hours suppress the message without losing
the state, and the per-check cap keeps the rest for later. This adds the
`GM_notification` permission; without it the message appears as an in-page
toast. Requests are the same anonymous RSS calls.

### Subscription groups

**Settings → Groups** puts subscribed channels into named, coloured groups; a
channel can belong to several. On **youtube.com/feed/subscriptions**, a selector
above the feed leaves only the chosen group's cards, reports how many are shown
and says so when the group has no loaded uploads; **All** restores the feed. A
grid button on each card opens the same groups, so a channel can be assigned
without leaving the page. Groups are stored on this device, travel in the
settings backup, and never leave it.

**Group feed** (off by default) loads the latest public uploads of a group's
channels from YouTube's RSS feed in **Settings → Organize**, one group at a
time. A click is required, requests are anonymous and carry only public channel
ids or handles, and results are cached for the configured time. RSS returns the
latest 15 uploads per channel and no view counts.

### Player

- **Preferred quality** up to 4320p (8K), capped by what YouTube offers;
  applied once, verified once, retried at most once
- **Volume**: an optional target volume. With **Remember volume** on, the last
  volume you set by hand is restored; until then (and always with memory off)
  the configured percentage applies
- **Loop** the current video
- **Default speed** (0.25×–2×) applied when a video starts
- **Remember position** (opt-in): resumes where you stopped, 10 s to 15 s
  before the end
- **Picture-in-picture button** in the player controls
- **Screenshot button**: captures the current frame as a PNG named after the
  video and its position (`youtube-<id>-0105.png`). Save it as a file or copy
  it to the clipboard; nothing is uploaded. The capture is local, so a frame
  the browser refuses to read (an ad, a cross-origin stream) shows a toast and
  leaves the player working
- **Extra player buttons**: seek back or forward 10 seconds, step the speed by
  0.25×, copy the link at the current second or just the video ID, and — off by
  default — copy the transcript (Shift-click downloads the same TXT Comment Kit
  exports). Each button has its own switch. **Stats for nerds** is experimental
  and off by default: it opens YouTube's own menu item when the player has one
  and hides itself when it does not
- **Picture filter**: presets (**Vivid**, **Cinema**, **Warm**, **Cool**) or
  **Custom** with sliders for brightness, contrast, saturation and hue. The
  filter reaches the playing video only, so thumbnails, hover previews,
  captions and the controls keep their own colours, and an ad is never tinted
- **Theater on every video** (opt-in): opens each video in theater exactly
  once. Leaving theater yourself is respected for that video
- **Cinema dimming** (opt-in): fades the related videos and comments around
  the player, optionally only while the video is playing. Fullscreen always
  wins, and pages other than a watch page are never dimmed
- **Fill-window button**: stretches the player over the browser window without
  browser fullscreen. Press it again, leave the page or enter fullscreen and
  the normal layout comes back
- **Keyboard shortcuts**: bind any player action — play/pause, seek, speed,
  volume, previous/next video, fullscreen, theater, PiP, loop, captions,
  like/dislike, copying the link or video ID and screenshots — to your own keys. The
  shipped defaults keep `Alt+P` for PiP and `[` / `]` for speed; everything
  else starts unbound so no native YouTube shortcut is taken over. Click a
  field and press a key to bind it, Backspace to unbind, and use **Reset to
  defaults** to return to the shipped map. A shared chord is called out under
  the list, and Ctrl/⌘ combinations belong to the browser, so they are
  rejected instead of silently doing nothing.

Speed is applied once per video: a speed you pick by hand is not overwritten
until the next video. The Player tab opens with a live example of the player
that follows the values you choose; each option has a one-line description, and
hovering it highlights the part of the example it changes.

### Shorts

Enable the feature in **Settings → Interface → Shorts** to move to the next
Short automatically.
**Auto-scroll** pauses a finished Short and shows a red countdown ring around
the replay button. Press the button to start over, or wait for the next Short.
**Skip long videos** advances when the current Short exceeds the configured
duration. Both switches share a delay from 0 to 10 seconds, with a default of
5 seconds. A delay of 0 advances immediately. The feature starts disabled.

### Dislikes

Enable **Dislikes** in Settings to display estimates from [Return YouTube
Dislike](https://returnyoutubedislike.com) on watch pages and Shorts. You can
choose a number format and customize the ratio bar and tooltip on watch pages.
On Shorts, the estimate appears below the native dislike control. When that
control is absent, a read-only icon and count occupy their own slot below Like
and inherit the appearance of the adjacent Shorts controls.
The feature starts disabled. When enabled, it sends the ID of the current
video to `returnyoutubedislikeapi.com` and caches results for the current session.
The Dislikes tab opens with a live example of the rating row and tooltip; each
option has a one-line description, and hovering it highlights the part it
changes.

### Comments

Enable **Comments** in Settings, then open the panel from the button next
to YouTube's comment sort control when the header is available.
Use **Search** to filter and sort loaded comments. **Results per page** in **Settings → Comments** sets how many rows Search, Timeline and Transcript show at once; 0, the default, keeps the whole list on one page. The search box matches both the comment text and the author's nickname. On a video page,
**Timeline** groups comments by timestamp. Select a timestamp to jump there,
or use **Auto-scroll** to follow playback. Manual scrolling or paging pauses
following until you turn Auto-scroll back on. By default, a timeline comment
opens when playback
reaches its timestamp. Select **Show comment** to reveal it early, or turn
off this behavior in **Settings → Comments**. Search puts **Filters** and **Actions** under the search
field. Filters, Actions, Download, and the three-dot button open menus over
the list. Search and Timeline show the author's YouTube avatar when available. Comments with an image or GIF attachment show a thumbnail under the text;
select it to open the full-size image. Timestamps in a comment are highlighted and clickable: select one to jump the player there, or hold it to preview from that moment until you release the mouse.
Use the reply count under a comment to expand its thread and load more answers.
While replies load, the thread shows one shimmering placeholder row per reply
still on its way (up to eight), and once a thread is fully loaded the count
matches the replies it actually shows.
The header shows the loaded comment count and provides refresh and settings
controls. **Load more** asks YouTube for more comments. **Settings → Comments →
Comment source** chooses where comments come from: **Automatic** reads
YouTube's comment API and falls back to the page's own list if it fails,
**Page list** scrolls and reads the page as before, and **YouTube API** always
uses the API.

The panel follows the player height by default. Drag its resize handle or
choose a height in **Settings → Comments**. Double-click the handle or
press Enter while it is focused to return to automatic sizing. The pin button
at the bottom right locks the panel to the player height and hides the resize
handle; unpin it to restore the previous height behavior. The pinned state is
remembered. The same settings let you choose the opening tab and
**Open by default**, which is on for a new install. Closing the panel turns
that option off, opening it turns it back on, and the choice is remembered.
The comment panel has its own **Theme** setting: **Match YouTube** follows the page, while **Light** or **Dark** repaints the panel, the player cards and the seekbar previews even when YouTube uses the other theme. **Escape** closes the panel.
The panel and its opener stay out of fullscreen, including F11 window
fullscreen, and return when fullscreen ends.

On open, the panel loads comments in batches until it reaches 1,000 or
YouTube has no more to offer. Loading keeps the page and panel in place.
While a batch is on its way, the list shows shimmering placeholder rows; new
comments fade in, and rows already on screen keep their place instead of
re-rendering.
You can stop loading from the panel and change the target in settings.
Set it to 0 for manual loading. The panel keeps its open or closed state when
you move to another video and when you reload the page. The Comments
button is a watch-page opener; channel pages never show it, and live streams
keep both the button and the panel off the page because their discussion
lives in chat.

In **Settings → Comments → Comments in the player**, turn automatic comment
cards on or off or set their position, display duration, maximum count,
opacity and animation. Cards appear when playback reaches a comment's timestamp
and show the author's avatar and YouTube like count. By default, up to two
cards can appear in the top-right corner, each for five seconds of video time.
One switch controls the cards in both windowed and fullscreen playback;
**Hide cards in fullscreen** turns them off there only and is off by default.
The opacity applies while you are not pointing at the cards; hovering or focusing
a card makes it fully opaque. **Keep cards while hovering** leaves a card on
screen while the pointer or keyboard focus rests on it, even after its time has
passed, so you can finish reading it.
**Minimum likes on cards** hides comment cards below the chosen like count
from the player overlay only; 0 keeps every comment.
**Comments per timestamp** limits how many comments that share a timestamp
appear in the Timeline, the player cards and the seekbar previews; **Order
within a timestamp** picks their order. The default keeps two comments, most
liked first, and 0 shows every comment.

**Accent popular likes** tints a comment's like count with the accent colour in
proportion to its popularity among the loaded comments, so the most-liked
comments stand out at a glance. The accent appears in the search results, the
timeline, reply rows, the seekbar preview and the player cards.

Every control in the Comments tab carries a one-line description of its
effect. A live preview at the top of the tab shows the panel and the player
cards as they will look; hovering or focusing a setting highlights the part of
the preview it changes, and the preview follows every value as you edit it.

The seekbar heatmap is optional. Its markers sit on the video progress bar.
**Maximum markers on the seekbar** caps how many appear and merges nearby
comments into the remaining markers; 0 fits them to the bar width. Hover over a
marker or focus it with the
keyboard to preview the comments. Select it to jump to its first timestamp.
The **Transcript** tab works with content YouTube has loaded on the page.
Export available results as CSV,
JSON or TXT. Import CSV as UTF-8 with a comma separator in Excel or LibreOffice.

The Comments feature starts disabled. It processes content locally and keeps an
optional short-lived comment cache. The reply controls use YouTube's own
pagination. YouTube controls which transcripts
and comments are available to the panel.

### Comment filter

Enable **Comment filter** in Settings to hide, blur or mark comments that look
like spam. The feature starts disabled, and nothing is hidden until you turn it
on.

Built-in rules score the commenter's display name — domain-like nicknames,
transliterated spam words, numeric suffixes and similar signals — and,
optionally, the comment text. Each rule has a weight and its own switch. The
weights of the matching rules add up, and a comment is filtered only at or above
the **Filter at score** threshold (4 by default), so a low-weight single
matching rule — for example a nickname with three underscores — never hides a
normal user. Text rules are off by default.

Add your own rules under **Custom rules**: match the author, the text or both,
by substring, whole word, exact value or regular expression, with an optional
name and a weight. Invalid, empty and overly complex patterns are marked inline
and never run. Authors listed in **Allowed authors**, one per line, are never
filtered whatever the score; matching ignores case, extra spaces and a leading
`@`.

One action applies to both surfaces. **Hide** removes the comment and offers
**Show**, plus a **Show filtered** toggle and a filtered count in the panel.
**Blur** keeps the comment in place and reveals it on hover or keyboard focus.
**Mark** keeps it with a percentage badge on YouTube and a chip in the panel.
Every filtered panel row offers **Allow author**, and a hidden native comment
offers **Allow this author**; an allow made while settings is open is kept when
you save. The video owner and verified authors are exempt by default, and
**Show the score badge** adds the percentage to the native Hide and Blur
notices as well; a panel row's score chip is always shown.

**Try a rule** evaluates the draft settings as you type an author name and
comment text, with an option to treat the author as the channel owner or
verified. It shows the score, the threshold, every matched rule with its weight
and any exemption, and it works while the filter is off.

The filter applies to YouTube's own comment section, including the comments on
channel posts, and inside the Comments panel's Search and Timeline; each surface
has its own switch. A hidden parent takes its replies with it, and filtered
replies under a visible parent are counted in the thread. Panel filtering
happens at render time, so rule edits apply to comments already loaded and never
rewrite the local cache.

### Translation

Enable **Translation** in Settings to get a **Translate** button on the video
description, on YouTube's comments and on rows in the Comments panel. On
YouTube the button sits at the top-right of a comment, next to its three-dot
menu, and under the description beside YouTube's own controls; in the Comments
panel each row shows it at the right end, beside the row's menu. YouTube's
translate control is hidden while ours is available. The feature starts
enabled and uses Google Translate, which needs no account or key.

A click shows the translation below the original text. Press the button again
to hide it, use the copy icon to copy the result, or **Try again** when the
provider fails. Choose **Instead of the original** under **Show translation**
to hide the source text while the translation is open — it is only hidden,
never removed, and comes back when you close the translation. With **When to
translate → Automatically**, visible comments and the description translate
without a click, two requests at a time, and a failed automatic request is
retried after a minute.

**Translate into** follows the interface language by default and applies to
every surface. **Translate only these languages** and **Never translate these
languages** skip work by the language the provider detects; a comment already
in the target language stays as it is and gets no translation. A comment in a
skipped language shows a short notice instead of a translation. **Hide error
messages** keeps provider failures silent; the Translate button stays available
for a retry.

Translations are cached for 24 hours by default, so returning to a video or
scrolling back to a comment is instant. The **Cache** tab shows how much space
the translation cache uses next to the watched-videos history, and clears
either one on its own or both together; 0 hours turns the cache off. Google
Translate is used without a key; DeepL, Microsoft
Translator, OpenAI, Yandex Translate and a self-hosted LibreTranslate are
available with your own credentials, which stay in this browser. Text is sent
to the selected provider only when you translate or automatic mode runs;
settings, the cache and the language filters stay local.

### Advanced custom selectors

Add your own CSS selectors in the Interface tab to hide extra elements. Each
entry becomes `selector { display: none !important }` in the generated
stylesheet. To keep a pasted selector from breaking out of that rule, input is
limited to 300 characters and 50 entries; selectors containing `{`, `}`, `;`,
`@`, a newline, a backslash or a CSS comment delimiter (`/*`, `*/`) are
rejected, as are empty and duplicate entries.

### Logging

The **Logging** tab in Settings is a diagnostic journal for the current session
only: capture levels from **Off** to **Debug** (default **Warnings**), a live
tail with level and area filters, search, pause, per-level counters, expandable
details and stacks, copy filtered or everything, download as text or JSON, and
clear. The buffer holds 1000 entries by default (100–5000), never survives a
reload and never leaves this browser: request bodies, headers, cookies, comment
text and author names are not recorded. Breadcrumbs cover boot, navigation,
settings changes, feature start-up, HTTP requests, theme and UI actions, and
each entry carries an area (`core`, `interface`, `http`, `commentKit`, …) plus
the `YP-####` code for errors.

## Settings

Stored by the userscript manager (GM storage) under `yp_settings_v1`; every
option below lives in the feature schema, so an old settings blob is migrated
and normalized on load.

- Open settings from the gear in the masthead, from the **YouTube Plus** row
  in the expanded sidebar, from the userscript manager's menu, or with
  `Ctrl+M`. The gear, the guide row and the shortcut toggle the panel.
- The panel docks on the right and pushes the page aside instead of covering
  it, so every change is visible while you make it. The page keeps scrolling
  and stays usable; the panel is not modal.
- Every edit previews on the page immediately. **Save** persists and closes;
  **Cancel**, the close button, `Escape`, the gear, the guide row and `Ctrl+M`
  restore the saved settings. **Reset** previews the defaults without saving
  them.
- Drag the panel's left edge, or focus it and use Left/Right/Home/End, to
  resize it between 340 and 800 px. It opens at 640 px, and the width is
  remembered across sessions. Below 400 px the tab rail collapses to icons.
  On a phone-width window (below 720 px) the panel fills the width instead,
  and your remembered width comes back when the window grows.
- The panel reopens on the tab you used last, even after a reload. Opening it
  from the Comments panel still jumps straight to the Comments tab.
- Styled to match YouTube in light and dark themes, with a vertical tab rail
  and a sliding active marker. Navigate tabs with the arrow keys or focus
  search with `/`. Every setting row lights up with a soft accent wash on
  hover, on every tab.
- Search across every setting and card description, including tabs you have
  not opened; an empty result shows a hint and a one-click **Clear search**
- The General tab opens with a live example of the settings entry, the
  `Ctrl+M` hint and a notification in the chosen corner. It also shows the
  drafted language, so you can see the interface language before saving.
- **Channels → Landing tab** opens a channel link on the tab you choose —
  Videos, Shorts, Playlists, Live, Community or About — instead of YouTube's
  Home. Every channel root works (`/@handle`, `/channel/ID`, `/c/name`,
  `/user/name`, including a trailing `/featured`), and the query and hash are
  kept. The redirect uses `replace`, so Back does not bounce through it; tabs,
  live pages, videos and search are untouched. **Default** keeps YouTube's
  behavior.
- The Appearance tab styles the panel and the whole page: theme, accent,
  background, font and effects, previewed on a miniature as you edit.
- The Translation tab sets the provider, the target language, manual or
  automatic translation, where the result appears and which surfaces get a
  button; it also previews a translated comment.
- The Cache tab gathers what the script keeps on this device: the translation
  cache and the watched-videos history share one meter, with a colour and a
  value for each entity, and can be configured, cleared one at a time or
  cleared together.
- Backup tab: a summary of what a copy contains, download or copy the **saved**
  settings as JSON — never the previewed draft — then restore from a dropped
  file or pasted text, which is validated before anything is applied; a
  guarded reset restores every default
- The Logging tab is a session-only diagnostic log: choose the capture level,
  follow the live tail with level and area filters and search, open an entry
  for its details and stack, copy the filtered view or the whole log, download
  it as text or JSON, and clear it. The buffer holds 1000 entries and is empty
  after a reload.
- Updates tab: the highlights of each release, newest first, with the full
  changelog one click away. A dot on the tab marks a release you have not
  opened yet
- About tab: a guided introduction — version, author and repository links, the
  six feature areas, licence, interface languages, a privacy note and the full
  changelog
- English, Russian, Chinese, Spanish, Portuguese, German, French and Japanese

## Development

```bash
npm install
npm test             # node:test unit tests
npm run build        # production bundle → dist/ + copied to the repo root
npm run ci           # i18n check + build + artifact verification
```

Architecture and feature recipes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
Development loop and selector verification:
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for setup,
conventions and the pull-request checklist; the task backlog is in
[TODO.md](TODO.md).

## Security

Report vulnerabilities privately — see [SECURITY.md](SECURITY.md). Do not open
a public issue for a security problem.

## More Plus scripts

The same approach — one settings panel, the same look — for other sites.

| Script | What it does | Install |
| --- | --- | --- |
| [Steam Plus](https://github.com/NemoKing1210/steam-plus) | Translation and a settings panel for the Steam Store and Community. | [Install](https://raw.githubusercontent.com/NemoKing1210/steam-plus/main/steam-plus.user.js) |
| [X Plus](https://github.com/NemoKing1210/x-plus) | Translation, media download and interface clean-up for X. | [Install](https://raw.githubusercontent.com/NemoKing1210/x-plus/main/x-plus.user.js) |
| [GitHub Plus](https://github.com/NemoKing1210/github-plus) | A settings panel and a fullscreen gallery for images in rendered Markdown. | [Install](https://raw.githubusercontent.com/NemoKing1210/github-plus/main/github-plus.user.js) |
| [Letterboxd Plus](https://github.com/NemoKing1210/letterboxd-plus) | External film ratings and interface improvements. | [Install](https://raw.githubusercontent.com/NemoKing1210/letterboxd-plus/main/letterboxd-plus.user.js) |
| [Backloggd Plus](https://github.com/NemoKing1210/backloggd-plus) | Extra game information and a richer interface. | [Install](https://raw.githubusercontent.com/NemoKing1210/backloggd-plus/main/backloggd-plus.user.js) |

## License

[MIT](LICENSE).

An independent project, not affiliated with YouTube or Google.
