import test from 'node:test';
import assert from 'node:assert/strict';
import { BOM, csvCell, toCsv } from '../src/core/csv.js';

test('csv cells are quoted per RFC 4180', () => {
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('two\nlines'), '"two\nlines"');
  assert.equal(csvCell('two\r\nlines'), '"two\r\nlines"');
  assert.equal(csvCell(''), '');
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(42), '42');
});

test('formula-looking cells are neutralized', () => {
  for (const value of ['=1+2', '+1', '-1', '@name', '  =SUM(A1)', '\tX']) {
    assert.equal(csvCell(value).startsWith("'"), true, value);
  }
  assert.equal(csvCell('normal'), 'normal');
});

test('a csv document starts with a BOM and CRLF rows', () => {
  const text = toCsv([
    ['name', 'handle'],
    ['Ünicode', 'uni'],
  ]);
  assert.equal(text, `${BOM}name,handle\r\nÜnicode,uni\r\n`);
  assert.equal(toCsv([]), '');
  assert.equal(BOM, '﻿');
});
