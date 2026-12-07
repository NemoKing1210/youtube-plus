import test from 'node:test';
import assert from 'node:assert/strict';
import { reportJson, reportText, fileName } from '../src/features/logging/format.js';

const context = {
  version: '0.47.0',
  url: 'https://www.youtube.com/watch?v=abc',
  locale: 'en',
  page: 'watch',
  manager: 'Tampermonkey 5.3.0',
};
const config = { level: 'info', console: true, limit: 1000 };
const entries = [
  { id: 1, time: 0, level: 'error', area: 'player', message: 'failed', code: 'YP-1201', details: { error: { message: 'boom' } }, stack: 'Error: boom\n at x', repeats: 1 },
  { id: 2, time: 1000, level: 'warn', area: 'translate', message: 'slow', code: 'YP-1801', details: null, stack: null, repeats: 3 },
];

test('the text report carries the header, counts and entries', () => {
  const text = reportText(entries, { context, config, exportedAt: new Date('2026-12-07T12:00:00Z') });
  assert.match(text, /YouTube Plus 0\.47\.0/);
  assert.match(text, /Page: https:\/\/www\.youtube\.com\/watch\?v=abc/);
  assert.match(text, /2 entries \(1 error, 1 warn\)/);
  assert.match(text, /YP-1201/);
  assert.match(text, /×3/);
  assert.match(text, /stack:/);
});

test('the JSON report is parseable and keeps the entry shape', () => {
  const report = JSON.parse(reportJson(entries, { context, config }));
  assert.equal(report.meta.version, '0.47.0');
  assert.equal(report.meta.counts.error, 1);
  assert.equal(report.entries.length, 2);
  assert.equal(report.entries[0].code, 'YP-1201');
});

test('the file name is dated and has the requested extension', () => {
  assert.match(fileName('txt', new Date('2026-12-07T12:34:00Z')), /^youtube-plus-log-2026-12-07-\d{4}\.txt$/);
});
