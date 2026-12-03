import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUPPORTED_LOCALES } from '../src/i18n/meta.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const readmePath = (locale) => (locale === 'en' ? 'README.md' : `README.${locale}.md`);

function read(locale) {
  return readFileSync(join(root, readmePath(locale)), 'utf8');
}

function headings(text) {
  return text
    .split('\n')
    .filter((line) => /^#{1,4} /.test(line))
    .map((line) => line.match(/^#+/)[0].length);
}

test('every supported locale has a README translation', () => {
  for (const locale of SUPPORTED_LOCALES) {
    assert.ok(existsSync(join(root, readmePath(locale))), `${readmePath(locale)} is missing`);
  }
});

test('each README mirrors the English heading structure', () => {
  const reference = headings(read('en'));
  assert.ok(reference.includes(1) && reference.includes(4), 'reference README has a full outline');
  for (const locale of SUPPORTED_LOCALES) {
    assert.deepEqual(headings(read(locale)), reference, `${readmePath(locale)} outline differs`);
  }
});

test('the language switcher lists every locale with the current one in bold', () => {
  const blob = 'https://github.com/NemoKing1210/youtube-plus/blob/main';
  for (const locale of SUPPORTED_LOCALES) {
    const text = read(locale);
    const start = text.indexOf('<!-- yp:readme -->');
    const end = text.indexOf('<!-- /yp:readme -->');
    assert.ok(start >= 0 && end > start, `${readmePath(locale)} has no generated header block`);
    const header = text.slice(start, end);
    const switcher = header
      .split('\n')
      .find((line) => line.includes('·') && line.includes('README.'));
    assert.ok(switcher, `${readmePath(locale)} has no language switcher in the generated header`);
    for (const other of SUPPORTED_LOCALES) {
      if (other === locale) continue;
      const target = `(${blob}/${readmePath(other)})`;
      assert.ok(switcher.includes(target), `${readmePath(locale)} switcher misses ${target}`);
    }
    const bold = switcher.match(/\*\*([^*]+)\*\*/g) || [];
    assert.equal(bold.length, 1, `${readmePath(locale)} switcher must bold exactly one language`);
    assert.ok(!switcher.includes(`(${blob}/${readmePath(locale)})`), `${readmePath(locale)} links to itself`);
  }
});

test('every README carries one generated header and the More Plus scripts section', () => {
  for (const locale of SUPPORTED_LOCALES) {
    const text = read(locale);
    assert.equal(text.split('<!-- yp:readme -->').length, 2, `${readmePath(locale)} marker count`);
    assert.equal(text.split('<!-- /yp:readme -->').length, 2, `${readmePath(locale)} marker count`);
    assert.match(text, /^## .*Plus.*$/m, `${readmePath(locale)} has no More Plus scripts section`);
  }
});

test('translated READMEs keep the install URL and the shared English docs', () => {
  const install = 'https://raw.githubusercontent.com/NemoKing1210/youtube-plus/main/youtube-plus.user.js';
  for (const locale of SUPPORTED_LOCALES) {
    const text = read(locale);
    assert.ok(text.includes(install), `${readmePath(locale)} lost the install URL`);
    for (const doc of ['docs/ARCHITECTURE.md', 'docs/DEVELOPMENT.md', 'CONTRIBUTING.md', 'SECURITY.md', 'TODO.md', 'LICENSE']) {
      assert.ok(text.includes(`(${doc})`), `${readmePath(locale)} lost the link to ${doc}`);
    }
  }
});

test('every README shows the same badges and the current version', () => {
  const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const badges = ['actions/workflows/ci.yml/badge.svg', 'website-nemoking1210.github.io', 'Install-userscript', 'License-MIT', 'version-'];
  for (const locale of SUPPORTED_LOCALES) {
    const text = read(locale);
    for (const badge of badges) {
      assert.ok(text.includes(badge), `${readmePath(locale)} misses the ${badge} badge`);
    }
    assert.ok(text.includes(`version-${version}-`), `${readmePath(locale)} version badge is not ${version}`);
    assert.ok(text.includes(`\`${version}\``), `${readmePath(locale)} status line is not ${version}`);
  }
});
