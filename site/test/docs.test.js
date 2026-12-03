import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BLOB_BASE, RAW_BASE } from '../lib/config.js';
import { README_SECTIONS } from '../lib/sections.js';
import { parseDocs, rewriteHref, rewriteImage, stripGeneratedHeader } from '../lib/docs.js';
import { SUPPORTED_LOCALES } from '../../src/i18n/meta.js';

const readme = (code) =>
  readFileSync(
    fileURLToPath(new URL(`../../${code === 'en' ? 'README.md' : `README.${code}.md`}`, import.meta.url)),
    'utf8',
  );

test('relative links become GitHub blob links', () => {
  assert.equal(
    rewriteHref('docs/ARCHITECTURE.md#verifying-selectors', { blobBase: BLOB_BASE }),
    `${BLOB_BASE}/docs/ARCHITECTURE.md#verifying-selectors`,
  );
  assert.equal(rewriteHref('LICENSE', { blobBase: BLOB_BASE }), `${BLOB_BASE}/LICENSE`);
  assert.equal(rewriteHref('README.ru.md', { blobBase: BLOB_BASE }), `${BLOB_BASE}/README.ru.md`);
  assert.equal(rewriteHref('https://www.youtube.com', { blobBase: BLOB_BASE }), 'https://www.youtube.com');
  assert.equal(rewriteHref('#install', { blobBase: BLOB_BASE }), '#install');
  assert.equal(rewriteHref('mailto:a@b.c', { blobBase: BLOB_BASE }), 'mailto:a@b.c');
});

test('raw screenshot URLs become local asset URLs', () => {
  assert.equal(
    rewriteImage(`${RAW_BASE}/docs/screenshots/watch-page.png`, {
      rawBase: RAW_BASE,
      assetBase: '/youtube-plus/assets/',
    }),
    '/youtube-plus/assets/screenshots/watch-page.png',
  );
  assert.equal(
    rewriteImage('https://example.com/a.png', { rawBase: RAW_BASE, assetBase: '/youtube-plus/assets/' }),
    'https://example.com/a.png',
  );
});

test('every raw form of a repository screenshot becomes a local asset', () => {
  const options = { rawBase: RAW_BASE, assetBase: '/youtube-plus/assets/' };
  for (const src of [
    `${RAW_BASE}/docs/screenshots/watch-page.png`,
    'https://raw.githubusercontent.com/NemoKing1210/youtube-plus/refs/heads/main/docs/screenshots/watch-page.png',
    'https://raw.githubusercontent.com/NemoKing1210/youtube-plus/v0.43.2/docs/screenshots/watch-page.png',
    'docs/screenshots/watch-page.png',
    './docs/screenshots/watch-page.png',
    '/docs/screenshots/watch-page.png',
  ]) {
    assert.equal(rewriteImage(src, options), '/youtube-plus/assets/screenshots/watch-page.png', src);
  }
  assert.equal(
    rewriteImage('https://raw.githubusercontent.com/other/repo/main/docs/screenshots/x.png', options),
    'https://raw.githubusercontent.com/other/repo/main/docs/screenshots/x.png',
  );
});

test('root-relative hrefs keep a single slash after the blob base', () => {
  const options = { blobBase: BLOB_BASE };
  assert.equal(rewriteHref('/docs/ARCHITECTURE.md', options), `${BLOB_BASE}/docs/ARCHITECTURE.md`);
  assert.equal(rewriteHref('./LICENSE', options), `${BLOB_BASE}/LICENSE`);
  assert.equal(rewriteHref('//example.com/x', options), '//example.com/x');
});

test('generated header is stripped and required', () => {
  const text = '# YouTube Plus\n\n<!-- yp:readme -->\nbadge\n<!-- /yp:readme -->\n\n## Updates\n';
  assert.equal(stripGeneratedHeader(text).includes('<!-- yp:readme -->'), false);
  assert.throws(() => stripGeneratedHeader('# YouTube Plus\n'), /yp:readme/);
  assert.throws(
    () => stripGeneratedHeader('<!-- yp:readme -->x<!-- /yp:readme --><!-- yp:readme -->y<!-- /yp:readme -->'),
    /yp:readme/,
  );
});

test('all localized READMEs parse to the same canonical heading ids', () => {
  const top = README_SECTIONS.filter((s) => s.level === 2).map((s) => s.id);
  for (const code of SUPPORTED_LOCALES) {
    const { html, toc } = parseDocs(readme(code), { locale: code, basePath: '/youtube-plus/' });
    assert.deepEqual(toc.map((section) => section.id), top);
    for (const section of README_SECTIONS) {
      assert.ok(html.includes(`id="${section.id}"`), `${code}: ${section.id}`);
    }
    assert.ok(!html.includes(`${RAW_BASE}/docs/screenshots`), code);
    assert.ok(html.includes('/youtube-plus/assets/screenshots/'), code);
  }
});

test('h4 groups nest under their h3 parent in the toc', () => {
  const { toc } = parseDocs(readme('en'), { locale: 'en' });
  const features = toc.find((section) => section.id === 'features');
  const interfaceEntry = features.children.find((entry) => entry.id === 'interface');
  assert.deepEqual(interfaceEntry.children.map((child) => child.id), ['layout', 'video-cards', 'appearance']);
  const settings = toc.find((section) => section.id === 'settings');
  assert.equal(settings.children.length, 0);
});

test('English heading text must match the section map', () => {
  const markdown = readme('en').replace('## Settings', '## Preferences');
  assert.throws(() => parseDocs(markdown, { locale: 'en' }), /Preferences|Settings/);
});

test('a removed required heading fails the build', () => {
  const markdown = readme('en').replace('### Translation', '');
  assert.throws(() => parseDocs(markdown, { locale: 'en' }), /heading|Translation/i);
});

test('an unexpected extra heading fails the build', () => {
  const markdown = readme('en').replace('## Contributing', '## Contributing\n\n### Extra');
  assert.throws(() => parseDocs(markdown, { locale: 'en' }), /heading|Extra/i);
});
