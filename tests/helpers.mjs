// Shared helpers for the tests: read the repo, list the built pages, pull bits out of HTML.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
export const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
export const json = (rel) => JSON.parse(read(rel));

export const PAGES = {
  '/': 'index.html',
  '/services/': 'services/index.html',
  '/work/': 'work/index.html',
  '/garages/': 'garages/index.html',
  '/about/': 'about/index.html',
  '/contact/': 'contact/index.html',
  '/privacy/': 'privacy/index.html',
  '/404.html': '404.html',
};

/** Every file in the repo (not .git or node_modules), as relative paths with forward slashes. */
export function allFiles(dir = ROOT, base = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...allFiles(path.join(dir, entry.name), rel));
    else out.push(rel);
  }
  return out;
}

export const TEXT_EXT = /\.(?:html|css|js|mjs|json|md|txt|xml|svg|yml|yaml)$|(?:^|\/)(?:CNAME|\.gitignore|\.nojekyll)$/;

/** Attribute values of every tag matching `tag` that has `attr`. */
export function attrs(html, tag, attr) {
  const out = [];
  const tagRe = new RegExp(`<${tag}\\b[^>]*>`, 'gi');
  const attrRe = new RegExp(`\\s${attr}="([^"]*)"`, 'i');
  for (const m of html.matchAll(tagRe)) {
    const a = attrRe.exec(m[0]);
    if (a) out.push(a[1]);
  }
  return out;
}

export function meta(html, key) {
  const re = new RegExp(`<meta (?:name|property)="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" content="([^"]*)"`, 'i');
  const m = re.exec(html);
  return m ? decode(m[1]) : null;
}

export function decode(text) {
  return text.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

/** Visible-ish text: tags, scripts and comments stripped. */
export function textOf(html) {
  return decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
}
