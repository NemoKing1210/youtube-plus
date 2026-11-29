# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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
- Opt-in Shorts auto-scroll with a configurable delay and a duration limit.
- A circular countdown over finished Shorts with a button to replay the video.
- Opt-in dislike estimates from Return YouTube Dislike for watch pages and Shorts.
- An opt-in Comments panel for searching loaded YouTube comments and transcripts, with timestamp navigation and local exports.
- An opt-in comment filter with weighted nickname and text rules, per-rule
  switches, custom rules, an author allowlist and a live rule tester, applying
  hide, blur or mark to YouTube's comments and the Comments panel, with
  one-click author allowing.
- An **Open by default** option for the Comments panel, on for a new install. The panel's open or closed state is remembered across videos and reloads.
- A pin button on the Comments panel that keeps it at the player height and hides manual resizing; the pinned state is remembered.
- Shimmering placeholder rows while the Comments list loads, and a staggered fade-in for new rows.
- Download settings as a JSON file and restore them from a local file in Backup.
- A settings button in the masthead, next to the other top-right controls, that
  opens and closes the docked panel.
- Show YouTube author avatars in Comments search and timeline results.
- Expand replies below their parent comment and load more replies on demand.
- Control automatic comment cards in the player, including their position,
  display duration, count limit and animations.
- Hide future timeline comments by default, with an option to show a comment
  early or show all comments in settings.
- A live example at the top of the Comments settings: a miniature player and
  panel that redraws with every value. Every setting now carries a one-line
  description, and hovering or focusing one outlines the part of the example
  it changes.
- The same live preview in the Player and Dislikes tabs, and a miniature page
  board at the top of every Interface rule group that ghosts the elements an
  enabled rule hides. Hovering a switch outlines what it affects, and every
  option now explains itself in one line.
- A live preview in General: the guide entry with its shortcut tooltip, the
  `Ctrl+M` keys and a notification in the configured corner, all drawn in the
  drafted language. The language section and every option now have a
  description.
- **Interface → Sidebar** now mirrors the real guide: **Top of the guide**,
  **You**, **Explore**, **More from YouTube** and **Footer**. Each group has a
  master switch that hides the whole block, and every entry keeps its own
  switch. YouTube Premium, YouTube Music, YouTube Kids and Store are hidden
  separately.
- Every Interface hiding rule carries a one-line description, and the sidebar
  groups, the You block and More from YouTube also explain what they contain.

### Fixed

- The Comments panel and its opener stay off live streams, where YouTube
  shows chat instead of the comment list.
- The Comments panel and its opener stay out of fullscreen instead of floating
  over the player, and come back when fullscreen ends.
- Keep existing comment rows, focus and scroll position in place while YouTube
  loads or re-renders a batch instead of rebuilding the visible page.
- The Comments opener is shown on watch pages only and never on channel pages.
- Keep comment and transcript focus, scroll position and open menus when the
  list re-renders.
- Keep finished Shorts paused during the countdown and recover when YouTube's
  next button cannot advance to a following Short.
- Smooth comment timeline following and pause it during manual scrolling.

- The Comments panel loads comment batches without scrolling the page or moving the
  panel, and reports progress against the total YouTube shows in the comments
  header instead of the configured limit.
- Keep dislike estimates inside the Watch rating button.
- Give Shorts dislike estimates their own slot below Like when the native
  dislike button is absent, using the adjacent controls' native markup and styles.
- Hide the desktop Shorts guide entry when YouTube omits its link destination.
- Recognize watched videos with YouTube's newer thumbnail progress component.
- Keep settings tabs and footer actions visible while long sections scroll.
- Restore the label and click and keyboard activation of the YouTube Plus
  button in the expanded YouTube sidebar.

### Changed

- The **Comments in the player** section keeps one switch, **Show comments**,
  for automatic comment cards in windowed and fullscreen playback; the separate
  fullscreen and normal-playback switches were removed.
- A settings search with no matches now shows a composed empty state: an icon,
  the message, a hint and a **Clear search** button, instead of a bare line of
  text.
- Settings open in a docked side panel that pushes the whole page aside — the
  masthead and the content of watch, home, search and channel pages alike —
  and previews every edit live; Save persists, Cancel or closing restores the
  saved settings. The panel opens at 640 px, resizes between 340 and 800 px,
  and the width is remembered.
- The Comments loading progress bar has a rounded gradient fill with a flowing
  shimmer and smooths each batch instead of jumping. Motion follows the system
  reduced-motion preference.
- Group Interface settings by YouTube page in collapsible sections. Find grid
  columns in the relevant page group, and shared layout and Shorts settings
  in the Interface tab.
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
- Automatic comment cards appear at the timestamp and show author avatars and
  YouTube like counts. Entry and exit animations respect reduced-motion settings.
- Restyled comment markers directly on the seekbar, with animated previews
  and per-comment like counts on hover and keyboard focus.
- Filters, Actions, Download, and comment overflow menus open in animated popovers.
- The Comments button sits beside YouTube's native comment sort control.
- The Shorts replay countdown has a larger button and clearer progress ring.
  It uses a dark translucent background, a white replay icon and a red ring.
  The default advance delay is now five seconds.
- The Comments panel has dedicated Search and Timeline tabs, playback-following
  timestamp groups, and a compact toolbar with the loaded comment count.
- The Comments panel follows the player height, supports a saved custom height and
  opening tab, and loads up to 1,000 comments by default with progress and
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
