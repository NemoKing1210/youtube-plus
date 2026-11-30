import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./stubs/gm-loader.mjs', import.meta.url);

const {
  captureFrame,
  copyBlob,
  fileName,
  saveMode,
} = await import('../src/features/player/screenshot.js');

test('fileName names the file after the video and its position', () => {
  assert.equal(fileName('dQw4w9WgXcQ', 0), 'youtube-dQw4w9WgXcQ-0000.png');
  assert.equal(fileName('dQw4w9WgXcQ', 65.9), 'youtube-dQw4w9WgXcQ-0105.png');
  assert.equal(fileName('dQw4w9WgXcQ', 3725), 'youtube-dQw4w9WgXcQ-6205.png');
  assert.equal(fileName('dQw4w9WgXcQ', -10), 'youtube-dQw4w9WgXcQ-0000.png');
  assert.equal(fileName('dQw4w9WgXcQ', NaN), 'youtube-dQw4w9WgXcQ-0000.png');
});

test('an unsafe or missing video id cannot break the filename', () => {
  assert.equal(fileName('a/b c:d', 12), 'youtube-a-b-c-d-0012.png');
  assert.equal(fileName('', 12), 'youtube-video-0012.png');
  assert.equal(fileName(null, 12), 'youtube-video-0012.png');
  assert.equal(fileName('x'.repeat(200), 1).length <= 90, true);
});

test('saveMode defaults to a file and accepts only the clipboard choice', () => {
  assert.equal(saveMode('clipboard'), 'clipboard');
  assert.equal(saveMode('file'), 'file');
  assert.equal(saveMode('nope'), 'file');
  assert.equal(saveMode(undefined), 'file');
  assert.equal(saveMode(null), 'file');
});

test('copyBlob writes a ClipboardItem and reports the clipboard', async () => {
  const writes = [];
  let item;
  class FakeItem {
    constructor(payload) {
      item = payload;
    }
  }
  const blob = new Blob(['png'], { type: 'image/png' });
  const result = await copyBlob(blob, {
    clipboard: { write: async (items) => writes.push(items) },
    ClipboardItemClass: FakeItem,
  });
  assert.equal(result, 'clipboard');
  assert.equal(writes.length, 1);
  assert.equal(item['image/png'], blob);
});

test('a denied clipboard uses the file fallback and reports it', async () => {
  let saved = null;
  class FakeItem {
    constructor(payload) {
      this.payload = payload;
    }
  }
  const result = await copyBlob(new Blob(['x'], { type: 'image/png' }), {
    clipboard: { write: async () => { throw new Error('denied'); } },
    ClipboardItemClass: FakeItem,
    fallback: () => { saved = 'file'; },
  });
  assert.equal(result, 'file');
  assert.equal(saved, 'file');
});

test('a denied clipboard without a fallback reports a failure', async () => {
  const result = await copyBlob(new Blob(['x'], { type: 'image/png' }), {
    clipboard: null,
    ClipboardItemClass: null,
    fallback: null,
  });
  assert.equal(result, 'failed');
});

test('a video without a decoded frame cannot be captured', async () => {
  await assert.rejects(() => captureFrame({ videoWidth: 0, videoHeight: 0 }), /frame/i);
  await assert.rejects(() => captureFrame(null), /frame/i);
});
