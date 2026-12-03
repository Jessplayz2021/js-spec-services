// A tiny, escaping HTML template helper for the build step.
// Everything interpolated into html`` is escaped unless it is itself the result of html`` or raw().

class Safe {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

/** Marks trusted markup (written in this repo, never from data) as safe to insert as-is. */
export function raw(markup) {
  return new Safe(String(markup));
}

/** Curly apostrophes in data text (don't -> don’t), so the JSON can stay easy to type. */
export function typography(text) {
  return text.replace(/([A-Za-z0-9])'([A-Za-z])/g, '$1’$2');
}

function render(value) {
  if (value === null || value === undefined || value === false) return '';
  if (Array.isArray(value)) return value.map(render).join('');
  if (value instanceof Safe) return value.text;
  return esc(typography(String(value)));
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, k) => { out += render(value) + strings[k + 1]; });
  return new Safe(out);
}

/** "£249", "£29/month", "£1,200". */
export function formatPrice(service, currency = '£') {
  const amount = Number(service.startingPrice).toLocaleString('en-GB', { maximumFractionDigits: 2 });
  return `${currency}${amount}${service.unit || ''}`;
}

/** "12 March 2027" from "2027-03-12" (no time zones involved). */
export function longDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${months[m - 1]} ${y}`;
}
