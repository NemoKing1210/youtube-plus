import assert from 'node:assert/strict';
import test from 'node:test';
import { clientVersion, requestNext } from '../src/features/commentKit/innertube-source.js';

/** A stand-in for the page: one script carrying the WEB client version. */
function fakeDoc(version) {
  return { scripts: [{ textContent: `var x={"INNERTUBE_CLIENT_VERSION":"${version}"};` }] };
}

const reply = (status, body = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

test('the client version comes from the page script text', () => {
  assert.equal(clientVersion(fakeDoc('2.20261201.00.00'), { refresh: true }), '2.20261201.00.00');
});

test('a 400 re-reads the client version and retries once', async () => {
  const original = globalThis.fetch;
  const bodies = [];
  let served = 0;
  globalThis.fetch = async (_url, init) => {
    bodies.push(JSON.parse(init.body));
    served += 1;
    return served === 1 ? reply(400) : reply(200, { ok: true });
  };
  try {
    const doc = fakeDoc('2.29999999.00.00');
    const result = await requestNext('token', { doc, language: 'en' });
    assert.deepEqual(result, { ok: true });
    assert.equal(bodies.length, 2);
    // The retry carries the newly read version; the first carried the stale
    // cached one (from an earlier document) or the fallback.
    assert.equal(bodies[1].context.client.clientVersion, '2.29999999.00.00');
  } finally {
    globalThis.fetch = original;
  }
});

test('a second 400 is reported, not retried forever', async () => {
  const original = globalThis.fetch;
  let served = 0;
  globalThis.fetch = async () => { served += 1; return reply(400); };
  try {
    await assert.rejects(
      requestNext('token', { doc: fakeDoc('2.1'), language: 'en' }),
      (error) => error.status === 400 && served === 2,
    );
  } finally {
    globalThis.fetch = original;
  }
});
