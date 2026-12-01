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
  for (const locale of SUPPORTED_LOCALES) {
    const lines = read(locale).split('\n');
    const index = lines.findIndex((line) => line.includes('·') && line.includes('README.'));
    assert.ok(index > 1 && index < 8, `${readmePath(locale)} has no language switcher under the title`);
    const switcher = lines[index];
    for (const other of SUPPORTED_LOCALES) {
      if (other === locale) continue;
      const target = `(${readmePath(other)})`;
      assert.ok(switcher.includes(target), `${readmePath(locale)} switcher misses ${target}`);
    }
    const bold = switcher.match(/\*\*([^*]+)\*\*/g) || [];
    assert.equal(bold.length, 1, `${readmePath(locale)} switcher must bold exactly one language`);
    assert.ok(!switcher.includes(`(${readmePath(locale)})`), `${readmePath(locale)} links to itself`);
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
  const badges = ['actions/workflows/ci.yml/badge.svg', 'Install-userscript', 'License-MIT', 'version-'];
  for (const locale of SUPPORTED_LOCALES) {
    const text = read(locale);
    for (const badge of badges) {
      assert.ok(text.includes(badge), `${readmePath(locale)} misses the ${badge} badge`);
    }
    assert.ok(text.includes(`version-${version}-`), `${readmePath(locale)} version badge is not ${version}`);
    assert.ok(text.includes(`\`${version}\``), `${readmePath(locale)} status line is not ${version}`);
  }
});
