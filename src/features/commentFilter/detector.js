import { Codes, logError } from '../../core/debug.js';
import { escapeRegex, expensivePattern } from '../../utils/pattern.js';
import { RULES, ruleLabelKey } from './rules.js';

export const DEFAULT_THRESHOLD = 4;

/**
 * Classification memo. One render pass classifies every loaded comment twice
 * (the visible list, then the filtered count), and a video can load far more
 * comments than this; a cap below the page size made each pass evict the
 * previous one and re-run every rule. Sized for a full 2000-comment cache plus
 * headroom, which is still a few hundred KB of small result objects.
 */
const MAX_CACHE = 4096;
const MAX_CUSTOM_PATTERN = 200;
const INVISIBLE = /[​-‍﻿­️]/gu;

export function cleanText(value) {
  return String(value ?? '').trim().normalize('NFKC').replace(INVISIBLE, '').replace(/\s+/gu, ' ');
}

export function normalizeText(value) {
  return cleanText(value).toLowerCase();
}

export function normalizeAuthor(value) {
  let raw = cleanText(value).replace(/^@/u, '');
  const quoted = raw.match(/^(["'])(.*)\1$/u);
  if (quoted) raw = quoted[2];
  return { raw, normalized: raw.toLowerCase() };
}

/**
 * Compile one user rule into an inert-on-error matcher.
 * The `field` is ignored here; the detector chooses the input.
 * @returns {{ok: true, test: (input: {raw: string, normalized: string}) => boolean}
 *   | {ok: false, error: 'empty'|'invalid'|'unsafe'}}
 */
export function compileCustomRule(rule = {}) {
  const raw = String(rule.pattern ?? '');
  if (!raw.trim()) return { ok: false, error: 'empty' };

  if (rule.match === 'regex') {
    if (raw.length > MAX_CUSTOM_PATTERN) return { ok: false, error: 'invalid' };
    if (expensivePattern(raw)) return { ok: false, error: 'unsafe' };
    let regex;
    try {
      regex = new RegExp(raw, 'iu');
    } catch {
      return { ok: false, error: 'invalid' };
    }
    return { ok: true, test: (input) => regex.test(input.normalized) };
  }

  const pattern = normalizeText(raw);
  if (!pattern) return { ok: false, error: 'empty' };
  if (rule.match === 'word') {
    let word;
    try {
      word = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegex(pattern)}(?:$|[^\\p{L}\\p{N}])`, 'u');
    } catch {
      return { ok: false, error: 'invalid' };
    }
    return { ok: true, test: (input) => word.test(input.normalized) };
  }
  if (rule.match === 'exact') {
    return { ok: true, test: (input) => input.normalized === pattern };
  }
  return { ok: true, test: (input) => input.normalized.includes(pattern) };
}

export function createDetector(config = {}) {
  const threshold = Number(config.threshold) || DEFAULT_THRESHOLD;
  const allow = new Set((config.allowAuthors || [])
    .map(normalizeAuthor)
    .map((author) => author.normalized)
    .filter(Boolean));
  const failedRules = new Set();
  const cache = new Map();
  const customErrors = new Map();
  const customRules = [];

  (config.custom || []).forEach((rule, index) => {
    if (!rule || rule.on === false) return;
    const compiled = compileCustomRule(rule);
    if (!compiled.ok) {
      customErrors.set(index, compiled.error);
      return;
    }
    const weight = Number(rule.weight);
    customRules.push({
      key: `custom:${index}`,
      id: `custom:${index}`,
      weight: Number.isFinite(weight) ? weight : 0,
      field: rule.field,
      label: rule.label || '',
      test: compiled.test,
    });
  });

  const testRule = (rule, input) => {
    try {
      return rule.test(input) === true;
    } catch (error) {
      if (!failedRules.has(rule.key)) {
        failedRules.add(rule.key);
        logError(Codes.COMMENT_FILTER, 'comment filter rule failed', { error, rule });
      }
      return false;
    }
  };

  function classify(comment = {}, options = {}) {
    const { author, text, privileged = false } = comment;
    const authorInput = normalizeAuthor(author);
    // A native/panel comment shell without an author is never classified. Only
    // the settings preview opts in to classify text-only input.
    if (!authorInput.raw && options.allowMissingAuthor !== true) return { ready: false };
    const textInput = { raw: cleanText(text), normalized: normalizeText(text) };

    const key = `${privileged ? 1 : 0}\u0000${authorInput.raw}\u0000${textInput.normalized}`;
    if (cache.has(key)) {
      const cached = cache.get(key);
      cache.delete(key);
      cache.set(key, cached);
      return cached;
    }

    const matches = [];
    let score = 0;
    for (const rule of RULES) {
      if (config.builtin?.[rule.key] !== true) continue;
      const input = rule.field === 'text' ? textInput : authorInput;
      if (!testRule(rule, input)) continue;
      score += rule.weight;
      matches.push({
        id: `builtin:${rule.key}`,
        weight: rule.weight,
        field: rule.field,
        labelKey: ruleLabelKey(rule),
      });
    }

    for (const rule of customRules) {
      const inputs = rule.field === 'text'
        ? [textInput]
        : rule.field === 'both' ? [authorInput, textInput] : [authorInput];
      if (!inputs.some((input) => testRule(rule, input))) continue;
      score += rule.weight;
      matches.push({
        id: rule.id,
        weight: rule.weight,
        field: rule.field,
        label: rule.label,
      });
    }

    const exempt = allow.has(authorInput.normalized)
      ? 'allowed'
      : (privileged && config.exemptPrivileged ? 'privileged' : '');
    const filtered = !exempt && score >= threshold;
    const percent = score <= 0 ? 0 : Math.min(100, Math.round((score / (threshold + 2)) * 100));
    const result = { ready: true, score, filtered, exempt, percent, matches };

    cache.set(key, result);
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
    return result;
  }

  return { classify, customErrors };
}
