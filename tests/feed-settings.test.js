import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultsOf } from '../src/core/schema.js';
import { feedFields } from '../src/features/feed/settings.js';

test('feed tools are opt-in', () => {
  assert.equal(defaultsOf(feedFields()).enabled, false);
});
