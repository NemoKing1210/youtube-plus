/**
 * RFC 4180 helpers shared by every export.
 *
 * A spreadsheet reads a leading BOM as UTF-8, so non-Latin names survive the
 * round trip; the formula guard keeps a channel or comment name that starts
 * with `=`, `+`, `-` or `@` from being evaluated as a formula. A column the
 * exporter generated itself (a handle, for example) can opt out of the guard.
 */

export const BOM = '﻿';

export function csvCell(value, { guard = true } = {}) {
  let cell = String(value ?? '');
  if (guard && typeof value === 'string' && /^[\t\r\n]|^\s*[=+\-@]/u.test(cell)) {
    cell = `'${cell}`;
  }
  return /[",\r\n]/u.test(cell) ? `"${cell.replaceAll('"', '""')}"` : cell;
}

/**
 * A full CSV document, or an empty string when there is nothing to export.
 * `trustedColumns` lists indexes whose values the exporter built and which
 * therefore do not need the formula guard.
 */
export function toCsv(rows, { trustedColumns = [] } = {}) {
  if (!rows.length) return '';
  const trusted = new Set(trustedColumns);
  const body = rows
    .map((row) => row.map((value, index) => csvCell(value, { guard: !trusted.has(index) })).join(','))
    .join('\r\n');
  return `${BOM}${body}\r\n`;
}
