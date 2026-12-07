import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const { gmRequest } = await import('../src/core/http.js');
const { logHttp } = await import('../src/core/http-log.js');
const { __setRequest } = await import('./stubs/gm-client.mjs');
const { configure, clear, getEntries } = await import('../src/core/logger.js');

// The InnerTube source is a separate, not-yet-merged feature. Only its own
// tree carries it; the HTTP breadcrumb test still guards the wrapper there.
const innertubeUrl = new URL('../src/features/commentKit/innertube-source.js', import.meta.url);
const { requestNext } = existsSync(innertubeUrl)
  ? await import(innertubeUrl.href)
  : { requestNext: null };

const reset = () => {
  clear();
  configure({ level: 'debug', console: true, limit: 1000 });
  __setRequest(null);
};
const httpEntries = () => getEntries().filter((entry) => entry.area === 'http');

test('logHttp keeps host, path and status but never the query', () => {
  reset();
  logHttp({ method: 'POST', url: '/youtubei/v1/next?secret=1', status: 200, started: Date.now() });
  const [entry] = httpEntries();
  assert.equal(entry.level, 'debug');
  assert.equal(entry.details.host, 'www.youtube.com');
  assert.equal(entry.details.path, '/youtubei/v1/next');
  assert.equal(entry.details.status, 200);
  assert.equal(JSON.stringify(entry.details).includes('secret=1'), false);
});

test('failures are info and expected misses are debug', () => {
  reset();
  logHttp({ url: 'https://a.test/x', status: 500, started: Date.now(), outcome: 'http-error' });
  logHttp({ url: 'https://a.test/x', status: 0, started: Date.now(), outcome: 'network' });
  logHttp({ url: 'https://a.test/x', status: 404, started: Date.now(), outcome: 'expected' });
  logHttp({ url: 'https://a.test/x', status: 0, started: Date.now(), outcome: 'abort' });
  assert.deepEqual(httpEntries().map((entry) => entry.level), ['info', 'info', 'debug', 'debug']);
});

test('gmRequest records success and drops the response body on failure', async () => {
  reset();
  __setRequest((options) => {
    options.onload({ status: 200, response: { ok: true }, responseText: '{"ok":true}' });
    return {};
  });
  await gmRequest({ url: 'https://returnyoutubedislikeapi.com/votes?videoId=x' });
  assert.equal(httpEntries()[0].details.status, 200);

  clear();
  __setRequest((options) => {
    options.onload({ status: 500, responseText: 'secret response body' });
    return {};
  });
  await assert.rejects(gmRequest({ url: 'https://a.test/x' }));
  const [entry] = httpEntries();
  assert.equal(entry.level, 'info');
  assert.equal(entry.details.status, 500);
  assert.equal(JSON.stringify(entry).includes('secret response body'), false);
});

test('allow404 resolves null and logs a debug expected miss', async () => {
  reset();
  __setRequest((options) => {
    options.onload({ status: 404, responseText: '' });
    return {};
  });
  assert.equal(await gmRequest({ url: 'https://a.test/x', allow404: true }), null);
  assert.equal(httpEntries()[0].level, 'debug');
});

test('transport failures and aborts are recorded', async () => {
  reset();
  __setRequest((options) => { options.onerror(); return {}; });
  await assert.rejects(gmRequest({ url: 'https://a.test/x' }));
  __setRequest((options) => { options.ontimeout(); return {}; });
  await assert.rejects(gmRequest({ url: 'https://a.test/x' }));
  __setRequest((options) => { options.onabort(); return {}; });
  await assert.rejects(gmRequest({ url: 'https://a.test/x' }));
  assert.deepEqual(httpEntries().map((entry) => entry.level), ['info', 'info', 'debug']);
});

test('the InnerTube fetch records success, HTTP failure and abort', {
  skip: !requestNext && 'innertube-source is not part of this tree',
}, async () => {
  reset();
  const original = globalThis.fetch;
  const doc = { scripts: [{ textContent: 'var x={"INNERTUBE_CLIENT_VERSION":"2.1"};' }] };
  try {
    globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) });
    await requestNext('token', { doc, language: 'en' });
    assert.equal(httpEntries()[0].level, 'debug');

    clear();
    globalThis.fetch = async () => ({ ok: false, status: 500, json: async () => ({}) });
    await assert.rejects(requestNext('token', { doc, language: 'en' }));
    assert.equal(httpEntries()[0].level, 'info');

    clear();
    globalThis.fetch = async () => {
      throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    };
    await assert.rejects(requestNext('token', { doc, language: 'en' }));
    assert.equal(httpEntries()[0].level, 'debug');
  } finally {
    globalThis.fetch = original;
  }
});
