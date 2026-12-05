// The garages page: real offers priced from data/services.json, links to the real car-related
// case studies, findable from the footer and the home page, and nothing made up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, loadData } from '../src/build.mjs';
import { GARAGE_OFFERS } from '../src/pages.mjs';
import { formatPrice, withActivePrices } from '../src/html.mjs';
import { PAGES, read, json, textOf, attrs } from './helpers.mjs';

const site = json('data/site.json');
const page = read('garages/index.html');

function build(active) {
  const data = loadData();
  data.services.launchOffer.active = active;
  return { services: withActivePrices(data.services), files: buildSite(data) };
}

test('the page is built, in the sitemap and linked from the footer of every page and the home page', () => {
  assert.ok(read('sitemap.xml').includes(`<loc>${site.url}/garages/</loc>`), 'sitemap');
  for (const [url, file] of Object.entries(PAGES)) {
    assert.ok(read(file).includes('<li><a href="/garages/">For garages</a></li>'), `${url}: footer link`);
  }
  assert.ok(read('index.html').includes('<a href="/garages/">What I can do for garages</a>'), 'home page, under garages and automotive');
});

test('every offer is priced from services.json, with the launch offer switch on and off', () => {
  const slugs = new Set(json('data/services.json').services.map((s) => s.slug));
  for (const o of GARAGE_OFFERS) assert.ok(slugs.has(o.slug), `${o.title} is priced from a real service (${o.slug})`);
  for (const active of [true, false]) {
    const { services, files } = build(active);
    const html = files['garages/index.html'];
    for (const o of GARAGE_OFFERS) {
      const s = services.services.find((x) => x.slug === o.slug);
      const tag = s.introductory ? ` <span class="price-tag">${services.launchOffer.label}</span>` : '';
      assert.ok(html.includes(`<p class="price" data-price="${s.slug}"><span class="price-from">from</span> <span class="price-amount">${formatPrice(s, services.currency)}</span>${tag}</p>`), `${o.slug} (offer ${active ? 'on' : 'off'})`);
      assert.ok(html.includes(`href="/services/#${s.slug}"`), `${o.slug} links to its service`);
    }
    const care = services.services.find((x) => x.unit);
    assert.ok(textOf(html).includes(`Care is from ${formatPrice(care, services.currency)}.`), 'Care price from the data');
    assert.equal(/\(introductory price\)/.test(html), active, `in-sentence prices say when they're introductory (offer ${active ? 'on' : 'off'})`);
  }
});

test('the page links the real GARAGE DRAFT and Tune case studies', () => {
  const work = json('data/work.json').projects;
  for (const slug of ['garage', 'tune']) {
    const project = work.find((p) => p.slug === slug);
    assert.ok(project, `${slug} is a real case study`);
    assert.ok(page.includes(`<a class="stretched" href="/work/#${slug}">${project.name}</a>`), `links to /work/#${slug}`);
  }
  assert.match(textOf(page), /These are my own projects, not customer jobs\./, 'says plainly they aren’t customer jobs');
});

test('no testimonials, ratings, made-up numbers or stock photos', () => {
  const text = textOf(page);
  assert.doesNotMatch(text, /testimonial|\breviews?\b|\brated\b|★|5[- ]star|trusted by|\b\d+(?:[.,]\d+)?\s?(?:%|percent|garages|customers|clients|bookings|users)\b/i);
  for (const src of attrs(page, 'img', 'src')) assert.match(src, /^\/assets\/img\/work\/(?:garage|tune)-1280\.webp$/, `only the case-study screenshots: ${src}`);
});
