import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARTIFACT_FILES } from './lib/artifacts.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

function hash(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

for (const name of ARTIFACT_FILES) {
  const built = join(dist, name);
  const install = join(root, name);
  if (!existsSync(built) || !existsSync(install)) {
    console.error(`verify-artifacts: missing ${name}; run npm run build`);
    process.exit(1);
  }
  if (hash(built) !== hash(install)) {
    console.error(`verify-artifacts: ${name} differs from dist/${name}`);
    process.exit(1);
  }
  console.log(`ok  dist ↔ root  ${name}`);
}

const readable = readFileSync(join(root, 'youtube-plus.user.js'), 'utf8');
const minified = readFileSync(join(root, 'youtube-plus.user.min.js'), 'utf8');

function longestLine(text) {
  let max = 0;
  for (const line of text.split('\n')) {
    if (line.length > max) max = line.length;
  }
  return max;
}

// Greasy Fork rejects minified code, so the artifact published from the
// repository must keep its readable formatting.
const MAX_READABLE_LINE = 5_000;

if (longestLine(readable) > MAX_READABLE_LINE) {
  console.error('verify-artifacts: youtube-plus.user.js looks minified; Greasy Fork requires readable code');
  process.exit(1);
}
if (longestLine(minified) < MAX_READABLE_LINE) {
  console.error('verify-artifacts: youtube-plus.user.min.js does not look minified');
  process.exit(1);
}
if (Buffer.byteLength(minified) >= Buffer.byteLength(readable)) {
  console.error('verify-artifacts: youtube-plus.user.min.js is not smaller than the readable build');
  process.exit(1);
}
console.log('ok  readable     not minified');
console.log('ok  minified     smaller than readable');

function userscriptHeader(text) {
  const end = text.indexOf('// ==/UserScript==');
  return end === -1 ? '' : text.slice(0, end);
}

function headerValue(header, key) {
  return header.match(new RegExp(`^// @${key}\\s+(\\S+)`, 'm'))?.[1] ?? '';
}

const readableHeader = userscriptHeader(readable);
const minHeader = userscriptHeader(minified);

if (!readableHeader || !minHeader) {
  console.error('verify-artifacts: a userscript header is missing');
  process.exit(1);
}

for (const key of ['name', 'namespace', 'version']) {
  if (headerValue(readableHeader, key) !== headerValue(minHeader, key)) {
    console.error(`verify-artifacts: @${key} differs between the readable and minified builds`);
    process.exit(1);
  }
  console.log(`ok  @${key.padEnd(10)} both builds`);
}

for (const [label, header, name] of [
  ['readable', readableHeader, 'youtube-plus.user.js'],
  ['minified', minHeader, 'youtube-plus.user.min.js'],
]) {
  for (const key of ['updateURL', 'downloadURL']) {
    if (!headerValue(header, key).endsWith(`/${name}`)) {
      console.error(`verify-artifacts: ${name} has an unexpected @${key}`);
      process.exit(1);
    }
  }
  console.log(`ok  ${label.padEnd(10)} updates itself`);
}

const EXPECTED_GRANTS = ['GM_getValue', 'GM_info', 'GM_notification', 'GM_registerMenuCommand', 'GM_setValue', 'GM_xmlhttpRequest'];
const EXPECTED_CONNECT = [
  'api-free.deepl.com',
  'api.cognitive.microsofttranslator.com',
  'api.deepl.com',
  'api.openai.com',
  'libretranslate.com',
  'returnyoutubedislikeapi.com',
  'translate.api.cloud.yandex.net',
  'translate.googleapis.com',
  'www.youtube.com',
];
const meta = readFileSync(join(root, 'youtube-plus.meta.js'), 'utf8');

for (const [key, expected] of [['grant', EXPECTED_GRANTS], ['connect', EXPECTED_CONNECT]]) {
  const values = [...meta.matchAll(new RegExp(`^// @${key}\\s+(\\S+)`, 'gm'))]
    .map((match) => match[1]).sort();
  if (JSON.stringify(values) !== JSON.stringify(expected)) {
    console.error(`verify-artifacts: unexpected @${key}: ${values.join(', ') || 'none'}`);
    process.exit(1);
  }
  console.log(`ok  ${key.padEnd(12)} ${values.length}/${expected.length} expected`);
}
