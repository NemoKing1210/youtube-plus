import { cfg } from './config.js';
import { normalizeCode } from './languages.js';

/**
 * Settings arrays are replaced (not mutated) on save, so their identity is a
 * cheap cache key: normalization runs once per saved value instead of on
 * every comment.
 */
let blockSource = null;
let blockList = null;
let allowSource = null;
let allowList = null;

function normalizedLists() {
  const config = cfg();
  if (config.langBlocklist !== blockSource) {
    blockSource = config.langBlocklist;
    blockList = Array.isArray(config.langBlocklist)
      ? config.langBlocklist.map(normalizeCode).filter(Boolean)
      : [];
  }
  if (config.langAllowlist !== allowSource) {
    allowSource = config.langAllowlist;
    allowList = Array.isArray(config.langAllowlist)
      ? config.langAllowlist.map(normalizeCode).filter(Boolean)
      : [];
  }
  return { block: blockList, allow: allowList };
}

/** Whether `detected` matches any code in `list` (prefix-aware: en matches en-US). */
export function isLangInList(detected, list) {
  const value = normalizeCode(detected);
  if (!value || !Array.isArray(list) || !list.length) return false;
  return list.some((item) => {
    const code = normalizeCode(item);
    if (!code) return false;
    return value === code || value.startsWith(`${code}-`);
  });
}

/**
 * @param {string | null | undefined} detected
 * @returns {'blocked' | 'not-allowed' | null}
 */
export function getLanguageSkipReason(detected) {
  if (!detected) return null;
  const { block, allow } = normalizedLists();
  if (isLangInList(detected, block)) return 'blocked';
  if (allow.length && !isLangInList(detected, allow)) return 'not-allowed';
  return null;
}
