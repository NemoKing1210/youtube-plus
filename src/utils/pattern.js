const MAX_PATTERN_LENGTH = 200;

export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Keep user patterns responsive while matching on the page's main thread. */
export function expensivePattern(pattern) {
  const tokens = pattern.match(/\\.|\[(?:\\.|[^\]\\])*\]|\(\?:|\(\?<[\p{L}\p{N}_]+>|\{\d+(?:,\d*)?\}|./gu) || [];
  let repeats = 0;
  let optional = 0;
  for (const [index, token] of tokens.entries()) {
    if (/^\\[1-9k]$/u.test(token) || token === '?' && tokens[index - 1] === '(') return true;
    if (!/^[*+?{]/u.test(token) || (token === '?' && /^[*+?{]/u.test(tokens[index - 1]))) continue;
    if (tokens[index - 1] === ')' || /^\{\d{4,}|,\d{4,}\}/u.test(token)) return true;
    if (token === '?') optional++;
    else if (/[,*+]/u.test(token)) repeats++;
  }
  return repeats > 1 || optional > 8;
}

export function makeMatcher(value, regex = false, flags = 'iu') {
  const text = String(value ?? '').trim();
  if (!text) return { pattern: null, error: false };
  if (regex) {
    try {
      if (text.length <= MAX_PATTERN_LENGTH && !expensivePattern(text)) {
        return { pattern: new RegExp(text, flags), error: false };
      }
    } catch {
      // Invalid input remains usable as a literal.
    }
  }
  return { pattern: new RegExp(escapeRegex(text), flags), error: regex };
}
