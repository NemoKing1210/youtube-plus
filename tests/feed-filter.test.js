import test from 'node:test';
import assert from 'node:assert/strict';
import { SEL } from '../src/core/constants.js';
import {
  BUCKET_ATTR,
  FEED_FILTER_STYLE_ID,
  KIND_ATTR,
  RANGE_ATTR,
  buildFilterCss,
  cardState,
  clearFilterAttributes,
  filterSurfaceFor,
  syncCardAttributes,
} from '../src/features/feed/filter.js';
import { classify } from '../src/features/feed/classify.js';

/** A card-shaped stub good enough for the parse helpers. */
function card({ href = '/watch?v=1', duration = null, badges = [], ad = false } = {}) {
  const attrs = new Map();
  const node = {
    ad,
    attrs,
    getAttribute: (name) => (attrs.has(name) ? attrs.get(name) : null),
    setAttribute: (name, value) => attrs.set(name, String(value)),
    removeAttribute: (name) => attrs.delete(name),
    hasAttribute: (name) => attrs.has(name),
    matches: (selector) => (selector === SEL.feedAd ? ad : false),
    querySelector: (selector) => (selector.includes('youtu.be/') ? { getAttribute: () => href } : null),
    querySelectorAll: (selector) => {
      if (selector.includes('thumbnail-overlay-time-status') || selector.includes('yt-badge-shape--thumbnail')) {
        return duration == null ? [] : [{ textContent: duration }];
      }
      if (selector.includes('overlay-style')) {
        return badges.map((badge) => ({
          getAttribute: (name) => (name === 'overlay-style' ? badge : null),
          textContent: '',
        }));
      }
      return [];
    },
  };
  return node;
}

function root(cards) {
  return {
    querySelectorAll: (selector) => {
      if (selector === SEL.feedCard) return cards;
      return cards.filter((node) => node.hasAttribute(KIND_ATTR) || node.hasAttribute(BUCKET_ATTR) || node.hasAttribute(RANGE_ATTR));
    },
  };
}

test('search results are a filter surface, but not a sort surface', () => {
  assert.equal(FEED_FILTER_STYLE_ID, 'yp-feed-filter-style');
  assert.equal(filterSurfaceFor('/results'), 'search');
  assert.equal(filterSurfaceFor('/results/'), 'search');
  assert.equal(filterSurfaceFor('/'), 'home');
  assert.equal(filterSurfaceFor('/feed/subscriptions'), 'subscriptions');
  assert.equal(filterSurfaceFor('/@handle/videos'), 'channel');
  assert.equal(filterSurfaceFor('/watch'), null);
  assert.equal(filterSurfaceFor('/playlist'), null);
  assert.equal(filterSurfaceFor(''), null);
});

test('hiding emits a display rule for every active filter', () => {
  const css = buildFilterCss({
    enabled: true,
    hideShorts: true,
    filterLive: true,
    filterUpcoming: true,
    filterBuckets: ['medium'],
    minSeconds: 60,
  });
  for (const fragment of [
    `[${KIND_ATTR}="shorts"]`,
    `[${KIND_ATTR}="live"]`,
    `[${KIND_ATTR}="upcoming"]`,
    `[${KIND_ATTR}="premiere"]`,
    `[${BUCKET_ATTR}="medium"]`,
    `[${RANGE_ATTR}="out"]`,
  ]) {
    assert.ok(css.includes(fragment), fragment);
  }
  assert.ok(css.includes('display:none!important'));
  assert.ok(!css.includes('opacity'));
});

test('dimming uses opacity and grayscale instead of removal', () => {
  const css = buildFilterCss({ enabled: true, hideShorts: true, filterAction: 'dim' });
  assert.ok(css.includes('opacity:.35!important'));
  assert.ok(css.includes('filter:grayscale(.7)!important'));
  assert.ok(!css.includes('display:none'));
});

test('no rules are emitted while filters are off', () => {
  assert.equal(buildFilterCss({ enabled: true }), '');
  assert.equal(buildFilterCss({ enabled: false, hideShorts: true }), '');
  assert.equal(buildFilterCss(null), '');
});

test('card state reports the kind, bucket and range mark', () => {
  const cfg = { enabled: true, filterBuckets: ['long'], minSeconds: 100 };
  const long = classify({ href: '/watch?v=1', seconds: 3600 });
  assert.deepEqual(cardState(long, cfg), { kind: 'video', bucket: 'long', range: 'in' });

  const short = classify({ href: '/shorts/x', seconds: 15 });
  assert.deepEqual(cardState(short, cfg), { kind: 'shorts', bucket: 'short', range: 'out' });

  const noRange = { enabled: true, hideShorts: true };
  assert.deepEqual(cardState(short, noRange), { kind: 'shorts', bucket: 'short', range: null });
  assert.equal(cardState(short, { enabled: false }), null);
});

test('sync marks cards, skips ads and clears stale marks', () => {
  const shorts = card({ href: '/shorts/abc', duration: '0:15' });
  const long = card({ duration: '1:00:00' });
  const ad = card({ ad: true, duration: '0:10' });
  const scope = root([shorts, long, ad]);

  assert.deepEqual(syncCardAttributes(scope, { enabled: true, hideShorts: true }), {
    changed: true,
    matched: 1,
  });
  assert.equal(shorts.getAttribute(KIND_ATTR), 'shorts');
  assert.equal(shorts.getAttribute(BUCKET_ATTR), 'short');
  assert.equal(long.getAttribute(BUCKET_ATTR), 'long');
  assert.equal(shorts.hasAttribute(RANGE_ATTR), false);
  assert.equal(ad.attrs.size, 0, 'ads are never marked');

  // A range rule adds the attribute; `matched` counts only filtered cards.
  assert.deepEqual(syncCardAttributes(scope, { enabled: true, minSeconds: 100 }), {
    changed: true,
    matched: 1,
  });
  assert.equal(shorts.getAttribute(RANGE_ATTR), 'out');
  assert.equal(long.getAttribute(RANGE_ATTR), 'in');
  assert.equal(ad.attrs.size, 0, 'ads are never marked');

  // Turning the range off removes the now-stale range mark only.
  const again = syncCardAttributes(scope, { enabled: true, hideShorts: true });
  assert.equal(again.matched, 1);
  assert.equal(shorts.hasAttribute(RANGE_ATTR), false);
  assert.equal(long.hasAttribute(RANGE_ATTR), false);
  assert.equal(shorts.getAttribute(KIND_ATTR), 'shorts');

  // Turning every rule off clears every mark, including stale ones.
  assert.deepEqual(syncCardAttributes(scope, { enabled: true }), { changed: true, matched: 0 });
  assert.equal(shorts.attrs.size, 0);
  assert.equal(long.attrs.size, 0);

  clearFilterAttributes(scope);
  assert.equal(shorts.attrs.size, 0);
  assert.equal(ad.attrs.size, 0);
});
