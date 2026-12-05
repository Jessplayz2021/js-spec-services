// Builds the static site from data/*.json:  npm run build
//
// Writes index.html, 404.html, sitemap.xml, robots.txt and one index.html per page folder
// (services/, work/, about/, contact/, privacy/) at the repository root, which is what
// GitHub Pages serves. The output is committed; `npm test` fails if it is out of date.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { layout } from './layout.mjs';
import { pages } from './pages.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

/** Throws a readable error if data/services.json is missing something the pages rely on. */
export function validateServices(data) {
  const problems = [];
  if (!data || !Array.isArray(data.services) || data.services.length === 0) throw new Error('data/services.json needs a non-empty "services" list.');
  if (typeof data.currency !== 'string' || !data.currency) problems.push('"currency" must be a symbol such as "£".');
  if (typeof data.priceNote !== 'string' || !data.priceNote.trim()) problems.push('"priceNote" must explain that prices are indicative.');
  const offer = data.launchOffer;
  if (!offer || typeof offer !== 'object' || typeof offer.active !== 'boolean') problems.push('"launchOffer.active" must be true or false.');
  else if (offer.active) {
    for (const key of ['label', 'summary']) if (typeof offer[key] !== 'string' || !offer[key].trim()) problems.push(`"launchOffer.${key}" is missing.`);
    if (!Array.isArray(offer.terms) || !offer.terms.length || offer.terms.some((x) => typeof x !== 'string' || !x.trim())) problems.push('"launchOffer.terms" must be a list of sentences.');
  }
  const seen = new Set();
  data.services.forEach((s, k) => {
    const where = `services[${k}]${s && s.name ? ` (${s.name})` : ''}`;
    if (!s || typeof s !== 'object') { problems.push(`${where} must be an object.`); return; }
    if (typeof s.slug !== 'string' || !SLUG.test(s.slug)) problems.push(`${where}: "slug" must be lower-case words joined by hyphens.`);
    else if (seen.has(s.slug)) problems.push(`${where}: slug "${s.slug}" is used twice.`);
    else seen.add(s.slug);
    if (typeof s.name !== 'string' || !s.name.trim()) problems.push(`${where}: "name" is missing.`);
    if (!Number.isFinite(s.startingPrice) || s.startingPrice <= 0) problems.push(`${where}: "startingPrice" must be a number above 0.`);
    if (typeof s.unit !== 'string') problems.push(`${where}: "unit" must be a string ("" or "/month").`);
    // While the offer is on, every one-off service needs its introductory price. Switched off,
    // none is needed, so the rollback still builds with or without them.
    if (offer && offer.active === true && s.unit === '' && !('introductoryPrice' in s)) problems.push(`${where}: the launch offer is on, so this one-off service needs an "introductoryPrice".`);
    if ('introductoryPrice' in s) {
      if (!Number.isFinite(s.introductoryPrice) || s.introductoryPrice <= 0 || !(s.introductoryPrice < s.startingPrice)) problems.push(`${where}: "introductoryPrice" must be a number above 0 and below "startingPrice".`);
      if (s.unit) problems.push(`${where}: monthly plans keep their usual price, so they have no "introductoryPrice".`);
    }
    for (const key of ['short', 'summary']) if (typeof s[key] !== 'string' || !s[key].trim()) problems.push(`${where}: "${key}" is missing.`);
    for (const key of ['whoFor', 'included']) if (!Array.isArray(s[key]) || !s[key].length || s[key].some((x) => typeof x !== 'string' || !x.trim())) problems.push(`${where}: "${key}" must be a list of sentences.`);
  });
  if (problems.length) throw new Error(`data/services.json has problems:\n - ${problems.join('\n - ')}`);
  return data;
}

export function loadData() {
  return {
    site: readJson('data/site.json'),
    services: validateServices(readJson('data/services.json')),
    work: readJson('data/work.json'),
  };
}

// A cache-busting ?v= from the file's contents. Line endings are normalised first, so a Windows
// checkout (CRLF) and GitHub's Linux runners (LF) agree on the hash.
function versioned(rel) {
  const text = fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
  const hash = crypto.createHash('sha256').update(text).digest('hex').slice(0, 10);
  return `/${rel}?v=${hash}`;
}

/** Returns { "relative/path": "file contents" } for every generated file. Writes nothing. */
export function buildSite(data = loadData()) {
  const assets = {
    css: versioned('assets/css/site.css'),
    headJs: versioned('assets/js/head.js'),
    siteJs: versioned('assets/js/site.js'),
  };
  const out = {};
  const list = pages(data);
  for (const page of list) {
    out[page.file] = String(layout(data.site, page, assets));
  }
  const urls = list.filter((p) => !p.noindex).map((p) => `  <url><loc>${data.site.url}${p.path}</loc></url>`);
  out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  out['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${data.site.url}/sitemap.xml\n`;
  return out;
}

export function writeSite(files = buildSite()) {
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(ROOT, ...rel.split('/'));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  return Object.keys(files);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const written = writeSite();
    console.log(`Built ${written.length} files: ${written.join(', ')}`);
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
