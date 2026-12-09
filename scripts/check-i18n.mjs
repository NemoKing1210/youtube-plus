/**
 * i18n consistency check.
 *
 *  - every key used in src/ must exist in EVERY locale → errors, non-zero exit
 *    (English is the source of truth and the runtime fallback);
 *  - keys defined but never used are listed as warnings.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TOAST_POSITIONS } from '../src/core/constants.js';
import {
  ACCENT_PRESETS,
  BACKGROUND_MODES,
  FONT_MODES,
  THEMES,
} from '../src/features/appearance/config.js';
import { NIGHT_SCHEDULES } from '../src/features/appearance/night.js';
import { interfaceTab } from '../src/features/interface/settings.js';
import {
  RULES as COMMENT_FILTER_RULES,
  ruleHintKey as commentFilterHintKey,
  ruleLabelKey as commentFilterLabelKey,
} from '../src/features/commentFilter/rules.js';
import { ACTIONS as PLAYER_ACTIONS } from '../src/features/player/keymap.js';
import { FILTER_PRESET_IDS } from '../src/features/player/filters.js';
import { SORT_MODES } from '../src/features/feed/sort.js';
import { BUCKETS } from '../src/features/feed/classify.js';
import { DURATION_MODES, WATCHED_MODES } from '../src/features/playlists/filter.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');

const NAMESPACES = [
  'panel',
  'toast',
  'general',
  'about',
  'backup',
  'updates',
  'nav',
  'menu',
  'common',
  'interface',
  'player',
  'layout',
  'cards',
  'feed',
  'playlists',
  'channels',
  'organize',
  'appearance',
  'shorts',
  'dislikes',
  'commentKit',
  'commentFilter',
  'translate',
  'cache',
  'logging',
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name === 'locales') continue;
      yield* walk(path);
    } else if (name.endsWith('.js')) {
      yield path;
    }
  }
}

async function loadLocales() {
  const dir = join(src, 'i18n', 'locales');
  if (!existsSync(dir)) return {};
  const out = {};
  for (const name of readdirSync(dir)) {
    if (name === 'index.js' || !name.endsWith('.js')) continue;
    const mod = await import(pathToFileURL(join(dir, name)).href);
    out[name.replace(/\.js$/, '')] = mod.default;
  }
  return out;
}

function usedKeys(en) {
  const keys = new Set();
  const full = new RegExp(
    `['"\`]((?:${NAMESPACES.join('|')})(?:\\.[A-Za-z0-9-]+)+)['"\`]`,
    'g',
  );
  // The translate feature wraps its own keys in `tr('short')`, so a bare
  // second argument there means `translate.<key>`.
  const shortTranslate = /\btr\(\s*['"`]([A-Za-z0-9-]+)['"`]/g;
  const translateDir = join('features', 'translate');
  for (const file of walk(src)) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(full)) keys.add(match[1]);
    if (file.includes(translateDir)) {
      for (const match of text.matchAll(shortTranslate)) keys.add(`translate.${match[1]}`);
    }
  }
  for (const key of [...keys]) if (key.endsWith('.')) keys.delete(key);
  return keys;
}

/** Keys built from data at runtime (see the generators in the feature files). */
async function dynamicKeys() {
  const keys = new Set();
  for (const position of TOAST_POSITIONS) {
    keys.add(`general.toastPosition.${position}`);
  }
  for (const level of ['success', 'info', 'warning', 'error']) keys.add(`toast.title.${level}`);

  for (const theme of THEMES) keys.add(`appearance.theme.${theme}`);
  for (const mode of BACKGROUND_MODES) keys.add(`appearance.background.${mode}`);
  for (const font of FONT_MODES) keys.add(`appearance.font.${font}`);
  for (const preset of ACCENT_PRESETS) keys.add(`appearance.preset.${preset.id}`);
  for (const schedule of NIGHT_SCHEDULES) keys.add(`appearance.nightSchedule.${schedule}`);

  const rulesPath = join(src, 'features', 'interface', 'rules.js');
  if (existsSync(rulesPath)) {
    const rules = await import(pathToFileURL(rulesPath).href);
    for (const { titleKey, descKey } of interfaceTab().sections) {
      keys.add(titleKey);
      if (descKey) keys.add(descKey);
    }
    for (const rule of rules.RULES) {
      const key = rules.ruleLabelKey(rule);
      keys.add(key);
      if (rule.hint) keys.add(`${key}Hint`);
    }
    for (const group of rules.NAV_GROUPS) {
      keys.add(rules.navGroupTitleKey(group));
      keys.add(rules.navGroupDescKey(group));
    }
  }
  for (const rule of COMMENT_FILTER_RULES) {
    keys.add(commentFilterLabelKey(rule));
    keys.add(commentFilterHintKey(rule));
  }
  // The Translate button label is chosen from state at runtime.
  for (const key of ['button', 'translating', 'hide', 'showOriginal', 'retry']) {
    keys.add(`translate.${key}`);
  }
  // One label per bindable player action.
  for (const action of PLAYER_ACTIONS) keys.add(`player.hotkey.${action.id}`);
  // One label per picture preset (the select builds its options at runtime).
  for (const id of FILTER_PRESET_IDS) keys.add(`player.filterPreset.${id}`);
  // One label per feed sort mode (the select builds its options at runtime).
  for (const mode of SORT_MODES) keys.add(`feed.sort.${mode}`);
  // One switch label per feed length bucket (built at runtime).
  for (const bucket of BUCKETS) keys.add(`feed.filter.${bucket}`);
  // One option label per playlist watched and duration mode (built at runtime).
  for (const mode of WATCHED_MODES) keys.add(`playlists.watched.${mode}`);
  for (const mode of DURATION_MODES) keys.add(`playlists.duration.${mode}`);
  return keys;
}

const locales = await loadLocales();
const english = locales.en || {};
const used = new Set([...usedKeys(english), ...(await dynamicKeys())]);
let errors = 0;

for (const locale of Object.keys(locales)) {
  const missing = [...used].filter((key) => !(key in locales[locale])).sort();
  if (missing.length) {
    errors += missing.length;
    console.error(`\n✖ "${locale}" is missing ${missing.length} used key(s):`);
    for (const key of missing) console.error(`    ${key}`);
  }
}

const unused = Object.keys(english).filter((key) => !used.has(key)).sort();
if (unused.length) {
  console.warn(`\n! ${unused.length} English key(s) not referenced from code:`);
  for (const key of unused) console.warn(`    ${key}`);
}

console.log('\nLocale coverage (vs English):');
const total = Object.keys(english).length;
for (const [locale, map] of Object.entries(locales)) {
  const have = Object.keys(english).filter((key) => key in map).length;
  console.log(
    `  ${locale.padEnd(3)} ${String(have).padStart(4)} / ${total}  (${Math.round((have / total) * 100)}%)`,
  );
}

if (errors) {
  console.error(`\ni18n check failed: ${errors} missing key(s).`);
  process.exit(1);
}
console.log('\ni18n check passed.');
