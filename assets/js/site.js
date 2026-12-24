import { garageDemo } from './garage.js';
// Page behaviour: the mobile menu and the enquiry form. Everything works without this file too:
// the menu shows as a row of links and the form falls back to the browser's own checks.
import { validate, composeEmail, mailtoHref, plainText, todayIso, MAILTO_SOFT_LIMIT } from './enquiry.js';

const SITE_HOST = 'services.jsspec.uk';

// ------------------------------------------------------------------ mobile menu

function setUpMenu() {
  const header = document.querySelector('.site-header');
  const toggle = header && header.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');
  if (!header || !toggle || !menu) return;
  const wide = window.matchMedia('(min-width: 901px)');

  const setOpen = (open, { focusToggle = false } = {}) => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open && focusToggle) toggle.focus();
  };

  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('is-open')) setOpen(false, { focusToggle: true });
  });
  document.addEventListener('click', (event) => {
    if (header.classList.contains('is-open') && !header.contains(event.target)) setOpen(false);
  });
  menu.addEventListener('focusout', (event) => {
    if (!wide.matches && header.classList.contains('is-open') && event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  wide.addEventListener('change', () => setOpen(false));
}

// ------------------------------------------------------------------ clipboard

async function copyText(text, fallbackField, stillCurrent = () => true) {
  try {
    if (!navigator.clipboard || !window.isSecureContext) throw new Error('No clipboard');
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (fallbackField && stillCurrent()) {
      fallbackField.focus();
      fallbackField.select();
    }
    return false;
  }
}

function setUpCopyButtons() {
  for (const button of document.querySelectorAll('button[data-copy]')) {
    const status = document.getElementById('copy-address-status');
    button.addEventListener('click', async () => {
      const ok = await copyText(button.dataset.copy);
      const label = ok ? 'Copied' : 'Copy failed: select the address instead';
      button.textContent = label;
      if (status) status.textContent = ok ? 'Email address copied.' : 'Couldn’t copy. Select the address and copy it yourself.';
      window.setTimeout(() => { button.textContent = 'Copy address'; }, 2400);
    });
  }
}

// ------------------------------------------------------------------ enquiry form

const FIELDS = ['name', 'business', 'email', 'service', 'description', 'budget', 'date'];

function setUpEnquiry() {
  const form = document.getElementById('enquiry-form');
  if (!form) return;
  const address = form.dataset.email;
  const summary = document.getElementById('error-summary');
  const summaryList = document.getElementById('error-list');
  const status = document.getElementById('form-status');
  const result = document.getElementById('enquiry-result');
  const resultMessage = document.getElementById('result-message');
  const output = document.getElementById('enquiry-text');
  const reopen = document.getElementById('reopen-mail');
  const serviceSelect = form.elements.namedItem('service');
  const budgetSelect = form.elements.namedItem('budget');
  const dateInput = form.elements.namedItem('date');
  let generation = 0;

  // Read from the page each time, so the draft always carries the price the page is showing now.
  const rules = () => ({
    services: [...serviceSelect.options].filter((o) => o.value).map((o) => ({ slug: o.value, name: o.dataset.name || o.textContent, price: o.dataset.price || '' })),
    budgets: [...budgetSelect.options].map((o) => o.value).filter(Boolean),
    today: todayIso(),
  });

  // Our own checks replace the browser's bubbles, so every error is written out in the page.
  form.noValidate = true;
  dateInput.min = todayIso();

  const wanted = new URLSearchParams(window.location.search).get('service');
  if (wanted && [...serviceSelect.options].some((o) => o.value === wanted)) serviceSelect.value = wanted;

  const values = () => Object.fromEntries(FIELDS.map((f) => [f, form.elements.namedItem(f).value]));
  const control = (field) => document.getElementById(`f-${field}`);
  const hintId = (field) => (document.getElementById(`f-${field}-hint`) ? `f-${field}-hint` : '');

  function setFieldError(field, message) {
    const input = control(field);
    const error = document.getElementById(`f-${field}-error`);
    error.textContent = '';
    if (message) {
      const prefix = document.createElement('span');
      prefix.className = 'sr-only';
      prefix.textContent = 'Error: ';
      error.append(prefix, message);
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', [hintId(field), error.id].filter(Boolean).join(' '));
    } else {
      error.hidden = true;
      input.removeAttribute('aria-invalid');
      if (hintId(field)) input.setAttribute('aria-describedby', hintId(field));
      else input.removeAttribute('aria-describedby');
    }
  }

  function renderSummary(errors) {
    summaryList.replaceChildren(...errors.map(({ field, message }) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = `#f-${field}`;
      link.textContent = message;
      link.addEventListener('click', (event) => {
        event.preventDefault();
        control(field).focus();
      });
      item.append(link);
      return item;
    }));
    summary.hidden = errors.length === 0;
  }

  function showErrors(errors) {
    for (const field of FIELDS) setFieldError(field, (errors.find((e) => e.field === field) || {}).message || '');
    renderSummary(errors);
    result.hidden = true;
    const count = errors.length === 1 ? 'There’s 1 problem' : `There are ${errors.length} problems`;
    status.textContent = `${count} with your enquiry. ${errors[0].message}`;
    summary.focus();
  }

  function clearErrors() {
    for (const field of FIELDS) setFieldError(field, '');
    renderSummary([]);
  }

  // A prepared enquiry belongs to the answers at that moment, not later edits.
  function discardPreparedEnquiry(event) {
    if (!FIELDS.includes(event.target.name)) return;
    generation += 1;
    const wasVisible = !result.hidden;
    result.hidden = true;
    output.value = '';
    reopen.removeAttribute('href');
    if (wasVisible) status.textContent = 'Your answers changed. Prepare the enquiry again.';
  }
  form.addEventListener('input', discardPreparedEnquiry);
  form.addEventListener('change', discardPreparedEnquiry);

  // Once a field has been flagged, clear its message as soon as it's fixed (no new errors while typing).
  form.addEventListener('input', (event) => {
    const field = event.target.name;
    if (!FIELDS.includes(field) || control(field).getAttribute('aria-invalid') !== 'true') return;
    const { errors } = validate(values(), rules());
    if (!errors.some((e) => e.field === field)) {
      setFieldError(field, '');
      const remaining = errors.filter((e) => control(e.field).getAttribute('aria-invalid') === 'true');
      renderSummary(remaining);
    }
  });

  function prepare() {
    const checked = validate(values(), rules());
    if (!checked.ok) {
      showErrors(checked.errors);
      return null;
    }
    clearErrors();
    generation += 1;
    const email = composeEmail(checked.data, { site: SITE_HOST });
    const href = mailtoHref(address, email);
    output.value = plainText(address, email);
    reopen.href = href;
    return { email, href };
  }

  function showResult(message) {
    resultMessage.textContent = message;
    result.hidden = false;
    result.focus();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const ready = prepare();
    if (!ready) return;
    const long = ready.href.length > MAILTO_SOFT_LIMIT;
    showResult(`Your email app should have opened with everything filled in. Check it and press send.${long ? ' It’s a long one, and some email apps cut long drafts short: if anything’s missing, copy the enquiry below instead.' : ''}`);
    status.textContent = 'Opening your email app with the enquiry filled in.';
    // The one place the page hands the email to the visitor's mail app. It announces the link
    // first in a cancellable event, so a browser test can take the link and stop the hand-off
    // without the test machine's own mail app opening.
    const handOff = new CustomEvent('enquiry:mailto', { detail: { href: ready.href }, cancelable: true });
    if (form.dispatchEvent(handOff)) window.location.href = ready.href;
  });

  document.getElementById('copy-enquiry').addEventListener('click', async () => {
    const ready = prepare();
    if (!ready) return;
    showResult('Here’s your enquiry. Paste it into a new email to the address above.');
    const current = generation;
    const stillCurrent = () => generation === current;
    const ok = await copyText(output.value, output, stillCurrent);
    if (!stillCurrent()) return;
    status.textContent = ok ? 'Enquiry copied. Paste it into an email.' : 'Couldn’t copy automatically. The enquiry is selected: press Ctrl+C, or Cmd+C on a Mac.';
    resultMessage.textContent = ok ? `Copied. Paste it into a new email to ${address} and send it.` : 'Couldn’t copy automatically, so the enquiry below is selected. Press Ctrl+C (Cmd+C on a Mac) to copy it.';
  });

  document.getElementById('copy-result').addEventListener('click', async () => {
    const current = generation;
    const stillCurrent = () => generation === current;
    const ok = await copyText(output.value, output, stillCurrent);
    if (!stillCurrent()) return;
    status.textContent = ok ? 'Enquiry copied.' : 'Couldn’t copy automatically. The enquiry is selected: press Ctrl+C, or Cmd+C on a Mac.';
  });
}

setUpMenu();
setUpCopyButtons();
setUpEnquiry();

garageDemo(document.querySelector('[data-demo-board]'));
