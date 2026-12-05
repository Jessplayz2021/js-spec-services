// The launch offer: introductory starting prices for the first five customers who book at these
// prices, switched on and off by launchOffer.active in data/services.json. Every check here runs with
// the switch on and off, so turning the offer off is known to put the standard prices back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSite, loadData } from '../src/build.mjs';
import { BUDGETS } from '../src/pages.mjs';
import { validate, composeEmail } from '../assets/js/enquiry.js';
import { PAGES, read, decode, meta, textOf } from './helpers.mjs';

// Each row: [slug, standard price, introductory price]. Care plans keep their price either way.
const ROWS = [
  ['website-repairs', '£50', '£35'],
  ['single-page-websites', '£249', '£149'],
  ['business-websites', '£499', '£349'],
  ['business-automation', '£149', '£99'],
  ['bespoke-software', '£399', '£299'],
  ['website-maintenance', '£29/month', '£29/month'],
];

// Care and Care Pro, word for word as they were before the launch offer.
const CARE_PLANS = [
  'Care: £29/month, up to 2 requests and 30 minutes of work each month; initial response within 2 working days',
  'Care Pro: £59/month, up to 4 requests and 60 minutes of work each month; priority handling and a same-working-day initial response for requests received by 7pm',
  'Both plans include a monthly check of pages, forms and links, plus small updates and fixes within the plan limits',
  'Support is 6–8pm Monday to Friday, excluding bank holidays; Care Pro requests after 7pm or outside working days receive an initial response on the next working day',
  'Issues are prioritised by severity first, then by plan; a response is not a promise of a same-day repair',
  'Larger repairs and additional development are quoted separately and only start with your agreement',
  'Domains, hosting, advertising and paid third-party services are funded by you unless explicitly included in our agreement',
];

/** The site as it builds with the offer switched on or off. */
function build(active) {
  const data = loadData();
  data.services.launchOffer.active = active;
  return { data, files: buildSite(data) };
}
const STATES = [['on', true], ['off', false]];

/** { slug: [{ price, tagged }] } for every data-price element on a page. */
function pricesOn(html) {
  const out = {};
  const re = /data-price="([a-z-]+)">(?:<span class="price-from">from<\/span> <span class="price-amount">)?([^<]+?)\s*(?:<\/span>)?\s*(<span class="price-tag">[^<]*<\/span>)?<\/(?:p|td)>/g;
  for (const [, slug, price, tag] of html.matchAll(re)) (out[slug] ||= []).push({ price, tagged: Boolean(tag) });
  return out;
}

test('every pricing row shows the right price, with the switch on and off', () => {
  for (const [state, active] of STATES) {
    const { files } = build(active);
    for (const [file, perPage] of [['index.html', 1], ['services/index.html', 2]]) {
      const found = pricesOn(files[file]);
      for (const [slug, standard, intro] of ROWS) {
        const expected = active ? intro : standard;
        const discounted = active && standard !== intro;
        assert.equal(found[slug]?.length, perPage, `${file} (offer ${state}): ${slug} is shown ${perPage} time(s)`);
        for (const { price, tagged } of found[slug]) {
          assert.equal(price, expected, `${file} (offer ${state}): ${slug}`);
          assert.equal(tagged, discounted, `${file} (offer ${state}): ${slug} ${discounted ? 'is' : 'is not'} labelled introductory`);
        }
      }
    }
    const contact = files['contact/index.html'];
    for (const [slug, standard, intro] of ROWS) {
      const label = active && standard !== intro ? `from ${intro}, introductory price` : `from ${standard}`;
      assert.match(contact, new RegExp(`<option value="${slug}" data-name="[^"]+" data-price="${label}">[^<]+ \\(${label}\\)</option>`), `contact form (offer ${state}): ${slug}`);
    }
    const jobCard = /data-price-line>(.*?)<\/dd>/.exec(files['index.html'])[1];
    assert.equal(jobCard, active ? '<span>From £35 one-off (introductory)</span><span>From £29/month</span>' : '<span>From £50 one-off</span><span>From £29/month</span>', `job card (offer ${state})`);
  }
});

test('no £ amount on any page disagrees with the data, with the switch on and off', () => {
  const POUNDS = /£\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\/month)?/g;
  const budgets = BUDGETS.flatMap((b) => b.match(POUNDS) || []);
  for (const [state, active] of STATES) {
    const { files } = build(active);
    // What may appear: the price on show for each service, Care Pro's monthly price (written
    // into the maintenance plan text) and the budget ranges on the enquiry form.
    const allowed = new Set([...ROWS.map(([, standard, intro]) => (active ? intro : standard)), '£59/month', ...budgets]);
    for (const file of Object.values(PAGES)) {
      for (const amount of files[file].match(POUNDS) || []) {
        assert.ok(allowed.has(amount), `${file} (offer ${state}) shows ${amount}, which isn't a price in the data`);
      }
    }
    const offers = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(files['index.html'])[1]).makesOffer;
    assert.deepEqual(offers.map((o) => `£${o.priceSpecification.minPrice}${o.priceSpecification.unitText ? '/month' : ''}`), ROWS.map(([, standard, intro]) => (active ? intro : standard)), `structured data (offer ${state})`);
    assert.equal(offers.filter((o) => o.description).length, active ? 5 : 0, `structured data marks the introductory offers only (offer ${state})`);
    const description = meta(files['services/index.html'], 'description');
    assert.equal(description, active
      ? 'Introductory starting prices for the first five customers who book at these prices, on their first project with me. One-off work from £35 to £349, and website maintenance from £29/month.'
      : 'Six services with clear starting prices: from £50 for website repairs and improvements to £499 for business websites, and website maintenance from £29/month.', `services page description (offer ${state})`);
    assert.ok(description.length <= 200, 'the description still fits');
  }
});

test('no savings claims, crossed-out prices, countdowns, scarcity counters, VAT claims or testimonials', () => {
  const everywhere = [
    [/\bsav(?:e|es|ed|ing|ings)\s+(?:£|\d|up\s+to|over|money)/i, 'a savings claim'],
    [/\bwas\s+£|\bnow\s+(?:only\s+)?£|\bRRP\b|\d+\s*%\s*off\b|\bdiscount/i, 'a price comparison'],
    [/\bonly\b.{0,40}\bleft\b|\b(?:places?|slots?|spaces?|spots?)\s+(?:left|remaining)\b|\bremaining\b/i, 'a scarcity counter'],
    [/countdown|\bends?\s+(?:in|soon)\b|\bhurry\b|limited[- ]time|last chance|don[’']t miss/i, 'a countdown or pressure'],
    [/\bVAT\b/, 'a VAT claim'],
    [/testimonial|5[- ]star|★/i, 'a testimonial'],
  ];
  for (const [state, active] of STATES) {
    const { files } = build(active);
    for (const file of Object.values(PAGES)) {
      const html = files[file];
      const text = `${textOf(html)} ${meta(html, 'description')}`;
      for (const [pattern, what] of everywhere) assert.doesNotMatch(text, pattern, `${file} (offer ${state}) has ${what}`);
      assert.doesNotMatch(html, /<(?:s|del|strike)\b/i, `${file} (offer ${state}) has a crossed-out price`);
    }
    // The case studies mention saving a lap time, so the plain word is only banned where prices are.
    for (const file of ['index.html', 'services/index.html', 'contact/index.html']) {
      assert.doesNotMatch(textOf(files[file]), /\bsav(?:e|es|ed|ing|ings)\b/i, `${file} (offer ${state}) says "save"`);
    }
  }
  assert.doesNotMatch(read('assets/css/site.css'), /line-through/, 'no crossed-out styling');
});

test('the offer wording: introductory starting prices, first five customers at these prices, and the existing terms', () => {
  const { data, files } = build(true);
  const offer = data.services.launchOffer;
  assert.match(offer.summary, /^Introductory starting prices for the first five customers who book at these prices, on their first project/);
  const terms = offer.terms.join(' ');
  assert.match(terms, /written quote and your deposit has been paid/, 'when a place is confirmed');
  assert.match(terms, /not flat quotes/);
  assert.match(terms, /50% is paid up front as a deposit and the other 50% on completion/, 'the existing payment terms');
  assert.match(terms, /hosting/i);
  assert.match(terms, /Care and Care Pro stay at their usual monthly prices/);
  const services = textOf(files['services/index.html']);
  assert.ok(services.includes(offer.summary), 'the services page explains the offer');
  for (const term of offer.terms) assert.ok(services.includes(term.replace(/'/g, '’')), `the services page lists: ${term}`);
  assert.ok(services.includes('A quote you’ve accepted and paid the deposit on keeps the price we agreed.'), 'accepted quotes are honoured');
  for (const file of ['index.html', 'contact/index.html']) {
    assert.ok(textOf(files[file]).includes(offer.summary), `${file} mentions the offer`);
    assert.ok(files[file].includes('<a href="/services/#launch-offer">'), `${file} links to the terms`);
  }
  assert.ok(files['services/index.html'].includes('id="launch-offer"'), 'the terms have an anchor');
});

test('Care and Care Pro keep their prices, allowances and response times', () => {
  const care = loadData().services.services.find((s) => s.slug === 'website-maintenance');
  assert.equal(care.startingPrice, 29);
  assert.equal(care.unit, '/month');
  assert.ok(!('introductoryPrice' in care), 'no introductory price on the care plans');
  assert.deepEqual(care.included, CARE_PLANS);
  for (const [state, active] of STATES) {
    const page = textOf(build(active).files['services/index.html']);
    for (const line of CARE_PLANS) assert.ok(page.includes(line), `services page (offer ${state}): ${line.slice(0, 40)}…`);
  }
});

/** The service list the enquiry page gives site.js: read straight from the built <option>s. */
function formServices(contactHtml) {
  return [...contactHtml.matchAll(/<option value="([^"]+)" data-name="([^"]*)"(?: data-price="([^"]*)")?>/g)]
    .map(([, slug, name, price]) => ({ slug, name: decode(name), price: decode(price || '') }));
}

test('the enquiry draft carries the price the page is showing, with the switch on and off', () => {
  const values = { name: 'Sam Example', email: 'sam@example.com', service: 'single-page-websites', description: 'A one-page site for the garage, with opening hours and directions.' };
  for (const [state, active] of STATES) {
    const services = formServices(build(active).files['contact/index.html']);
    const rules = { services, budgets: BUDGETS, today: '2026-12-05' };
    const draft = (service) => composeEmail(validate({ ...values, service }, rules).data).body;
    assert.match(draft('single-page-websites'), active ? /^Service: Single-page websites\nStarting price shown: from £149, introductory price$/m : /^Service: Single-page websites\nStarting price shown: from £249$/m, `draft (offer ${state})`);
    assert.match(draft('website-maintenance'), /^Starting price shown: from £29\/month$/m, `care draft (offer ${state})`);
    assert.doesNotMatch(draft('not-sure'), /Starting price/, '"Not sure yet" has no price');
    assert.notEqual(draft('business-websites'), draft('single-page-websites'), 'a different service gives a different draft');
  }
});

test('changing the service still throws away a prepared draft, and the price is read fresh each time', () => {
  const site = read('assets/js/site.js');
  assert.match(site, /const FIELDS = \[[^\]]*'service'[^\]]*\];/, 'the service field is one of the watched fields');
  assert.match(site, /form\.addEventListener\('input', discardPreparedEnquiry\);/);
  assert.match(site, /form\.addEventListener\('change', discardPreparedEnquiry\);/);
  assert.match(site, /output\.value = '';\s*reopen\.removeAttribute\('href'\);/, 'the old draft and link are cleared');
  assert.match(site, /const rules = \(\) => \(\{\s*services: [^\n]*price: o\.dataset\.price \|\| ''/, 'rules() reads each option’s price when the draft is prepared');
  const prepare = /function prepare\(\) \{([\s\S]*?)\n  \}/.exec(site)[1];
  assert.match(prepare, /validate\(values\(\), rules\(\)\)/, 'every draft is built from the current answers and prices');
});

test('rollback: with the switch off, no trace of the offer is left on any page', () => {
  const { files } = build(false);
  for (const file of Object.values(PAGES)) {
    const html = files[file];
    assert.doesNotMatch(html, /introductory|launch-offer|price-tag|offer-line|first five/i, `${file} still mentions the offer`);
    for (const [, , intro] of ROWS.slice(0, 5)) {
      if (!ROWS.some(([, standard]) => standard === intro)) assert.ok(!html.includes(intro), `${file} still shows ${intro}`);
    }
  }
  const on = build(true).files;
  for (const file of ['work/index.html', 'about/index.html', 'privacy/index.html', '404.html']) {
    assert.equal(files[file], on[file], `${file} doesn't change with the switch`);
  }
});
