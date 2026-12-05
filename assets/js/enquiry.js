// The enquiry form's rules and the email it writes. No DOM here, so tests run it in Node.
// Nothing is sent anywhere: the page turns the result into a mailto: link or copyable text.

export const LIMITS = Object.freeze({
  name: { min: 2, max: 100 },
  business: { max: 120 },
  email: { max: 254 },
  description: { min: 20, max: 2000 },
});

// Long mailto: links can be cut short by some email apps; past this, the page suggests copying.
export const MAILTO_SOFT_LIMIT = 1800;

const EMAIL = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Trimmed text; never null. */
export function clean(value) {
  return String(value ?? '').trim();
}

/** One line of text: no line breaks or tabs (they'd break a subject line), single spaces. */
export function oneLine(value) {
  return clean(value).replace(/[\r\n\t\f\v]+/g, ' ').replace(/ {2,}/g, ' ');
}

/** Multi-line text with tidy line endings and no runs of blank lines. */
export function tidyText(value) {
  return clean(value).replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n');
}

export function isEmail(value) {
  const v = clean(value);
  return v.length <= LIMITS.email.max && EMAIL.test(v);
}

/** Today's date as YYYY-MM-DD in the visitor's own time zone. */
export function todayIso(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** True for a real calendar date written as YYYY-MM-DD. */
export function isRealDate(iso) {
  const m = ISO_DATE.exec(iso);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1) return false;
  const days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return d <= days && y >= 2000 && y <= 2100;
}

/** "12 March 2027" from "2027-03-12". */
export function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/**
 * Checks the form's values.
 * @param {object} values  { name, business, email, service, description, budget, date } as typed
 * @param {object} rules   { services: [{ slug, name, price }], budgets: [string], today: 'YYYY-MM-DD' }
 *                          (price is the starting price the page showed, e.g. "from £149"; optional)
 * @returns {{ ok: boolean, errors: { field: string, message: string }[], data: object }}
 */
export function validate(values, { services = [], budgets = [], today = todayIso() } = {}) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  const name = oneLine(values.name);
  if (!name) add('name', 'Enter your name.');
  else if (name.length < LIMITS.name.min) add('name', `Your name needs at least ${LIMITS.name.min} characters.`);
  else if (name.length > LIMITS.name.max) add('name', `Keep your name to ${LIMITS.name.max} characters or fewer.`);

  const business = oneLine(values.business);
  if (business.length > LIMITS.business.max) add('business', `Keep the business name to ${LIMITS.business.max} characters or fewer.`);

  const email = clean(values.email);
  if (!email) add('email', 'Enter your email address, so I can reply.');
  else if (!isEmail(email)) add('email', 'Enter an email address in the right format, like name@example.com.');

  const slug = clean(values.service);
  const service = services.find((s) => s.slug === slug);
  if (!service) add('service', 'Choose the type of service, or “Not sure yet”.');

  const description = tidyText(values.description);
  if (!description) add('description', 'Tell me a little about the project.');
  else if (description.length < LIMITS.description.min) add('description', `Add a bit more detail: at least ${LIMITS.description.min} characters.`);
  else if (description.length > LIMITS.description.max) add('description', `Keep it to ${LIMITS.description.max.toLocaleString('en-GB')} characters or fewer. You can send more in a follow-up email.`);

  const budget = clean(values.budget);
  if (budget && !budgets.includes(budget)) add('budget', 'Choose a budget from the list, or leave it blank.');

  const date = clean(values.date);
  if (date && !isRealDate(date)) add('date', 'Enter a real date, or leave it blank.');
  else if (date && date < today) add('date', 'Choose a date that hasn’t passed yet, or leave it blank.');

  return {
    ok: errors.length === 0,
    errors,
    data: { name, business, email, service: service ? service.name : '', serviceSlug: slug, price: service ? oneLine(service.price) : '', description, budget, date },
  };
}

/** The email the enquiry becomes. Lines are joined with \n; mailtoHref turns them into CRLF. */
export function composeEmail(data, { site = 'services.jsspec.uk' } = {}) {
  const who = data.business ? `${data.name}, ${data.business}` : data.name;
  const subject = oneLine(`Enquiry: ${data.service} (${who})`);
  const details = [
    `Name: ${data.name}`,
    data.business ? `Business: ${data.business}` : null,
    `Email: ${data.email}`,
    `Service: ${data.service}`,
    data.price ? `Starting price shown: ${data.price}` : null,
    data.budget ? `Budget: ${data.budget}` : null,
    data.date ? `Ideal completion date: ${longDate(data.date)}` : null,
  ].filter(Boolean);
  const body = [
    'Hi Jess,',
    '',
    data.description,
    '',
    '----',
    ...details,
    '',
    `Sent from the enquiry form on ${site}. Sending this doesn't commit me to anything.`,
  ].join('\n');
  return { subject, body };
}

/** mailto: link with an encoded subject and body (RFC 6068: line breaks as %0D%0A). */
export function mailtoHref(address, { subject, body }) {
  const crlf = String(body).replace(/\r?\n/g, '\r\n');
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(crlf)}`;
}

/** The same email as plain text, for copying into any email app. */
export function plainText(address, { subject, body }) {
  return `To: ${address}\nSubject: ${subject}\n\n${body}`;
}
