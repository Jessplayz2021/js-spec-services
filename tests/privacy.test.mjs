// This repository is public. Nothing private may end up in it: no personal paths, local
// addresses, private network names, tokens, other email addresses or private-project details.
import test from 'node:test';
import assert from 'node:assert/strict';
import { allFiles, read, json, TEXT_EXT, PAGES, textOf } from './helpers.mjs';

const site = json('data/site.json');
// The tests themselves have to spell out what they look for, so they're checked separately.
const files = allFiles().filter((f) => TEXT_EXT.test(f) && !f.startsWith('tests/'));
const testFiles = allFiles().filter((f) => f.startsWith('tests/'));

// Built from parts, so this file doesn't contain the strings it hunts for.
const TOKEN_PREFIXES = ['gh' + 'p_', 'gh' + 's_', 'gh' + 'o_', 'gh' + 'u_', 'gh' + 'r_', 'github' + '_pat_', 'sk-' + 'ant-', 'xox' + 'b-', 'AK' + 'IA'];
const PRIVATE = [
  [/[A-Za-z]:[\\/]+Users[\\/]/i, 'a Windows user folder'],
  [/(?:^|[\s"'(])\/(?:Users|home)\/[a-z]/i, 'a home folder path'],
  [new RegExp('127' + '\\.0\\.0\\.1'), 'a loopback address'],
  [/localhost:\d{2,5}(?!\d)/, 'a local port'],
  [/\.ts\.net\b/i, 'a tailnet host name'],
  [/tailnet|tailscale/i, 'private network details'],
  [/(?:^|[^a-z0-9.])\.jsspec(?![.\w])/i, 'the private .jsspec settings folder'],
  [/%USERPROFILE%|%APPDATA%|%LOCALAPPDATA%/i, 'a Windows profile variable'],
  [/(?:\+44\s?7\d{3}|\b07\d{3})\s?\d{3}\s?\d{3}\b/, 'a phone number'],
  [/BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/, 'a private key'],
];

test('the scan covers the site, its data, scripts and docs', () => {
  for (const must of ['index.html', 'contact/index.html', 'data/site.json', 'data/services.json', 'data/work.json', 'assets/js/site.js', 'assets/css/site.css', 'README.md', 'src/pages.mjs']) {
    assert.ok(files.includes(must), `${must} is scanned`);
  }
});

test('no personal paths, local addresses, private network names or keys in any file', () => {
  for (const file of files) {
    const text = read(file);
    // The preview server prints its own address; that's the one local URL allowed, in the
    // server and the README that explains it.
    const allowLocal = file === 'tools/serve.mjs' || file === 'README.md';
    for (const [pattern, what] of PRIVATE) {
      if (allowLocal && what === 'a local port') continue;
      assert.doesNotMatch(text, pattern, `${file} contains ${what}`);
    }
  }
});

test('no access tokens in any file, tests included', () => {
  for (const file of [...files, ...testFiles.filter((f) => f !== 'tests/privacy.test.mjs')]) {
    const text = read(file);
    for (const prefix of TOKEN_PREFIXES) assert.ok(!text.includes(prefix), `${file} contains something that looks like a token (${prefix}…)`);
  }
});

test('the only email address is the public business one (plus example.com placeholders)', () => {
  for (const file of [...files, ...testFiles]) {
    for (const address of read(file).match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []) {
      assert.ok(address === site.email || /@(?:[\w-]+\.)*example\.[a-z.]+$/.test(address), `${file}: ${address}`);
    }
  }
  assert.equal(site.email, 'jsspec.contact@gmail.com');
});

// Allow-lists, not deny-lists: this file is public, so it names only what may be linked, never
// what must stay private.
const PUBLIC_REPOS = ['JSspec-portfolio', 'OneNudge', 'js-spec-tune', 'js-spec-garage', 'js-spec-services'];
const PUBLIC_SITES = /^https:\/\/(?:jsspec\.uk|portfolio\.jsspec\.uk|onenudge\.jsspec\.uk|tune\.jsspec\.uk|services\.jsspec\.uk)(?:\/|$)/;
const REPO_LINK = /github\.com\/Jessplayz2021\/([\w.-]+)/g;

test('every GitHub link goes to a public repository on the list', () => {
  for (const file of files) {
    for (const [, repo] of read(file).matchAll(REPO_LINK)) {
      assert.ok(PUBLIC_REPOS.includes(repo.replace(/\.git$/, '')), `${file} links to a repository that isn't on the public list: ${repo}`);
    }
  }
});

test('case studies link only to public repositories and public sites', () => {
  for (const project of json('data/work.json').projects) {
    for (const link of project.links) {
      const repo = /github\.com\/Jessplayz2021\/([\w.-]+)/.exec(link.href)?.[1];
      if (project.visibility === 'private') assert.ok(!repo, `${project.name} is private, so it has no source link`);
      assert.ok(repo ? PUBLIC_REPOS.includes(repo) : PUBLIC_SITES.test(link.href), `${project.name}: ${link.href}`);
    }
  }
});

test('the public pages give away no machine details', () => {
  const machine = [/\bport \d/i, /\bAPPDATA\b/i, new RegExp('127' + '\\.0\\.0\\.1'), /\b[A-Z]:\\Users\b/i, /\.ts\.net\b/i, /\blocalhost\b/i];
  for (const file of [...Object.values(PAGES), 'data/work.json', 'data/services.json', 'data/site.json']) {
    const text = file.endsWith('.html') ? textOf(read(file)) : read(file);
    for (const pattern of machine) assert.doesNotMatch(text, pattern, file);
  }
});

test('case studies make no claims the repos can’t back up: no stats, users or testimonials', () => {
  const claims = /\b\d+(?:[.,]\d+)?\s?(?:%|percent|users|customers|clients|downloads|installs)\b|testimonial|5[- ]star|award|trusted by|industry[- ]leading|cutting[- ]edge|solutions? provider|passionate/i;
  for (const file of ['index.html', 'services/index.html', 'work/index.html', 'garages/index.html', 'about/index.html']) {
    assert.doesNotMatch(textOf(read(file)), claims, file);
  }
});

test('no notes for the site owner or builder are left in any public file', () => {
  // HTML comments ship to every visitor in view-source, so the published pages have none.
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    assert.doesNotMatch(read(f), /<!--/, `${f} has an HTML comment`);
  }
  // Escaped backslashes: in a plain string, '\b' is a backspace character and '\s' is just 's'.
  const NOTE = new RegExp('\\b(?:' + ['JE' + 'SS', 'TO' + 'DO', 'FIX' + 'ME', 'X' + 'XX'].join('|') + ')\\b\\s*:');
  for (const f of files) assert.doesNotMatch(read(f), NOTE, `${f} has a builder note`);
});
