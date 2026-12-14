// The built pages: up to date, linked properly, with the metadata search engines and link
// previews need, and nothing loaded from anywhere else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, loadData } from '../src/build.mjs';
import { CSP } from '../src/layout.mjs';
import { PAGES, read, exists, json, attrs, meta, decode, tags, idRefs } from './helpers.mjs';

const site = json('data/site.json');
const pages = Object.fromEntries(Object.entries(PAGES).map(([url, file]) => [url, read(file)]));

test('the committed pages match a fresh build (run npm run build after editing src/ or data/)', () => {
  const built = buildSite(loadData());
  for (const [file, text] of Object.entries(built)) {
    assert.ok(exists(file), `${file} is missing: run npm run build`);
    assert.equal(read(file), text.replace(/\r\n/g, '\n'), `${file} is out of date: run npm run build`);
  }
});

test('every page has a title, description, canonical URL and social preview tags', () => {
  const titles = new Set();
  for (const [url, html] of Object.entries(pages)) {
    assert.match(html, /^<!doctype html>\n<html lang="en-GB">/, `${url}: doctype and language`);
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
    assert.ok(title && title.includes('JS SPEC // SERVICES'), `${url}: title`);
    assert.ok(!titles.has(title), `${url}: title is unique`);
    titles.add(title);
    const description = meta(html, 'description');
    assert.ok(description && description.length >= 50 && description.length <= 200, `${url}: description is 50-200 characters (${description?.length})`);
    for (const key of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:title', 'twitter:image']) {
      assert.ok(meta(html, key), `${url}: ${key}`);
    }
    assert.equal(meta(html, 'og:image'), `${site.url}/assets/img/og.png`);
    assert.equal(meta(html, 'twitter:card'), 'summary_large_image');
    if (url === '/404.html') {
      assert.equal(meta(html, 'robots'), 'noindex', '404 is not indexed');
      assert.doesNotMatch(html, /rel="canonical"/);
    } else {
      assert.ok(html.includes(`<link rel="canonical" href="${site.url}${url}">`), `${url}: canonical`);
      assert.equal(meta(html, 'og:url'), `${site.url}${url}`);
    }
  }
});

test('every page has one h1, a skip link, a main landmark and the shared navigation', () => {
  for (const [url, html] of Object.entries(pages)) {
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${url}: exactly one h1`);
    assert.ok(html.includes('<a class="skip-link" href="#main">Skip to content</a>'), `${url}: skip link`);
    assert.ok(html.includes('<main id="main" tabindex="-1">'), `${url}: main landmark`);
    assert.ok(html.includes('<nav class="nav shell" aria-label="Main">'), `${url}: main nav`);
    assert.ok(html.includes('aria-controls="nav-menu"') && html.includes('aria-expanded="false"'), `${url}: menu button`);
  }
  assert.match(pages['/services/'], /<a href="\/services\/" aria-current="page">Services<\/a>/);
  assert.match(pages['/contact/'], /href="\/contact\/" aria-current="page">Start an enquiry/);
});

test('headings never skip a level', () => {
  for (const [url, html] of Object.entries(pages)) {
    const levels = [...html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]));
    for (let k = 1; k < levels.length; k += 1) {
      assert.ok(levels[k] <= levels[k - 1] + 1, `${url}: h${levels[k - 1]} is followed by h${levels[k]}`);
    }
  }
});

test('internal links and anchors all lead somewhere real', () => {
  const ids = Object.fromEntries(Object.entries(pages).map(([url, html]) => [url, new Set(attrs(html, '[a-z0-9]+', 'id'))]));
  for (const [url, html] of Object.entries(pages)) {
    for (const href of attrs(html, 'a', 'href').map(decode)) {
      if (/^(https?:|mailto:)/.test(href)) continue;
      const [rawPath, hash] = href.split('#');
      const pathOnly = rawPath.split('?')[0];
      const target = pathOnly === '' ? url : pathOnly;
      assert.ok(PAGES[target], `${url}: link to ${href} has no page`);
      if (hash) assert.ok(ids[target].has(hash), `${url}: ${href} points to a missing #${hash}`);
    }
  }
});

test('every id on a page is unique, non-empty and has no spaces', () => {
  for (const [url, html] of Object.entries(pages)) {
    const seen = new Set();
    for (const { name, attrs: a } of tags(html)) {
      if (!('id' in a)) continue;
      assert.match(a.id, /^\S+$/, `${url}: <${name} id="${a.id}"> must be one word`);
      assert.ok(!seen.has(a.id), `${url}: id="${a.id}" is used more than once`);
      seen.add(a.id);
    }
  }
});

test('labels, ARIA references and in-page links point at an id on the same page', () => {
  for (const [url, html] of Object.entries(pages)) {
    const ids = new Set(tags(html).filter((t) => 'id' in t.attrs).map((t) => t.attrs.id));
    for (const ref of idRefs(html)) {
      assert.ok(ids.has(ref.id), `${url}: ${ref.attr}="${ref.value}" points at a missing id "${ref.id}"`);
    }
  }
});

test('external links are https and go only to places we mean', () => {
  const allowed = /^https:\/\/(?:jsspec\.uk|portfolio\.jsspec\.uk|onenudge\.jsspec\.uk|tune\.jsspec\.uk|services\.jsspec\.uk|github\.com\/Jessplayz2021(?:\/(?:OneNudge|js-spec-tune|js-spec-garage|JSspec-portfolio|js-spec-services))?|docs\.github\.com\/en\/site-policy\/privacy-policies\/github-general-privacy-statement|ico\.org\.uk\/make-a-complaint)\/?(?:[\w./-]*)$/;
  for (const [url, html] of Object.entries(pages)) {
    for (const href of attrs(html, 'a', 'href')) {
      if (!/^https?:/.test(href)) continue;
      assert.match(href, allowed, `${url}: unexpected external link ${href}`);
    }
  }
});

test('the sitemap lists every page except the 404, and robots.txt points to it', () => {
  const sitemap = read('sitemap.xml');
  for (const url of Object.keys(PAGES)) {
    if (url === '/404.html') assert.ok(!sitemap.includes('404'), 'no 404 in the sitemap');
    else assert.ok(sitemap.includes(`<loc>${site.url}${url}</loc>`), `sitemap has ${url}`);
  }
  assert.equal(read('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
  assert.equal(read('CNAME').trim(), 'services.jsspec.uk');
  assert.ok(exists('.nojekyll'), '.nojekyll stops GitHub Pages running Jekyll');
});

test('no external or inline scripts, no inline styles or handlers, and a strict CSP on every page', () => {
  assert.match(CSP, /script-src 'self'/);
  assert.match(CSP, /default-src 'self'/);
  assert.match(CSP, /connect-src 'none'/);
  for (const [url, html] of Object.entries(pages)) {
    const cspMeta = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html);
    assert.ok(cspMeta, `${url}: CSP meta tag`);
    assert.equal(decode(cspMeta[1]), CSP);
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const [, attributes, body] = m;
      if (/type="application\/ld\+json"/.test(attributes)) continue; // data, not code
      const src = /src="([^"]+)"/.exec(attributes)?.[1];
      assert.ok(src && src.startsWith('/assets/js/'), `${url}: every script is a local file (${attributes})`);
      assert.equal(body.trim(), '', `${url}: no inline script code`);
    }
    assert.doesNotMatch(html, /\son[a-z]+=/i, `${url}: no inline event handlers`);
    assert.doesNotMatch(html, /\sstyle="/i, `${url}: no inline styles (the CSP blocks them)`);
    assert.doesNotMatch(html, /<iframe|<object|<embed/i, `${url}: nothing embedded`);
    for (const href of attrs(html, 'link', 'href')) assert.ok(href.startsWith('/') || href.startsWith(site.url), `${url}: <link> to ${href} is local`);
    for (const src of attrs(html, 'img', 'src')) assert.ok(src.startsWith('/assets/'), `${url}: image ${src} is local`);
  }
});

test('analytics, trackers and ad scripts are nowhere in the site', () => {
  const tracker = /google-analytics|googletagmanager|gtag\(|plausible|matomo|hotjar|clarity\.ms|facebook\.net|fbq\(|segment\.(?:com|io)|mixpanel|doubleclick|adsbygoogle|cloudflareinsights|umami/i;
  for (const [url, html] of Object.entries(pages)) assert.doesNotMatch(html, tracker, url);
  for (const file of ['assets/js/site.js', 'assets/js/enquiry.js', 'assets/js/head.js', 'assets/css/site.css']) assert.doesNotMatch(read(file), tracker, file);
});

test('images exist, have alt text and fixed dimensions, and below-the-fold ones load lazily', () => {
  for (const [url, html] of Object.entries(pages)) {
    for (const tag of html.match(/<img\b[^>]*>/g) || []) {
      const src = /src="([^"]+)"/.exec(tag)[1];
      assert.ok(exists(src.slice(1)), `${url}: ${src} exists`);
      assert.match(tag, /\salt="[^"]{20,}"/, `${url}: ${src} has real alt text`);
      assert.match(tag, /\swidth="\d+" height="\d+"/, `${url}: ${src} has width and height (no layout shift)`);
      assert.match(tag, /\sloading="lazy"/, `${url}: ${src} loads lazily`);
      for (const candidate of (/srcset="([^"]+)"/.exec(tag)?.[1] || '').split(',').map((s) => s.trim().split(' ')[0]).filter(Boolean)) {
        assert.ok(exists(candidate.slice(1)), `${url}: srcset ${candidate} exists`);
      }
    }
  }
  for (const file of ['assets/img/og.png', 'assets/img/favicon.svg', 'assets/img/favicon-32.png', 'assets/img/apple-touch-icon.png']) assert.ok(exists(file), file);
});

test('versioned asset URLs point at files that exist', () => {
  for (const [url, html] of Object.entries(pages)) {
    for (const ref of [...attrs(html, 'link', 'href'), ...attrs(html, 'script', 'src')]) {
      if (!ref.startsWith('/')) continue;
      assert.ok(exists(ref.split('?')[0].slice(1)), `${url}: ${ref}`);
    }
  }
});

test('the structured data is valid JSON and matches the site data', () => {
  const m = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(pages['/']);
  assert.ok(m, 'home page has JSON-LD');
  const data = JSON.parse(m[1]);
  assert.equal(data['@type'], 'ProfessionalService');
  assert.equal(data.email, site.email);
  assert.equal(data.url, `${site.url}/`);
  assert.equal(data.makesOffer.length, json('data/services.json').services.length);
});

test('the 404 page works from any path (absolute asset links) and offers a way back', () => {
  const html = pages['/404.html'];
  assert.ok(html.includes('href="/"'), 'link home');
  for (const ref of [...attrs(html, 'link', 'href'), ...attrs(html, 'script', 'src')]) {
    assert.ok(ref.startsWith('/') || ref.startsWith('https://'), `${ref} is absolute`);
  }
});
