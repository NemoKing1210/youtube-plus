import assert from 'node:assert/strict';
import test from 'node:test';
import { RULES, SPAM_TLDS } from '../src/features/commentFilter/rules.js';
import {
  DEFAULT_THRESHOLD, cleanText, createDetector, normalizeAuthor, normalizeText,
} from '../src/features/commentFilter/detector.js';

const allOn = Object.fromEntries(RULES.map((rule) => [rule.key, true]));
const config = (over = {}) => ({
  threshold: DEFAULT_THRESHOLD,
  exemptPrivileged: true,
  builtin: allOn,
  custom: [],
  allowAuthors: [],
  ...over,
});

test('cleanText applies NFKC, removes invisible characters and collapses spaces', () => {
  assert.equal(cleanText('  ＳＡＷＳ​.PW  '), 'SAWS.PW');
  assert.equal(cleanText('a­b️  c'), 'ab c');
  assert.equal(normalizeText('  ＳＡＷＳ '), 'saws');
});

test('normalizeAuthor strips a leading @ and keeps case in raw', () => {
  assert.deepEqual(normalizeAuthor('@SAWS.PW__'), { raw: 'SAWS.PW__', normalized: 'saws.pw__' });
  assert.deepEqual(normalizeAuthor('  "Anna"  '), { raw: 'Anna', normalized: 'anna' });
});

test('a spam nickname scores above the threshold with expected rules', () => {
  const result = createDetector(config()).classify({ author: 'SAWS.PW__TyT_Ha_CauT_05', text: '' });
  assert.equal(result.ready, true);
  assert.equal(result.filtered, true);
  for (const key of ['domainLikePrefix', 'separatorAfterTld', 'translitSpam', 'trailingNumber']) {
    assert.ok(result.matches.some((match) => match.id === `builtin:${key}`), key);
  }
});

test('ordinary names stay below the threshold', () => {
  const detector = createDetector(config());
  for (const author of ['John_92', 'Anna', 'user12345', 'Dr. Smith']) {
    assert.equal(detector.classify({ author, text: 'Great video, thanks!' }).filtered, false, author);
  }
});

test('the capitalization rule reads the case-preserved author', () => {
  const result = createDetector(config({ threshold: 99 })).classify({ author: 'ABC.DE', text: '' });
  assert.ok(result.matches.some((match) => match.id === 'builtin:capsPrefixDot'));
});

test('the threshold is inclusive', () => {
  const author = 'SAWS.PW__';
  const score = createDetector(config({ threshold: 99 })).classify({ author, text: '' }).score;
  assert.equal(createDetector(config({ threshold: score })).classify({ author, text: '' }).filtered, true);
  assert.equal(createDetector(config({ threshold: score + 1 })).classify({ author, text: '' }).filtered, false);
});

test('the allowlist exempts an author but keeps the score and reasons', () => {
  const result = createDetector(config({ allowAuthors: ['  @saws.pw  '] }))
    .classify({ author: 'SAWS.PW', text: '' });
  assert.equal(result.filtered, false);
  assert.equal(result.exempt, 'allowed');
  assert.ok(result.score >= DEFAULT_THRESHOLD);
});

test('a privileged author is exempt only when the exemption is on', () => {
  const comment = { author: 'SAWS.PW', text: '', privileged: true };
  const exempt = createDetector(config()).classify(comment);
  assert.equal(exempt.filtered, false);
  assert.equal(exempt.exempt, 'privileged');
  assert.equal(createDetector(config({ exemptPrivileged: false })).classify(comment).filtered, true);
});

test('a comment without an author is not ready', () => {
  assert.deepEqual(createDetector(config()).classify({ author: '  ', text: 'spam' }), { ready: false });
});

test('the memo reuses a result but reclassifies when privilege changes', () => {
  const detector = createDetector(config());
  const comment = { author: 'SAWS.PW', text: '' };
  assert.equal(detector.classify(comment), detector.classify(comment));
  const owner = detector.classify({ ...comment, privileged: true });
  assert.notEqual(owner, detector.classify(comment));
  assert.equal(owner.filtered, false);
});

test('the spam TLD list includes the ported entries', () => {
  for (const tld of ['PW', 'TOP', 'XYZ', 'ICU', 'VIP']) assert.ok(SPAM_TLDS.includes(tld), tld);
});
