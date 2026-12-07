/** Text and JSON reports for copy and download. */

import { SCRIPT_NAME } from '../../core/constants.js';
import { getStartedAt } from '../../core/logger.js';
import { formatTime, summarize } from './view.js';

const iso = (value) => {
  const date = value instanceof Date ? value : new Date(value ?? Date.now());
  try {
    return date.toISOString();
  } catch {
    return String(value ?? '');
  }
};

const plural = (count, word) => `${count} ${word}`;

function entryLines(entry) {
  const level = String(entry.level ?? '').toUpperCase().padEnd(5);
  const area = `[${entry.area ?? 'core'}]`;
  const code = entry.code ? ` [${entry.code}]` : '';
  const repeats = entry.repeats > 1 ? ` ×${entry.repeats}` : '';
  const lines = [`${formatTime(entry.time)} ${level} ${area}${code} ${entry.message}${repeats}`];
  if (entry.details != null) {
    try {
      lines.push(`  details: ${JSON.stringify(entry.details)}`);
    } catch {
      lines.push('  details: [unserializable]');
    }
  }
  if (entry.stack) lines.push(`  stack: ${entry.stack}`);
  return lines;
}

export function reportText(entries, { context = {}, config = {}, exportedAt } = {}) {
  const counts = summarize(entries);
  const lines = [
    `${SCRIPT_NAME} ${context.version ?? ''} — diagnostic log`,
    `Exported: ${iso(exportedAt)}`,
    `Page: ${context.url ?? ''}`,
    `Locale: ${context.locale ?? ''}`,
    `Manager: ${context.manager ?? ''}`,
    `Level: ${config.level ?? ''} (console: ${config.console ? 'on' : 'off'}, limit: ${config.limit ?? ''})`,
    `Session: started ${iso(getStartedAt())} — ${plural(counts.total, 'entries')} (${plural(counts.error, 'error')}, ${plural(counts.warn, 'warn')})`,
    '---',
  ];
  for (const entry of entries) {
    try {
      lines.push(...entryLines(entry));
    } catch {
      lines.push('[unserializable entry]');
    }
  }
  return lines.join('\n');
}

export function reportJson(entries, { context = {}, config = {}, exportedAt } = {}) {
  return JSON.stringify(
    {
      meta: {
        script: SCRIPT_NAME,
        version: context.version ?? '',
        exportedAt: iso(exportedAt),
        page: context.url ?? '',
        locale: context.locale ?? '',
        manager: context.manager ?? '',
        level: config.level ?? '',
        console: Boolean(config.console),
        limit: config.limit ?? 0,
        startedAt: iso(getStartedAt()),
        counts: summarize(entries),
      },
      entries,
    },
    null,
    2,
  );
}

const pad = (value) => String(value).padStart(2, '0');

/** `youtube-plus-log-YYYY-MM-DD-HHMM.<extension>` in local time. */
export function fileName(extension, date = new Date()) {
  const at = date instanceof Date ? date : new Date(date);
  const day = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  const time = `${pad(at.getHours())}${pad(at.getMinutes())}`;
  return `youtube-plus-log-${day}-${time}.${extension}`;
}
