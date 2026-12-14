// The shared page frame: <head> metadata, the header and the footer.
import { html, raw } from './html.mjs';

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "base-uri 'none'",
  "manifest-src 'self'",
  'upgrade-insecure-requests',
].join('; ');

export const NAV = [
  { href: '/services/', label: 'Services' },
  { href: '/work/', label: 'Work' },
  { href: '/about/', label: 'About' },
];

export const icon = {
  arrow: raw('<svg class="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
  out: raw('<svg class="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M7 13l6-6m-5 0h5v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
  check: raw('<svg class="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4.5 10.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
  dot: raw('<svg class="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="3" fill="currentColor"/></svg>'),
  lock: raw('<svg class="icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="4.5" y="9" width="11" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>'),
};

function pageUrl(site, path) {
  return site.url + path;
}

/**
 * @param {object} site      data/site.json
 * @param {object} page      { path, title, description, body, current, noindex, jsonLd }
 * @param {object} assets    { css, headJs, siteJs } versioned URLs
 */
export function layout(site, page, assets) {
  const url = pageUrl(site, page.path);
  const fullTitle = page.path === '/' ? `${site.name}: ${page.title}` : `${page.title} | ${site.name}`;
  const ogImage = `${site.url}/assets/img/og.png`;
  const year = site.updated.slice(0, 4);
  const navItems = NAV.map((item) => html`<li><a href="${item.href}"${page.current === item.href ? raw(' aria-current="page"') : ''}>${item.label}</a></li>`);
  const ctaCurrent = page.current === '/contact/' ? raw(' aria-current="page"') : '';

  return html`<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${fullTitle}</title>
<meta name="description" content="${page.description}">
${page.noindex ? raw('<meta name="robots" content="noindex">\n') : raw(`<link rel="canonical" href="${url}">\n`)}<meta name="theme-color" content="${site.themeColor}">
<meta name="color-scheme" content="dark">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}">
<meta property="og:locale" content="en_GB">
<meta property="og:title" content="${page.ogTitle || fullTitle}">
<meta property="og:description" content="${page.description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="JS SPEC // SERVICES: Built properly. Built for you.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${page.ogTitle || fullTitle}">
<meta name="twitter:description" content="${page.description}">
<meta name="twitter:image" content="${ogImage}">
<meta name="twitter:image:alt" content="JS SPEC // SERVICES: Built properly. Built for you.">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="stylesheet" href="${assets.css}">
<script src="${assets.headJs}"></script>
<script type="module" src="${assets.siteJs}"></script>
${page.jsonLd ? html`<script type="application/ld+json">${raw(JSON.stringify(page.jsonLd).replace(/</g, '\\u003c'))}</script>\n` : ''}</head>
<body${page.bodyClass ? html` class="${page.bodyClass}"` : ''}>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header">
  <nav class="nav shell" aria-label="Main">
    <a class="brand" href="/"${page.path === '/' ? raw(' aria-current="page"') : ''}>
      <span class="brand-mark" aria-hidden="true">JS</span>
      <span class="brand-name">JS SPEC <span class="brand-sub">// SERVICES</span></span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-menu">
      <span class="nav-toggle-bars" aria-hidden="true"><span></span><span></span></span>
      <span class="nav-toggle-label">Menu</span>
    </button>
    <div class="nav-menu" id="nav-menu">
      <ul class="nav-links">
        ${navItems}
      </ul>
      <a class="btn btn-primary btn-small nav-cta" href="/contact/"${ctaCurrent}>Start an enquiry</a>
    </div>
  </nav>
</header>
<main id="main" tabindex="-1">
${page.body}
</main>
<footer class="site-footer">
  <div class="shell footer-grid">
    <div class="footer-brand">
      <a class="brand" href="/">
        <span class="brand-mark" aria-hidden="true">JS</span>
        <span class="brand-name">JS SPEC <span class="brand-sub">// SERVICES</span></span>
      </a>
      <p>Independent websites, automation and bespoke software for businesses ${site.area}.</p>
      <p class="footer-motto">${site.tagline}</p>
    </div>
    <nav class="footer-col" aria-label="Footer">
      <h2 class="footer-heading">This site</h2>
      <ul>
        <li><a href="/services/">Services and prices</a></li>
        <li><a href="/garages/">For garages</a></li>
        <li><a href="/work/">Work</a></li>
        <li><a href="/about/">About</a></li>
        <li><a href="/contact/">Contact</a></li>
        <li><a href="/privacy/">Privacy</a></li>
      </ul>
    </nav>
    <div class="footer-col">
      <h2 class="footer-heading">Elsewhere</h2>
      <ul>
        <li><a href="${site.portfolio}">portfolio.jsspec.uk</a></li>
        <li><a href="${site.github}">GitHub</a></li>
        <li><a href="${site.source}">This site's source</a></li>
      </ul>
    </div>
    <div class="footer-col">
      <h2 class="footer-heading">Get in touch</h2>
      <ul>
        <li><a href="/contact/">Enquiry form</a></li>
        <li><a class="footer-email" href="mailto:${site.email}">${site.email.split('@')[0]}${raw('<wbr>')}@${site.email.split('@')[1]}</a></li>
      </ul>
    </div>
  </div>
  <div class="shell footer-base">
    <span>© ${year} ${site.owner} · JS SPEC</span>
    <span>No cookies, no trackers, no analytics.</span>
  </div>
</footer>
</body>
</html>
`;
}
