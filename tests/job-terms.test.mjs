// "How a job works" on the services page, and the standard terms behind it. The site and the
// job pack (docs/job-pack/README.md) must say the same thing, so both are checked here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JOB_STAGES } from '../src/pages.mjs';
import { read, json, textOf } from './helpers.mjs';

const services = read('services/index.html');
const section = /<section class="section shell how-job" id="how-a-job-works"[\s\S]*?<\/section>/.exec(services)?.[0] || '';
const words = textOf(section);
const pack = read('docs/job-pack/README.md');
/** The "Standard" column of a row in the job pack's standard terms table. */
const term = (name) => new RegExp(`^\\| ${name} \\| ([^|]+) \\|`, 'm').exec(pack)?.[1].trim() || '';

test('the services page walks through a job in nine steps, in order', () => {
  assert.ok(section, 'the section is on the services page');
  const steps = JOB_STAGES.flatMap((stage) => stage.steps.map(([title]) => title));
  assert.deepEqual(steps, [
    'Enquiry',
    'A free chat',
    'Written scope and quote',
    'Half as a deposit',
    'Build, with 2 rounds of changes',
    '7 days to check',
    'The balance on acceptance',
    'Hand-over',
    '30 days of free fixes',
  ]);
  const shown = [...section.matchAll(/<h4>([^<]+)<\/h4>/g)].map((m) => m[1]);
  assert.deepEqual(shown, steps, 'every step is shown, in order');
  assert.deepEqual([...section.matchAll(/class="job-step-num" aria-hidden="true">(\d+)</g)].map((m) => Number(m[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

test('the site and the job pack agree on the standard terms', () => {
  // Each pair: what the pack's standard terms table says, and what the services page says.
  const pairs = [
    [term('Quote valid for'), /^30 days from the quote date$/, /The quote is valid for 30 days\./],
    [term('Payment'), /^Half as a deposit before work starts; the balance is due when the work is accepted$/, /pay half the price as a deposit\. Work starts once it arrives\..*The other half is due on completion, which means once the work is accepted\./],
    [term('Rounds of changes'), /^2 before sign-off, unless the quote says otherwise\. Extra rounds are quoted\.$/, /with 2 rounds of changes before sign-off\. Any extra rounds are priced first\./],
    [term('Checking the work'), /^7 days to check\. No reply within 7 days counts as accepted\.$/, /you have 7 days to check it against what we agreed\. If I don’t hear back, it counts as accepted\./],
    [term('Fixes after sign-off'), /^Anything not working as agreed is fixed free for 30 days\. New features or changes are quoted\. After that, Care or a new quote\.$/, /Anything that doesn’t work as agreed is fixed free for 30 days\. After that, a Care plan covers your website, if you want one, or fixes are quoted\./],
  ];
  for (const [packSays, packPattern, sitePattern] of pairs) {
    assert.match(packSays, packPattern, 'the job pack still says this (if it changed, change the services page too)');
    assert.match(words, sitePattern, `the services page says the same as the pack: ${packSays}`);
  }
  assert.match(words, /Every account is in your name\. Your domain, hosting and anything else the job needs are opened in your name/);
  assert.match(read('docs/job-pack/who-owns-what.md'), /is opened \*\*in your name, with your email address\*\*/, 'the pack puts every account in the customer’s name');
  assert.match(words, /None of this reduces your legal rights if you’re buying as an individual\./);
});

test('cancelling: the services page says what the job pack says', () => {
  assert.match(term('Cancelling'), /^Deposit refunded in full before work starts\. After that, you pay for the work already done, up to the quoted price\. Individual customers keep their 14-day cancellation right\.$/);
  assert.match(textOf(services), /What if I change my mind\? Before work starts, your deposit is refunded in full\. After that, you pay for the work already done, never more than the quoted price\. If you’re buying as an individual rather than a business, you keep your 14-day cancellation right\./);
});

test('the home and contact pages point to how a job works', () => {
  assert.ok(read('index.html').includes('href="/services/#how-a-job-works"'), 'home');
  assert.ok(read('contact/index.html').includes('href="/services/#how-a-job-works"'), 'contact');
});

test('the structured data lists every service at its price on show, with no ratings, reviews, address or phone', () => {
  const site = json('data/site.json');
  const data = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(read('index.html'))[1]);
  assert.equal(data['@type'], 'ProfessionalService');
  assert.equal(data.name, site.name);
  assert.equal(data.email, site.email);
  assert.ok(Array.isArray(data.areaServed) && data.areaServed.length > 0, 'areaServed');
  const list = json('data/services.json').services;
  assert.deepEqual(data.makesOffer.map((o) => o.itemOffered.name), list.map((s) => s.name));
  assert.deepEqual(data.makesOffer.map((o) => o.itemOffered.url), list.map((s) => `${site.url}/services/#${s.slug}`));
  const keys = JSON.stringify(data).match(/"[A-Za-z@]+":/g).map((k) => k.slice(1, -2));
  for (const banned of ['aggregateRating', 'review', 'reviews', 'ratingValue', 'address', 'streetAddress', 'postalCode', 'telephone', 'faxNumber', 'geo']) {
    assert.ok(!keys.includes(banned), `no "${banned}" in the structured data`);
  }
});
