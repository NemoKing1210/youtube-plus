import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
import { installFakeDom } from './stubs/fake-dom.mjs';

installFakeDom();

register('./stubs/gm-loader.mjs', import.meta.url);
const { aboutTab } = await import('../src/features/settings/tabs/about.js');
const { AUTHOR_HANDLE, AUTHOR_URL, REPO_URL } = await import('../src/core/constants.js');

/** Every element in a rendered subtree, depth first. */
function walk(node, out = []) {
  for (const child of node.children || []) {
    if (child.nodeType === 1) {
      out.push(child);
      walk(child, out);
    }
  }
  return out;
}

const hasClass = (node, name) => node.classList.contains(name);
/** The node's own text plus every descendant's, in document order. */
const textOf = (node) => [
  node.textContent || '',
  ...(node.children || []).map(textOf),
].join('');
const rendered = aboutTab.render();
const all = walk(rendered);
const byClass = (name) => all.filter((node) => hasClass(node, name));

test('About renders one hero with identity, actions and the shortcut line', () => {
  const [hero] = byClass('yp-about');
  assert.ok(hero, 'hero section');
  assert.equal(byClass('yp-about__name-text')[0].textContent, 'YouTube Plus');
  assert.match(byClass('yp-about__version')[0].textContent, /^v\d+\.\d+\.\d+$/);

  const author = byClass('yp-about__author')[0];
  assert.equal(author.textContent, AUTHOR_HANDLE);
  assert.equal(author.href, AUTHOR_URL);

  const actions = byClass('yp-about__action');
  assert.deepEqual(
    actions.map((node) => node.href),
    [REPO_URL, `${REPO_URL}/issues`],
  );
  for (const node of actions) {
    assert.equal(node.target, '_blank');
    assert.equal(node.rel, 'noopener noreferrer');
  }

  const shortcut = byClass('yp-about__shortcut')[0];
  assert.match(shortcut.textContent, /Ctrl\+M/);
});

test('About lists six features, each with an icon, title and description', () => {
  const features = byClass('yp-about__feature');
  assert.equal(features.length, 6);
  for (const tile of features) {
    const [icon] = walk(tile).filter((node) => node.localName === 'svg');
    assert.ok(icon, 'feature icon');
    assert.ok(tile.children.some((node) => hasClass(node, 'yp-about__feature-text')));
  }
  assert.ok(byClass('yp-about__feature-title').every((node) => node.textContent.trim()));
  assert.ok(byClass('yp-about__feature-desc').every((node) => node.textContent.trim().length > 20));
});

test('About details carry version, author, licence, languages and changelog', () => {
  const rows = byClass('yp-about__row');
  assert.equal(rows.length, 5);
  assert.equal(byClass('yp-about__lang').length, 8);

  const detailLinks = rows.flatMap((row) => walk(row)).filter((node) => node.localName === 'a');
  assert.ok(detailLinks.some((node) => node.href === AUTHOR_URL));
  assert.ok(detailLinks.some((node) => node.href.endsWith('/blob/main/LICENSE')));
  assert.ok(detailLinks.some((node) => node.href.endsWith('/blob/main/CHANGELOG.md')));
});

test('About states the privacy guarantees and the non-affiliation note', () => {
  assert.equal(byClass('yp-about__privacy-item').length, 3);
  assert.ok(byClass('yp-about__privacy-item').every((node) => textOf(node).trim()));
  assert.ok(textOf(byClass('yp-about__disclaimer')[0]).trim());
});
