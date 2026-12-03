import MarkdownIt from 'markdown-it';
import { BLOB_BASE, RAW_BASE } from './config.js';
import { README_SECTIONS } from './sections.js';

const START = '<!-- yp:readme -->';
const END = '<!-- /yp:readme -->';

const count = (text, needle) => text.split(needle).length - 1;

export function stripGeneratedHeader(markdown) {
  const starts = count(markdown, START);
  const ends = count(markdown, END);
  const start = markdown.indexOf(START);
  const end = markdown.indexOf(END);
  if (starts !== 1 || ends !== 1 || start < 0 || end < start) {
    throw new Error(`README must carry exactly one ${START} … ${END} block`);
  }
  return markdown.slice(0, start) + markdown.slice(end + END.length);
}

const SCREENSHOT_DIR = 'docs/screenshots/';

export function rewriteHref(href, { blobBase = BLOB_BASE } = {}) {
  if (!href || /^(?:#|mailto:|https?:|\/\/)/i.test(href)) return href;
  const path = href.replace(/^\.?\/+/, '');
  return path ? `${blobBase}/${path}` : href;
}

export function rewriteImage(src, { rawBase = RAW_BASE, assetBase = '/youtube-plus/assets/' } = {}) {
  if (!src) return src;
  const file = repositoryScreenshot(src, rawBase);
  return file ? `${assetBase}screenshots/${file}` : src;
}

/**
 * The screenshot file name when `src` points at a screenshot this repository
 * owns, or null. Accepts every raw URL form GitHub hands out for a branch, tag
 * or ref (`main`, `refs/heads/main`, a version tag) and plain Markdown paths,
 * with or without a leading `./` or `/`.
 */
function repositoryScreenshot(src, rawBase) {
  const relative = /^\.?\/?docs\/screenshots\/(.+)$/.exec(src);
  if (relative && !/^[a-z]+:|^\/\//i.test(src)) return relative[1];

  let base;
  let url;
  try {
    base = new URL(rawBase);
    url = new URL(src, 'https://relative.invalid/');
  } catch {
    return null;
  }
  if (url.host !== base.host) return null;
  // `/<owner>/<repo>/…` — the ref and path that follow do not matter, so a
  // branch, a tag and a `refs/heads/…` URL all resolve to the same file.
  const repository = base.pathname.split('/').filter(Boolean).slice(0, 2).join('/');
  if (!url.pathname.startsWith(`/${repository}/`)) return null;
  const rest = url.pathname.slice(repository.length + 2);
  const at = rest.indexOf(SCREENSHOT_DIR);
  return at < 0 ? null : rest.slice(at + SCREENSHOT_DIR.length);
}

/** An h3/h4 entry: `children` appears only when it actually has some. */
function tocEntry(id, text, level, children) {
  const entry = { id, text, level };
  if (children.length) entry.children = children;
  return entry;
}

/**
 * Turn one localized README into documentation HTML plus a table of contents.
 * Heading ids are canonical English ids from README_SECTIONS, identical in
 * every locale; the localized heading text is used for the TOC labels.
 * The TOC nests three levels: h2 sections, h3 children, h4 grandchildren.
 */
export function parseDocs(markdown, options = {}) {
  const {
    locale = 'en',
    basePath = '/youtube-plus/',
    rawBase = RAW_BASE,
    blobBase = BLOB_BASE,
  } = options;

  const md = new MarkdownIt({ html: true, linkify: false, typographer: false });

  md.renderer.rules.link_open = (tokens, idx, opts, env, self) => {
    const token = tokens[idx];
    const href = token.attrGet('href');
    if (href) token.attrSet('href', rewriteHref(href, { blobBase }));
    return self.renderToken(tokens, idx, opts);
  };

  md.renderer.rules.image = (tokens, idx, opts, env, self) => {
    const token = tokens[idx];
    const src = token.attrGet('src');
    if (src) token.attrSet('src', rewriteImage(src, { rawBase, assetBase: `${basePath}assets/` }));
    token.attrSet('alt', self.renderInlineAsText(token.children ?? [], opts, env));
    return self.renderToken(tokens, idx, opts);
  };

  const tokens = md.parse(stripGeneratedHeader(markdown), {});

  // Drop the leading repository title (<h1>YouTube Plus</h1>); each page renders its own.
  if (tokens[0] && tokens[0].type === 'heading_open' && tokens[0].tag === 'h1') {
    tokens.splice(0, 3);
  }

  const toc = [];
  let section = null;
  let parent = null;
  let next = 0;

  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (token.type !== 'heading_open') continue;

    const entry = README_SECTIONS[next];
    const text = tokens[index + 1]?.content ?? '';
    const level = Number(token.tag.slice(1));
    if (!entry || entry.level !== level) {
      throw new Error(
        `README heading structure changed (${locale}) — expected ` +
        `"${entry ? entry.en : 'no more headings'}" (h${entry ? entry.level : '?'}), ` +
        `found "${text}" (h${level})`,
      );
    }
    if (locale === 'en' && text !== entry.en) {
      throw new Error(
        `README heading structure changed (${locale}) — expected "${entry.en}" (h${level}), ` +
        `found "${text}" (h${level})`,
      );
    }

    token.attrSet('id', entry.id);
    token.attrJoin('class', 'docs-heading');

    if (entry.level === 2) {
      section = { id: entry.id, text, level: 2, children: [] };
      parent = null;
      toc.push(section);
    } else if (entry.level === 3) {
      if (!section) throw new Error(`README heading "${text}" (h${level}) has no parent section`);
      parent = tocEntry(entry.id, text, 3, []);
      section.children.push(parent);
    } else {
      if (!parent) throw new Error(`README heading "${text}" (h${level}) has no parent section`);
      if (!parent.children) parent.children = [];
      parent.children.push({ id: entry.id, text, level: 4 });
    }
    next += 1;
  }

  if (next < README_SECTIONS.length) {
    const missing = README_SECTIONS.slice(next).map((entry) => `"${entry.en}" (h${entry.level})`);
    throw new Error(`README heading structure changed (${locale}) — missing ${missing.join(', ')}`);
  }

  return { html: md.renderer.render(tokens, md.options, {}), toc };
}
