import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import en from '../src/i18n/locales/en.js';

register('./stubs/gm-loader.mjs', import.meta.url);

const { registerFeature } = await import('../src/core/features.js');
const { loadSettings, previewSettings, getSettings } = await import('../src/core/settings.js');
const {
  TARGET_LANGUAGES, normalizeCode, resolveTargetLang, targetLanguageRow,
} = await import('../src/features/translate/languages.js');
const { isLangInList, getLanguageSkipReason } = await import('../src/features/translate/filters.js');
const { translationCacheKey, splitTextForTranslation } = await import('../src/features/translate/api.js');
const { translateFields, translateTabs } = await import('../src/features/translate/settings.js');
const {
  PROVIDER_IDS, TRANSLATION_PROVIDERS, getProvider, providerConfigSchema,
} = await import('../src/features/translate/providers/registry.js');
const {
  CACHE_HOURS_MAX, cacheTtlMs, clearCache, getCacheUsageStats, getCached, setCached,
} = await import('../src/features/translate/cache.js');
const { normalizeFields, defaultsOf } = await import('../src/core/schema.js');

registerFeature({ id: 'translate', fields: translateFields() });
loadSettings();

test('target language resolution follows the UI locale only in auto mode', () => {
  assert.equal(resolveTargetLang('auto', 'ru'), 'ru');
  assert.equal(resolveTargetLang('auto', 'zh'), 'zh-CN');
  assert.equal(resolveTargetLang('auto', 'xx'), 'en');
  assert.equal(resolveTargetLang('de', 'ru'), 'de');
  assert.equal(resolveTargetLang('', 'ja'), 'ja');
});

test('language codes are matched by prefix and normalized', () => {
  assert.equal(normalizeCode(' PT_BR '), 'pt-br');
  assert.equal(targetLanguageRow('zh')?.code, 'zh-CN');
  assert.equal(targetLanguageRow('zh-tw')?.code, 'zh-TW');
  assert.equal(targetLanguageRow('pt-BR')?.code, 'pt');
  assert.equal(targetLanguageRow('unknown'), null);
  assert.equal(isLangInList('en-US', ['en']), true);
  assert.equal(isLangInList('en-US', ['en-GB']), false);
  assert.equal(isLangInList('ru', []), false);
});

test('language filters combine the blocklist with an optional allowlist', () => {
  const base = getSettings();
  const withLists = (blocklist, allowlist) => previewSettings({
    ...base,
    translate: { ...base.translate, langBlocklist: blocklist, langAllowlist: allowlist },
  });

  withLists([], []);
  assert.equal(getLanguageSkipReason('de'), null);

  withLists(['de'], []);
  assert.equal(getLanguageSkipReason('de-DE'), 'blocked');
  assert.equal(getLanguageSkipReason('fr'), null);

  withLists([], ['en', 'ru']);
  assert.equal(getLanguageSkipReason('en-US'), null);
  assert.equal(getLanguageSkipReason('de'), 'not-allowed');

  // A block always wins over an allow.
  withLists(['de'], ['de']);
  assert.equal(getLanguageSkipReason('de'), 'blocked');
  assert.equal(getLanguageSkipReason(null), null);
});

test('long text is split on paragraph and sentence boundaries without losing characters', () => {
  const short = 'A short comment.';
  assert.deepEqual(splitTextForTranslation(short, 4000), [short]);
  assert.deepEqual(splitTextForTranslation('   ', 4000), []);

  const paragraph = `${'a'.repeat(50)}\n\n${'b'.repeat(50)}`;
  assert.deepEqual(splitTextForTranslation(paragraph, 60), [`${'a'.repeat(50)}\n\n`, 'b'.repeat(50)]);

  const sentences = Array.from({ length: 40 }, (_, index) => `Sentence number ${index}.`).join(' ');
  const chunks = splitTextForTranslation(sentences, 120);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) assert.ok(chunk.length <= 120, chunk.length);
  assert.equal(chunks.join(''), sentences);

  const cjk = `${'漢'.repeat(70)}。${'字'.repeat(70)}`;
  const cjkChunks = splitTextForTranslation(cjk, 80);
  assert.equal(cjkChunks.join(''), cjk);
  assert.ok(cjkChunks.length > 1);
});

test('a split never cuts a surrogate pair in half', () => {
  // Emoji are two UTF-16 units; a cut between them sends two broken glyphs.
  const emoji = `${'🙂'.repeat(60)} tail`;
  const chunks = splitTextForTranslation(emoji, 41);
  assert.equal(chunks.join(''), emoji);
  for (const chunk of chunks) {
    const first = chunk.charCodeAt(0);
    const last = chunk.charCodeAt(chunk.length - 1);
    assert.ok(!(last >= 0xd800 && last <= 0xdbff), 'chunk must not end on a high surrogate');
    assert.ok(!(first >= 0xdc00 && first <= 0xdfff), 'chunk must not start on a low surrogate');
  }
});

test('every provider declares a valid id and Google needs no credentials', () => {
  assert.equal(PROVIDER_IDS.length, TRANSLATION_PROVIDERS.length);
  assert.equal(new Set(PROVIDER_IDS).size, PROVIDER_IDS.length);
  const google = getProvider('google');
  assert.equal(google.fields.length, 0);
  assert.equal(getProvider('missing').id, 'google');
  for (const provider of TRANSLATION_PROVIDERS) {
    assert.ok(provider.name, provider.id);
    assert.ok(provider.hintKey in en, provider.hintKey);
    for (const field of provider.fields) {
      assert.ok(field.labelKey in en, field.labelKey);
      if (field.hintKey) assert.ok(field.hintKey in en, field.hintKey);
    }
  }

  const schema = providerConfigSchema();
  assert.equal(schema.type, 'record');
  const defaults = defaultsOf({ providerConfig: schema }).providerConfig;
  assert.deepEqual(Object.keys(defaults).sort(), [...PROVIDER_IDS].sort());
  assert.equal(defaults.deepl.plan, 'free');
  assert.equal(defaults.microsoft.region, 'global');
  assert.equal(defaults.openai.model, 'gpt-4o-mini');
  assert.equal(defaults.libretranslate.apiUrl, 'https://libretranslate.com');
});

test('translation defaults stay manual, inline and enabled without a key', () => {
  const fields = translateFields();
  const defaults = normalizeFields(fields, {});
  assert.equal(defaults.enabled, true);
  assert.equal(defaults.provider, 'google');
  assert.equal(defaults.targetLang, 'auto');
  assert.equal(defaults.translateMode, 'manual');
  assert.equal(defaults.displayMode, 'inline');
  assert.equal(defaults.hideErrors, false);
  assert.equal(defaults.nativeComments, true);
  assert.equal(defaults.videoDescription, true);
  assert.equal(defaults.commentKit, true);
  assert.equal(defaults.cacheHours, 24);
  assert.deepEqual(defaults.langAllowlist, []);
  assert.deepEqual(defaults.langBlocklist, []);
});

test('the settings tabs expose every referenced label and unique section ids', async () => {
  const { cacheTab } = await import('../src/features/cache/settings.js');
  const tabs = [...translateTabs(), cacheTab()];
  assert.deepEqual(tabs.map((tab) => tab.id), ['translate', 'cache']);
  assert.equal(tabs[0].icon, 'translate');
  assert.equal(tabs[1].icon, 'clock');
  const sections = new Set();
  for (const tab of tabs) {
    assert.ok(tab.titleKey in en, tab.titleKey);
    for (const section of tab.sections) {
      assert.ok(section.titleKey in en, section.titleKey);
      assert.ok(!sections.has(`${tab.id}:${section.titleKey}`), 'duplicate section');
      sections.add(`${tab.id}:${section.titleKey}`);
      if (section.descKey) assert.ok(section.descKey in en, section.descKey);
    }
  }
});

test('cache lifetime treats zero as off and clamps the maximum', () => {
  assert.equal(CACHE_HOURS_MAX, 168);
  assert.equal(cacheTtlMs(0), 0);
  assert.equal(cacheTtlMs(-3), 0);
  assert.equal(cacheTtlMs(24), 24 * 3600 * 1000);
  assert.equal(cacheTtlMs(999), CACHE_HOURS_MAX * 3600 * 1000);
});

test('the cache stores, returns and clears a translation', () => {
  clearCache();
  const key = translationCacheKey('google', 'Hello', 'ru');
  assert.equal(key, 'tr:google:ru:Hello');
  assert.equal(getCached(key), null);
  setCached(key, { text: 'Привет', detectedSourceLang: 'en' });
  assert.deepEqual(getCached(key), { text: 'Привет', detectedSourceLang: 'en' });
  const stats = getCacheUsageStats();
  assert.equal(stats.enabled, true);
  assert.ok(stats.entryCount >= 1);
  assert.ok(stats.usedBytes > 0);
  assert.ok(stats.pct > 0 && stats.pct <= 100);
  clearCache();
  assert.equal(getCached(key), null);
  assert.equal(getCacheUsageStats().entryCount, 0);
});
