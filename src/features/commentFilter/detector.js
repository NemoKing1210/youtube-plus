import { Codes, logError } from '../../core/debug.js';
import { RULES, ruleLabelKey } from './rules.js';

export const DEFAULT_THRESHOLD = 4;

const MAX_CACHE = 500;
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

export function createDetector(config = {}) {
  const threshold = Number(config.threshold) || DEFAULT_THRESHOLD;
  const allow = new Set((config.allowAuthors || [])
    .map(normalizeAuthor)
    .map((author) => author.normalized)
    .filter(Boolean));
  const failedRules = new Set();
  const cache = new Map();
  const customErrors = new Map();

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

  function classify(comment = {}) {
    const { author, text, privileged = false } = comment;
    const authorInput = normalizeAuthor(author);
    if (!authorInput.raw) return { ready: false };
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
