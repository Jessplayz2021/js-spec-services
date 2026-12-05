// Prices live in one place, data/services.json, and every page shows them from there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, loadData, validateServices } from '../src/build.mjs';
import { formatPrice, withActivePrices } from '../src/html.mjs';
import { read, json, textOf } from './helpers.mjs';

const services = json('data/services.json');
// What the pages show: the introductory price while the launch offer is on, otherwise the standard one.
const shown = withActivePrices(services);

// The six services from the brief, at these starting prices.
const BRIEF = [
  ['Website repairs and improvements', 50, ''],
  ['Single-page websites', 249, ''],
  ['Business websites', 499, ''],
  ['Business automation', 149, ''],
  ['Bespoke software and dashboards', 399, ''],
  ['Website maintenance', 29, '/month'],
];

test('services.json has the six services and prices from the brief', () => {
  assert.deepEqual(services.services.map((s) => [s.name, s.startingPrice, s.unit]), BRIEF);
  assert.equal(services.currency, '£');
  assert.match(services.priceNote, /indicative starting prices/i);
});

// The introductory (launch) prices from the launch-pricing decision. Care plans have none: their price never changes.
const INTRODUCTORY = { 'website-repairs': 35, 'single-page-websites': 149, 'business-websites': 349, 'business-automation': 99, 'bespoke-software': 299 };

test('services.json keeps the standard prices and adds the introductory ones beside them', () => {
  assert.deepEqual(Object.fromEntries(services.services.filter((s) => 'introductoryPrice' in s).map((s) => [s.slug, s.introductoryPrice])), INTRODUCTORY);
  assert.equal(typeof services.launchOffer.active, 'boolean');
});

test('services.json passes its own validation', () => {
  assert.doesNotThrow(() => validateServices(services));
});

test('validation catches the mistakes an edit could make', () => {
  const copy = () => JSON.parse(JSON.stringify(services));
  const broken = [
    ['no price', (d) => { delete d.services[0].startingPrice; }, /startingPrice/],
    ['price as text', (d) => { d.services[0].startingPrice = '£50'; }, /startingPrice/],
    ['zero price', (d) => { d.services[1].startingPrice = 0; }, /startingPrice/],
    ['duplicate slug', (d) => { d.services[1].slug = d.services[0].slug; }, /used twice/],
    ['bad slug', (d) => { d.services[0].slug = 'Website Repairs'; }, /slug/],
    ['missing unit', (d) => { delete d.services[5].unit; }, /unit/],
    ['empty list', (d) => { d.services[2].included = []; }, /included/],
    ['no price note', (d) => { d.priceNote = ''; }, /priceNote/],
    ['introductory price as text', (d) => { d.services[0].introductoryPrice = '£35'; }, /introductoryPrice/],
    ['introductory price not below the standard one', (d) => { d.services[1].introductoryPrice = d.services[1].startingPrice; }, /introductoryPrice/],
    ['introductory price on a monthly plan', (d) => { d.services[5].introductoryPrice = 19; }, /monthly plans/],
    ['no launch offer switch', (d) => { delete d.launchOffer; }, /launchOffer\.active/],
    ['switch as text', (d) => { d.launchOffer.active = 'yes'; }, /launchOffer\.active/],
    ['offer on without its terms', (d) => { d.launchOffer.active = true; d.launchOffer.terms = []; }, /launchOffer\.terms/],
  ];
  for (const [what, breakIt, message] of broken) {
    const d = copy();
    breakIt(d);
    assert.throws(() => validateServices(d), message, what);
  }
  assert.throws(() => validateServices({ services: [] }), /non-empty/);
});

test('with the offer on, the build refuses a one-off service with no introductory price; switched off, it builds', () => {
  const copy = () => JSON.parse(JSON.stringify(services));
  for (const [k, s] of services.services.entries()) {
    if (s.unit) continue;
    const d = copy();
    d.launchOffer.active = true;
    delete d.services[k].introductoryPrice;
    assert.throws(() => validateServices(d), /needs an "introductoryPrice"/, `${s.slug} without an introductory price (offer on)`);
  }
  // The rollback: switched off, the build needs no introductory prices at all.
  const off = copy();
  off.launchOffer.active = false;
  for (const s of off.services) delete s.introductoryPrice;
  assert.doesNotThrow(() => validateServices(off), 'offer off, no introductory prices');
  const data = loadData();
  data.services = off;
  assert.doesNotThrow(() => buildSite(data), 'the switched-off site still builds');
});

test('prices are written as "from £X", with the unit', () => {
  assert.equal(formatPrice({ startingPrice: 249, unit: '' }), '£249');
  assert.equal(formatPrice({ startingPrice: 29, unit: '/month' }), '£29/month');
  assert.equal(formatPrice({ startingPrice: 1200, unit: '' }), '£1,200');
  const home = textOf(read('index.html'));
  const servicesPage = textOf(read('services/index.html'));
  for (const s of shown.services) {
    const price = formatPrice(s, services.currency);
    assert.ok(home.includes(`from ${price}`), `home shows "from ${price}"`);
    assert.ok(servicesPage.includes(`from ${price}`), `services page shows "from ${price}"`);
    assert.ok(servicesPage.includes(s.summary.replace(/'/g, '’')), `services page shows the ${s.name} summary`);
  }
  for (const page of [home, servicesPage]) assert.ok(page.includes(services.priceNote.replace(/'/g, '’')), 'the indicative-prices note is shown');
});

test('every price on every page comes from the data (data-price matches services.json)', () => {
  const bySlug = Object.fromEntries(shown.services.map((s) => [s.slug, formatPrice(s, services.currency)]));
  for (const file of ['index.html', 'services/index.html']) {
    const html = read(file);
    const found = [...html.matchAll(/data-price="([a-z-]+)">(?:<span class="price-from">from<\/span> <span class="price-amount">)?([^<]+?)\s*</g)];
    assert.equal(found.length, file === 'index.html' ? 6 : 12, `${file}: every service price is tagged`);
    for (const [, slug, price] of found) assert.equal(price, bySlug[slug], `${file}: ${slug}`);
  }
  const contact = read('contact/index.html');
  for (const s of shown.services) {
    const label = `from ${bySlug[s.slug]}${s.introductory ? ', introductory price' : ''}`;
    assert.ok(contact.includes(`data-price="${label}">${s.name} (${label})</option>`), `contact form offers ${s.name}`);
  }
});

test('changing a price in the data changes it everywhere on the next build', () => {
  for (const active of [true, false]) {
    const data = loadData();
    data.services.launchOffer.active = active;
    data.services.services[1][active ? 'introductoryPrice' : 'startingPrice'] = 175;
    const old = active ? '£149' : '£249';
    const built = buildSite(data);
    for (const file of ['index.html', 'services/index.html', 'contact/index.html']) {
      assert.ok(built[file].includes('£175'), `${file} shows the new price (offer ${active ? 'on' : 'off'})`);
      assert.ok(!built[file].includes(old), `${file} no longer shows the old one (offer ${active ? 'on' : 'off'})`);
    }
  }
});

test('the home job card works out its price line from the data', () => {
  const data = loadData();
  data.services.launchOffer.active = false;
  data.services.services[0].startingPrice = 45;
  data.services.services[5].startingPrice = 35;
  assert.match(buildSite(data)['index.html'], /data-price-line><span>From £45 one-off<\/span><span>From £35\/month<\/span><\/dd>/);
  data.services.launchOffer.active = true;
  data.services.services[0].introductoryPrice = 30;
  assert.match(buildSite(data)['index.html'], /data-price-line><span>From £30 one-off \(introductory\)<\/span><span>From £35\/month<\/span><\/dd>/);
});
