# AGENTS.md — YouTube Plus

Instructions for AI coding agents working in this repository.

## Project

Userscript for [YouTube](https://www.youtube.com): declarative interface
clean-up, player essentials, one settings dialog. Built with Vite +
`vite-plugin-monkey` for Tampermonkey, Violentmonkey, ScriptCat and compatible
managers. The sibling `x-plus` project is the architectural reference.

- Source entry point: `src/main.js`
- Version source of truth: `package.json`
- Generated install artifacts (committed): `youtube-plus.user.js`,
  `youtube-plus.user.min.js`, `youtube-plus.meta.js` — produced only by
  `npm run build`; never hand-edit. The readable build is the one published to
  Greasy Fork; the minified build is an optional install.
- Project website sources: `site/` (Eleventy). It builds the GitHub Pages
  site — `/{locale}/` landing, `/{locale}/docs/` generated from the localized
  READMEs and `/{locale}/updates/` from the settings release list — with
  `cd site && npm run build`; `.github/workflows/pages.yml` deploys
  `site/_site`. Site work is a `docs`/`build` change with a patch version bump
  and uses the `#site` task scope.
- README headers are generated: the icon, badges and language switcher live
  between `<!-- yp:readme -->` and `<!-- /yp:readme -->` in every README and
  are written by `npm run readmes`; never edit that block by hand.
  `npm run check:readmes` fails on drift, a missing marker or mismatched
  headings, fences and link targets across the translations.
- Docs: `README.md` plus its translations `README.<locale>.md` in the seven
  non-English UI locales, `CHANGELOG.md` (Keep a Changelog + SemVer), `TODO.md`
  (task backlog), `CONTRIBUTING.md`, `SECURITY.md`, `docs/ARCHITECTURE.md`,
  `docs/DEVELOPMENT.md`
- License: MIT

## Architecture in one paragraph

A small **core** (`src/core/`: schema, feature registry, settings, bus, scan,
theme, storage, http, debug) runs independent **features**
(`src/features/*`). A feature calls
`registerFeature({ id, fields, tabs, init, apply, scan, navigate })`; its
`fields` (declarative schema) define defaults, normalization and the settings
UI, `tabs` are rendered by the shared spec renderer. The current features are
`general` (language, guide row, hotkey), `interface` (hiding rules and the
optional watch-page quick toggles),
`layout` (rich-grid columns), `cards` (video-card appearance and watched
marks), `feed` (card sorting and feed filters), `playlists` (playlist filters,
removal and guide folders), `channels` (subscription export, the optional RSS
activity pass with its guarded unsubscribe, and new-upload notifications),
`organize`
(subscription groups and the optional RSS group feed), `appearance` (theme,
accent,
background, font and effects for the script's own UI), `dislikes`, `player`,
`shorts`, `commentKit`, `commentFilter`, `translate` and `settings`. The Comments feature reads content
loaded by YouTube locally and displays avatars from YouTube's image hosts
without extra grants or `@connect` entries. Dislikes is opt-in and uses only
`returnyoutubedislikeapi.com` for its anonymous requests. Translation sends
comment and description text to the selected provider — Google Translate by
default, or DeepL, Microsoft Translator, OpenAI, Yandex Translate or a
LibreTranslate server with the user's own credentials — and never sends
settings, cache or browsing data. See
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Conventions

- Vanilla ES modules, no frameworks, no TypeScript. GM APIs come from `$`
  (`vite-plugin-monkey/dist/client`).
- Prefix DOM / storage keys with `yp-` / `data-yp-` / `yp_`. Create UI through
  `el()` (it tags elements with `data-yp-ui`, which scans ignore).
- For YouTube Plus UI embedded alongside native YouTube controls, reuse the
  adjacent controls' markup structure and CSS classes when they provide the
  closest visual and theme match. Create new nodes through `el()` and copy
  presentation only. Preserve the feature's own semantics and behavior, and
  provide a fallback when the native markup is unavailable.
- Page-scoped UI is gated by the page type **at creation**, from the URL
  (`resolvePage`'s `watch`), not by a fallback alone. Make it part of the
  condition that builds the node, e.g.
  `const sort = watch && headerVisible && ...;`
  `const anchor = watch ? ... : null;`. A control meant for watch pages must be
  impossible to create on a channel or any other page, even when a matching
  native anchor (comments header, sort menu) is visible there.
- Settings live in the schema; never read or write `GM_getValue` directly —
  use `getFeatureSettings` / `updateFeatureSettings` / `saveSettings`. Use the
  `field.*` builders (`core/schema.js`): `bool`, `enum`, `int`, `string`
  (trimmed and truncated to `maxLength`), `list` (items normalized, duplicates
  dropped, capped at `maxItems`), `record` and `color` (normalized `#rrggbb`). Every new setting must be in a
  schema, not just read from the stored blob.
- Interface rules live in `src/features/interface/rules.js` and supply either
  `css` selectors or a `find(root)` function. `on: true` enables a rule by
  default; `experimental: true` leaves it off. A rule-specific hint
  (`hint: true`) takes precedence; without one, the generic
  `interface.experimentalHint` applies. A `find` rule's match list is
  reconciled by `syncMarks`, which removes marks from items that no longer
  match — keep it that way rather than only adding marks. Scope finders to the
  active `#page-manager`; YouTube keeps old pages in the DOM.
- User selectors pass through `sanitizeSelector` (`interface/custom.js`)
  before reaching CSS: maximum 300 characters and 50 entries; `{`, `}`, `;`,
  `@`, newlines, backslashes and `/*` / `*/` are rejected. Never interpolate
  raw user input into a stylesheet without this sanitizer.
- The `commentFilter` built-in rules live in
  `src/features/commentFilter/rules.js`; each declares `field`
  (`author`/`text`), `weight`, default `on` and a `test(input)`. `fields.js`
  derives one boolean per rule under `commentFilter.builtin`. Weights sum and a
  comment is filtered at `threshold` (default 4), so keep weak signals weak.
  Custom rules are a schema list (`on`, `label`, `field`, `match`, `pattern`,
  `weight`, capped at 50) compiled once in `detector.js`; empty, invalid and
  overly complex patterns stay inert and never throw during a scan.
  `allowAuthors` is compared through `normalizeAuthor` (case, whitespace and a
  leading `@` are ignored). Native marks use the `yp-cf-*` class namespace and
  a generated stylesheet; injected filter UI carries `data-yp-*` markers
  (`data-yp-cf-rule` on editor rows, `data-yp-author` on hide notices). Read
  comments through `core/comment-dom.js` and the shared `SEL.comment*`
  selectors; never duplicate them in a feature.
- Translation goes through `features/translate/controller.js` only: use
  `createTarget` (or `createKitTranslation` inside Comment Kit) so every
  surface shares the button, result block, session key and cache behaviour.
  Add providers to `providers/registry.js` with the shared credential schema;
  never call a translation endpoint from a feature. New surfaces must add a
  stable key prefix in `controller.js` and dispose their targets when they
  rebuild or tear down (`disposeTargetsWithin`, `releaseRowTranslation`).
- The layout feature writes `#yp-layout-style` from `layout/engine.js`
  (`grid.js` only builds the CSS); `auto` derives 2–8 columns from the page
  width, `targetWidth` and `itemGap`. It must re-render on apply, scan,
  navigation and resize, and clear its stylesheet and resize listener when
  disabled.
- The `cards` feature writes `#yp-cards-style` from `cards/engine.js`
  (`cards/css.js` only builds the CSS). It owns every card appearance switch
  and the watched mark, runs independently of `layout`, and relies on
  `:has()` + `CARD_ROOTS` instead of a scan. Watched detection uses YouTube's
  resume marker, so only partially played videos are marked. Legacy
  `layout.compact` values migrate into `cards` in `migrateSettings`.
- The `appearance` feature writes `#yp-appearance-style` from
  `appearance/engine.js` (`palette.js` only derives the palette and CSS) and
  toggles `data-yp-skin`, `data-yp-glass`, `data-yp-reduce-motion`,
  `data-yp-font` and `data-yp-scheme` on `<html>`. The YouTube skin is part of
  the look, not an option: it is applied whenever the section is enabled, and
  `siteFont` only adds the chosen font to the page. Disabling it must remove the
  sheet, every one of those attributes and the forced theme. Accent overrides
  are written only when the accent differs from the theme's own, so the default
  script look is unchanged; the accent also reaches buttons, inputs, the
  settings sidebar and option lists through `--yp-accent-tint*`/`-border`/`-ink`,
  which are emitted only for a customised look and read with neutral
  fallbacks.
  Tinted and custom surfaces derive readable text, borders and controls through
  `utils/color.js`. A forced theme is owned by `core/theme.js`, never by a
  feature.
- Boot is `document-start` on purpose (`src/main.js`, `@run-at` in
  `vite.config.js`). Do not move boot behind `DOMContentLoaded`: hiding styles
  must exist before the first paint. Nothing in boot may require `<body>`.
  When a manager injects before `<html>` exists, boot falls back to
  `whenReady`; the generated CSS injector appends to
  `document.head || document.documentElement` or defers to `DOMContentLoaded`
  the same way. Keep both paths root-safe.
- Features react to settings through `apply(cfg, prev)` and to the page
  through `scan(root)`; keep both **idempotent** (they run often).
- Every YouTube-specific selector lives in `src/core/constants.js` (`SEL`) or
  at the top of the module that needs it (see "Verifying selectors" in
  `docs/DEVELOPMENT.md`). YouTube migrates `ytd-*` to `yt-*-view-model`:
  prefer element names, `aria-label` and `title` over generated classes.
- Do not expand `@connect` / `@grant` beyond what is needed; metadata lives in
  `vite.config.js`, not in built files. Never commit localhost
  `@updateURL` / `@downloadURL`.
- Colors come from `src/styles/tokens.css` (`var(--yp-*)`); UI must work in
  YouTube's light and dark themes (`data-yp-theme`).
- Errors use stable codes from `core/debug.js` (`YP-####`); user-visible
  problems also get a toast.
- Do not cancel YouTube's events, patch its router, or imply affiliation with
  YouTube or Google.
- Comment Kit lists that re-render often (search results, transcript) are
  reconciled in place through `reconcileChildren`. Each row carries
  `data-yp-key` and a snapshot of the inputs that affect its markup
  (`commentKit/row-state.js`); rebuild a row only when that snapshot says its
  inputs changed, and never replace the whole list for a reorder. Grouped
  views (the timeline) keep their full rebuild until they get their own
  reconcile step.

## Reported regressions

When someone says a control that was removed is back, treat it as a requirement
mismatch in the current code — not as a stale build, cache or old userscript
version. Those may only be named when proven from the running page; otherwise
they are blame-shifting.

1. Find every place the element is **created** (`grep` its class, id or label
   key), not only the place it is removed or hidden.
2. Identify the condition that still lets it render and gate it by the page
   type or URL the user asked for (see the page-scoped UI convention above).
3. Fix it and verify (`npm test && npm run ci`) before explaining why it
   happened.
4. Read the rendering condition first; do not start browser automation for
   something a code read answers.

## Tasks

`TODO.md` is the task backlog: one self-contained task per entry, with
acceptance criteria and a verification step. Unless the user asks for
something specific, start by reading it and pick the highest-priority
unblocked task.

**Write tasks like plans.** A `TODO.md` entry must carry enough context to be
executed days later without re-discovering it. Describe the problem and the
current behaviour, the intended approach (and alternatives you rejected), the
modules and files involved, the ordered implementation steps, edge cases, and
the tests or manual checks that prove it. A vague one-line reminder is not a
task: treat every entry as a mini-plan, and the plan written before execution
as its continuation.

**Plan before executing.** Do not edit code until a plan exists. Read the
relevant docs and current code first, then write down:

- the files to change and the ordered steps;
- the tests to add or update and the commands that prove the change;
- risks, rollback and anything explicitly out of scope.

Keep the plan in the task entry (or in a plan file linked from it). Confirm it
with the user first when scope, approach or a public behaviour is ambiguous; a
one-line fix may use a short inline checklist instead.

**Execute and close out.**

1. Move the task to `In progress` and make one logical change at a time; run
   the focused tests after each step (`npm test`).
2. Stay inside the task's scope. File newly discovered work as a separate task
   instead of expanding the current one.
3. Tick acceptance criteria only when they are actually verified. If a
   dependency or an external check is missing, set `Blocked` and name it
   instead of guessing.
4. Definition of done: every criterion met, `npm test && npm run ci` passes,
   user-facing strings exist in all locales, docs and `CHANGELOG.md` are
   updated when the change is user-visible, artifacts are rebuilt
   (`npm run build`), and the task is moved to `Done` with its completion date.

## Localization

Locales: `en`, `ru`, `zh`, `es`, `pt`, `de`, `fr`, `ja` (plus `auto` = browser).
Keys are flat `namespace.key` strings. Add every new user-facing string to
**all** locale files; `npm run check:i18n` fails on a missing key and lists
unused ones. Keep localized `@name` / `@description` in `vite.config.js`
aligned with the product description.

The README mirrors the eight UI locales as `README.md` plus seven
`README.<locale>.md` files (English is the reference). Keep them in sync section
for section when the description, install steps, screenshots, features or
settings change; headings must keep the English outline so anchors resolve.
Command blocks, setting keys, paths and URLs stay untranslated, internal links
point at the shared English docs, and the language switcher under the title
lists all eight entries with the current one in bold.
`tests/readme-localization.test.js` fails when a translation is missing or its
outline and switcher drift.

## Releases

1. Bump `version` in `package.json` for **every change**, including
   documentation-only and maintenance changes. Choose the SemVer increment
   based on the impact:
   - `PATCH` for small fixes, documentation, and maintenance.
   - `MINOR` for backward-compatible features or enhancements.
   - `MAJOR` for breaking changes.
   When a change spans multiple categories, use the highest applicable increment.
2. `npm test && npm run ci` (i18n + build + artifact verification).
3. Add / update the `CHANGELOG.md` entry — notable user-facing changes only.
   Every version gets its own `## [x.y.z] - YYYY-MM-DD` section for the bump
   made in step 1. Never park changes under `[Unreleased]`: features and fixes
   accumulate there until the next version, which hides the release they
   belong to. A fix that only bumps the patch version still gets a section.
4. Update `README.md` wherever the change is user-visible, and
   `docs/ARCHITECTURE.md` when structure changes.

## Commits

- Commit only when asked. Never add yourself as a co-author: no
  `Co-Authored-By` trailer and no "Generated with …" line in commit messages
  or PR descriptions.
- Follow Conventional Commits: `type(scope): subject`, where `type` is one of
  `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
  `chore`, `revert`; optional lowercase `scope` (e.g. `interface`, `player`,
  `settings`, `i18n`); imperative subject in lower case, no trailing period.
- Write the message from the actual diff. Rebuild (`npm run build`) before
  committing source changes so the committed artifacts match `src/`.

## Do not

- Hand-edit `youtube-plus.user.js`, `youtube-plus.user.min.js` or
  `youtube-plus.meta.js`.
- Add a frontend framework or TypeScript unless explicitly requested.
- Bypass the schema (unvalidated settings) or create UI outside `el()`.
- Add a network feature without adding its grants and `@connect` entries in
  the same change.

## Local testing

```bash
npm install
npm run dev          # Vite serve — install the generated dev script (prefix "dev:")
npm test             # node:test unit tests
npm run build        # production bundle → dist/ + copied to the repo root
npm run ci           # check:i18n + check:readmes + build + verify artifacts
npm run readmes      # rewrite the generated README headers
cd site && npm ci && npm test   # website unit tests (the suite builds the site)
cd site && npm run build        # site/_site → GitHub Pages
```

Run every browser or YouTube check **without sound**: pass `--mute-audio` to
Chrome (headed or headless), or mute the tab/video before playback. Automated
tests must never play audio.
