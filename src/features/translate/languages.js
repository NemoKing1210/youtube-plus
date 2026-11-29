/**
 * Target languages offered by the translation settings (Google Translate
 * codes). `name` is the native label shown in the picker.
 */
export const TARGET_LANGUAGES = Object.freeze([
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'uk', name: 'Українська', flag: '🇺🇦' },
  { code: 'be', name: 'Беларуская', flag: '🇧🇾' },
  { code: 'zh-CN', name: '中文（简体）', flag: '🇨🇳' },
  { code: 'zh-TW', name: '中文（繁體）', flag: '🇹🇼' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'ko', name: '한국어', flag: '🇰🇷' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'pt', name: 'Português', flag: '🇧🇷' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'pl', name: 'Polski', flag: '🇵🇱' },
  { code: 'nl', name: 'Nederlands', flag: '🇳🇱' },
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
  { code: 'he', name: 'עברית', flag: '🇮🇱' },
  { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'bn', name: 'বাংলা', flag: '🇧🇩' },
  { code: 'th', name: 'ไทย', flag: '🇹🇭' },
  { code: 'vi', name: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'id', name: 'Bahasa Indonesia', flag: '🇮🇩' },
  { code: 'ms', name: 'Bahasa Melayu', flag: '🇲🇾' },
  { code: 'sv', name: 'Svenska', flag: '🇸🇪' },
  { code: 'no', name: 'Norsk', flag: '🇳🇴' },
  { code: 'da', name: 'Dansk', flag: '🇩🇰' },
  { code: 'fi', name: 'Suomi', flag: '🇫🇮' },
  { code: 'cs', name: 'Čeština', flag: '🇨🇿' },
  { code: 'sk', name: 'Slovenčina', flag: '🇸🇰' },
  { code: 'ro', name: 'Română', flag: '🇷🇴' },
  { code: 'hu', name: 'Magyar', flag: '🇭🇺' },
  { code: 'el', name: 'Ελληνικά', flag: '🇬🇷' },
  { code: 'bg', name: 'Български', flag: '🇧🇬' },
  { code: 'sr', name: 'Српски', flag: '🇷🇸' },
  { code: 'hr', name: 'Hrvatski', flag: '🇭🇷' },
  { code: 'lt', name: 'Lietuvių', flag: '🇱🇹' },
  { code: 'lv', name: 'Latviešu', flag: '🇱🇻' },
  { code: 'et', name: 'Eesti', flag: '🇪🇪' },
  { code: 'fa', name: 'فارسی', flag: '🇮🇷' },
]);

/** UI locale → a sensible translation target when the setting is `auto`. */
const LOCALE_TO_LANGUAGE = {
  en: 'en',
  ru: 'ru',
  zh: 'zh-CN',
  es: 'es',
  pt: 'pt',
  de: 'de',
  fr: 'fr',
  ja: 'ja',
};

/** Resolve `auto` to the active UI language, or return the explicit code. */
export function resolveTargetLang(preference, uiLocale = 'en') {
  if (preference && preference !== 'auto') return preference;
  return LOCALE_TO_LANGUAGE[uiLocale] || 'en';
}

/** The picker row for a code, if it is a known target language. */
export function targetLanguageRow(code) {
  const normalized = normalizeCode(code);
  if (!normalized) return null;
  return (
    TARGET_LANGUAGES.find((row) => normalizeCode(row.code) === normalized) ||
    TARGET_LANGUAGES.find((row) => normalized.startsWith(`${normalizeCode(row.code)}-`)) ||
    (normalized.startsWith('zh')
      ? TARGET_LANGUAGES.find((row) => row.code === 'zh-CN')
      : null) ||
    null
  );
}

/** Lower-case, underscore-free language code used by every list comparison. */
export function normalizeCode(value) {
  return String(value || '').trim().toLowerCase().replace(/_/g, '-');
}
