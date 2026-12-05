// The browser files: no network calls, no HTML injection, nothing remembered about visitors,
// and the accessibility and motion rules the design depends on.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './helpers.mjs';

const scripts = ['assets/js/head.js', 'assets/js/site.js', 'assets/js/enquiry.js'];
const css = read('assets/css/site.css');

test('the browser scripts never talk to a server or store anything about the visitor', () => {
  const network = /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|navigator\.connection|import\s*\(\s*['"`]https?:/;
  const storage = /localStorage|sessionStorage|indexedDB|document\.cookie|caches\./;
  for (const file of scripts) {
    const code = read(file);
    assert.doesNotMatch(code, network, `${file} makes no network requests`);
    assert.doesNotMatch(code, storage, `${file} stores nothing`);
  }
});

test('the browser scripts build the page with textContent and createElement, never HTML strings', () => {
  const unsafe = new RegExp(['inner' + 'HTML', 'outer' + 'HTML', 'insertAdjacent' + 'HTML', 'document\\.' + 'write', '\\bev' + 'al\\s*\\(', 'new\\s+Func' + 'tion', 'setTimeout\\s*\\(\\s*[\'"`]'].join('|'));
  for (const file of scripts) assert.doesNotMatch(read(file), unsafe, file);
  const site = read('assets/js/site.js');
  assert.match(site, /textContent/);
  assert.match(site, /createElement/);
});

test('head.js only flags that JavaScript is on', () => {
  const code = read('assets/js/head.js').replace(/\/\/.*$/gm, '').trim();
  assert.equal(code, "document.documentElement.classList.add('js');");
});

test('the stylesheet loads nothing from elsewhere and uses system fonts only', () => {
  assert.doesNotMatch(css, /@import|url\(\s*['"]?(?:https?:)?\/\//i, 'no external CSS or images');
  assert.doesNotMatch(css, /@font-face/, 'no web fonts, so nothing shifts while one loads');
  assert.match(css, /--font: Inter, ui-sans-serif, system-ui/, 'the JS SPEC font stack');
});

test('the design keeps the JS SPEC palette from jsspec.uk', () => {
  assert.match(css, /--eco: #a9d9b5;/, 'Eco green (rgb 169, 217, 181)');
  assert.match(css, /--mint: #b3e6c1;/);
  assert.match(css, /--bg: #202423;/, 'the dark green-grey');
  assert.match(css, /--grey: #303030;/, 'the brand mark grey (rgb 48, 48, 48)');
});

test('focus is always visible, inputs are 16px and motion can be turned off', () => {
  assert.match(css, /:focus-visible \{ outline: 3px solid #fff;/, 'a strong focus ring everywhere');
  const removed = [...css.matchAll(/([^{}]+):focus-visible\s*\{\s*outline:\s*none/g)].map((m) => m[1].trim());
  assert.deepEqual(removed, ['.stretched'], 'only the stretched card link hides its ring, because its whole card shows one instead');
  assert.match(css, /\.service-card:focus-within \{ outline: 3px solid #fff;/);
  assert.match(css, /\.work-card:focus-within \{ outline: 3px solid #fff;/);
  assert.match(css, /\.field input, \.field select, \.field textarea, \.enquiry-text \{[^}]*font-size: 16px;/, 'form fields are 16px, so phones don’t zoom');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^]*?animation: none !important;/, 'reduced motion switches animation off');
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{/, 'animation is only added when motion is welcome');
  assert.match(css, /\.btn \{[^}]*min-height: 52px;/, 'buttons are comfortably over 44px tall');
  assert.match(css, /\.nav-links a \{[^}]*min-height: 44px;/, 'menu links are at least 44px tall');
});

test('the page opens the mail app in exactly one place, behind a cancellable event', () => {
  const code = read('assets/js/site.js');
  const navigations = code.match(/location\.(?:href\s*=|assign\(|replace\()|window\.open\(/g) || [];
  assert.equal(navigations.length, 1, 'one hand-off to the mail app');
  assert.match(code, /new CustomEvent\('enquiry:mailto', \{ detail: \{ href: ready\.href \}, cancelable: true \}\)/);
  assert.match(code, /if \(form\.dispatchEvent\(handOff\)\) window\.location\.href = ready\.href;/, 'a cancelled event means no navigation, so browser tests never open a real mail app');
});

test('at 320px the header still fits: the Menu button drops its visible word but keeps its name', () => {
  const narrow = /@media \(max-width: 359px\) \{([^]*?)\n\}/.exec(css)?.[1] || '';
  assert.match(narrow, /\.nav-toggle \{[^}]*min-width: 44px;/, 'the button stays at least 44px wide');
  assert.match(narrow, /\.nav-toggle-label \{[^}]*clip-path: inset\(50%\);/, 'the word is hidden visually only');
  assert.doesNotMatch(narrow, /display: none/, 'nothing is removed for screen readers');
});
