// The enquiry form: its rules, the email it writes and the mailto: link that opens it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, composeEmail, mailtoHref, plainText, oneLine, isEmail, isRealDate, todayIso, longDate, LIMITS } from '../assets/js/enquiry.js';
import { BUDGETS } from '../src/pages.mjs';
import { read, json, attrs, decode } from './helpers.mjs';

const site = json('data/site.json');
const services = [...json('data/services.json').services.map((s) => ({ slug: s.slug, name: s.name })), { slug: 'not-sure', name: 'Not sure yet' }];
const rules = { services, budgets: BUDGETS, today: '2026-12-03' };
const good = {
  name: 'Sam Example',
  business: 'Example Motors',
  email: 'sam@example.com',
  service: 'business-websites',
  description: 'We need a proper website for the garage, with opening hours and a booking enquiry.',
  budget: '£500 to £1,000',
  date: '2027-03-12',
};
const fieldsWithErrors = (values) => validate(values, rules).errors.map((e) => e.field);

test('a complete enquiry passes, and optional fields really are optional', () => {
  assert.equal(validate(good, rules).ok, true);
  const minimal = { ...good, business: '', budget: '', date: '' };
  assert.deepEqual(validate(minimal, rules).errors, []);
});

test('an empty form flags every required field, each with a message', () => {
  const result = validate({}, rules);
  assert.equal(result.ok, false);
  assert.deepEqual(result.errors.map((e) => e.field), ['name', 'email', 'service', 'description']);
  for (const e of result.errors) assert.ok(e.message.length > 10 && e.message.endsWith('.'), e.message);
});

test('names, emails and descriptions are checked properly', () => {
  assert.deepEqual(fieldsWithErrors({ ...good, name: '   ' }), ['name']);
  assert.deepEqual(fieldsWithErrors({ ...good, name: 'J' }), ['name']);
  assert.deepEqual(fieldsWithErrors({ ...good, name: 'x'.repeat(LIMITS.name.max + 1) }), ['name']);
  assert.deepEqual(fieldsWithErrors({ ...good, business: 'x'.repeat(LIMITS.business.max + 1) }), ['business']);
  for (const bad of ['sam', 'sam@', '@example.com', 'sam@example', 'sam example@example.com', 'sam@exa mple.com', 'sam@example.c']) {
    assert.ok(!isEmail(bad), `${bad} is rejected`);
    assert.deepEqual(fieldsWithErrors({ ...good, email: bad }), ['email'], bad);
  }
  for (const ok of ['sam@example.com', 'sam.o-brien+quotes@garage.example.co.uk', '  sam@example.com  ']) assert.ok(isEmail(ok), ok);
  assert.deepEqual(fieldsWithErrors({ ...good, description: 'Too short' }), ['description']);
  assert.deepEqual(fieldsWithErrors({ ...good, description: 'x'.repeat(LIMITS.description.max + 1) }), ['description']);
});

test('only listed services and budgets are accepted', () => {
  assert.deepEqual(fieldsWithErrors({ ...good, service: 'free-website' }), ['service']);
  assert.deepEqual(fieldsWithErrors({ ...good, service: '' }), ['service']);
  assert.equal(validate({ ...good, service: 'not-sure' }, rules).data.service, 'Not sure yet');
  assert.deepEqual(fieldsWithErrors({ ...good, budget: '£1' }), ['budget']);
});

test('the completion date must be real and not in the past', () => {
  assert.ok(isRealDate('2028-02-29'));
  assert.ok(!isRealDate('2027-02-29'));
  assert.ok(!isRealDate('2027-13-01'));
  assert.ok(!isRealDate('12/03/2027'));
  assert.deepEqual(fieldsWithErrors({ ...good, date: '2027-02-30' }), ['date']);
  assert.deepEqual(fieldsWithErrors({ ...good, date: '2026-12-02' }), ['date']);
  assert.deepEqual(fieldsWithErrors({ ...good, date: '2026-12-03' }), [], 'today is fine');
  assert.match(todayIso(new Date(2027, 0, 5)), /^2027-01-05$/);
  assert.equal(longDate('2027-03-12'), '12 March 2027');
});

test('line breaks can’t sneak into one-line fields (or the subject)', () => {
  assert.equal(oneLine('Sam\r\nBcc: someone@example.com'), 'Sam Bcc: someone@example.com');
  const { data } = validate({ ...good, name: 'Sam\nExample', business: 'Example\r\nMotors' }, rules);
  const email = composeEmail(data);
  assert.doesNotMatch(email.subject, /[\r\n]/);
  assert.equal(email.subject, 'Enquiry: Business websites (Sam Example, Example Motors)');
});

test('the email has every answer, and leaves out optional ones that are blank', () => {
  const { data } = validate(good, rules);
  const { subject, body } = composeEmail(data, { site: 'services.jsspec.uk' });
  assert.equal(subject, 'Enquiry: Business websites (Sam Example, Example Motors)');
  for (const line of ['Hi Jess,', good.description, 'Name: Sam Example', 'Business: Example Motors', 'Email: sam@example.com', 'Service: Business websites', 'Budget: £500 to £1,000', 'Ideal completion date: 12 March 2027', 'services.jsspec.uk']) {
    assert.ok(body.includes(line), `body has "${line}"`);
  }
  assert.match(body, /doesn't commit me to anything/);
  const bare = composeEmail(validate({ ...good, business: '', budget: '', date: '' }, rules).data);
  assert.equal(bare.subject, 'Enquiry: Business websites (Sam Example)');
  assert.doesNotMatch(bare.body, /Business:|Budget:|completion date/);
});

test('the mailto: link is encoded properly and decodes back to the same email', () => {
  const { data } = validate({ ...good, description: 'Line one & more?\nLine two: 50% off = #1' }, rules);
  const email = composeEmail(data);
  const href = mailtoHref(site.email, email);
  assert.ok(href.startsWith(`mailto:${site.email}?subject=`), href.slice(0, 60));
  const query = href.slice(href.indexOf('?') + 1);
  assert.doesNotMatch(query, /[ \n\r#]/, 'no raw spaces, line breaks or # in the link');
  const parts = query.split('&');
  assert.equal(parts.length, 2, 'a & in the text is encoded, so there are exactly two parameters');
  assert.ok(parts[1].startsWith('body='));
  assert.ok(parts[1].includes('%0D%0A'), 'line breaks are CRLF, as RFC 6068 asks');
  assert.ok(!/(?<!%0D)%0A/.test(parts[1]), 'no bare LF');
  assert.equal(decodeURIComponent(parts[0].slice('subject='.length)), email.subject);
  assert.equal(decodeURIComponent(parts[1].slice('body='.length)), email.body.replace(/\n/g, '\r\n'));
  assert.ok(href.includes('%C2%A3500'), 'the £ sign is UTF-8 encoded');
});

test('the copyable version starts with the address and subject', () => {
  const email = composeEmail(validate(good, rules).data);
  const text = plainText(site.email, email);
  assert.ok(text.startsWith(`To: ${site.email}\nSubject: ${email.subject}\n\n`));
  assert.ok(text.endsWith(email.body));
});

test('the contact page form matches these rules and uses the one configured address', () => {
  const html = read('contact/index.html');
  assert.ok(html.includes(`data-email="${site.email}"`), 'form carries the address from data/site.json');
  assert.ok(html.includes(`action="mailto:${site.email}"`), 'no-JavaScript fallback opens an email too');
  const options = [...html.matchAll(/<option value="([^"]*)" data-name="([^"]*)"(?: data-price="[^"]*")?>/g)].map((m) => ({ slug: m[1], name: decode(m[2]) }));
  assert.deepEqual(options, services, 'the service list is the data plus "Not sure yet"');
  const budgets = attrs(html.slice(html.indexOf('id="f-budget"')), 'option', 'value').slice(0, BUDGETS.length + 1).map(decode);
  assert.deepEqual(budgets, ['', ...BUDGETS]);
  for (const [field, needed] of [['name', true], ['business', false], ['email', true], ['service', true], ['description', true], ['budget', false], ['date', false]]) {
    const control = new RegExp(`<(?:input|select|textarea) id="f-${field}" name="${field}"[^>]*>`).exec(html)?.[0];
    assert.ok(control, `${field} has a control`);
    assert.equal(/\srequired\b/.test(control), needed, `${field} required = ${needed}`);
    assert.ok(html.includes(`<label for="f-${field}">`), `${field} has a label`);
    assert.ok(html.includes(`id="f-${field}-error"`), `${field} has an error slot`);
  }
  assert.ok(html.includes('aria-live="polite"'), 'errors and results are announced');
  assert.match(html, /<noscript>[\s\S]*?mailto:[^"]+"[\s\S]*?<\/noscript>/, 'without JavaScript, the address is still given');
  assert.match(html, /commits you to nothing/);
  assert.match(html, /opens your email app/);
  assert.match(html, /Copy enquiry/);
});

test('the only email address anywhere is the one in data/site.json', () => {
  for (const file of ['index.html', 'services/index.html', 'work/index.html', 'about/index.html', 'contact/index.html', 'privacy/index.html', '404.html']) {
    const found = new Set(read(file).match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || []);
    for (const address of found) assert.equal(address, site.email, `${file}: ${address}`);
  }
});
