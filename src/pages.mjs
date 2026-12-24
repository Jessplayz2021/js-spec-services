// Every page's content. Prices, services and case studies come from data/*.json.
import { html, raw, formatPrice, longDate, withActivePrices } from './html.mjs';
import { bays, stages } from '../assets/js/garage.js';
import { icon } from './layout.mjs';

const pad = (n) => String(n).padStart(2, '0');

// The small label beside a price while its introductory (launch) price is on show.
function offerTag(s, services) {
  return s.introductory ? html` <span class="price-tag">${services.launchOffer.label}</span>` : '';
}

// One line about the launch offer, linking to the full terms on the services page.
function offerLine(services) {
  return html`${services.launchOffer.summary} <a href="/services/#launch-offer">How the introductory prices work</a>.`;
}

export const BUDGETS = ['Under £250', '£250 to £500', '£500 to £1,000', '£1,000 to £2,500', 'Over £2,500', 'Not sure yet'];

// How a job works, from first email to after hand-over. These are the standard terms from
// docs/job-pack/README.md: change one here and change it in the job pack too.
export const JOB_STAGES = [
  {
    label: 'Before you pay anything',
    steps: [
      ['Enquiry', 'Tell me about the job, with the enquiry form or plain email. A rough idea is plenty.'],
      ['A free chat', 'We talk it through, by email or a call, so I understand what you actually need. It costs nothing and commits you to nothing.'],
      ['Written scope and quote', 'What’s in, what’s out, the price and the timeline, all in writing. The quote is valid for 30 days.'],
    ],
  },
  {
    label: 'The build',
    steps: [
      ['Half as a deposit', 'Say yes in writing and pay half the price as a deposit. Work starts once it arrives.'],
      ['Build, with 2 rounds of changes', 'You see it as it comes together, with 2 rounds of changes before sign-off. Any extra rounds are priced first.'],
      ['7 days to check', 'When it’s ready, you have 7 days to check it against what we agreed. If I don’t hear back, it counts as accepted.'],
    ],
  },
  {
    label: 'Hand-over and after',
    steps: [
      ['The balance on acceptance', 'The other half is due on completion, which means once the work is accepted.'],
      ['Hand-over', 'You get the work, notes on how it works and a hand-over sheet listing where everything lives.'],
      ['30 days of free fixes', 'Anything that doesn’t work as agreed is fixed free for 30 days. After that, a Care plan covers your website, if you want one, or fixes are quoted.'],
    ],
  },
];

function jobSteps() {
  let n = 0;
  return html`<section class="section shell how-job" id="how-a-job-works" aria-labelledby="how-job-title">
  ${sectionHead({ eyebrow: 'How a job works', id: 'how-job-title', title: raw('From first email <br>to hand-over.'), text: 'The same nine steps for every job, so you always know what happens next and when money changes hands.' })}
  <ol class="job-stages" role="list">
    ${JOB_STAGES.map((stage, k) => html`<li class="job-stage">
      <h3 class="job-stage-label"><span class="mono" aria-hidden="true">${pad(k + 1)}</span> ${stage.label}</h3>
      <ol class="job-steps" role="list">
        ${stage.steps.map(([title, text]) => { n += 1; return html`<li><span class="job-step-num" aria-hidden="true">${pad(n)}</span><div><h4>${title}</h4><p>${text}</p></div></li>`; })}
      </ol>
    </li>`)}
  </ol>
  <div class="job-own">
    ${icon.lock}
    <p><strong>Every account is in your name.</strong> Your domain, hosting and anything else the job needs are opened in your name, with your email address, and stay yours. Once it’s paid for, the bespoke work I built for you is yours too.</p>
  </div>
  <p class="fine-print">These are the standard terms. If your job needs something different, it’s written into your quote. None of this reduces your legal rights if you’re buying as an individual. Care plans and their prices are under <a href="#website-maintenance">website maintenance</a>.</p>
</section>`;
}

function sectionHead({ eyebrow, title, id, text }) {
  return html`<div class="section-head">
    <div>
      <p class="eyeline">${eyebrow}</p>
      <h2 id="${id}">${title}</h2>
    </div>
    ${text ? html`<p class="section-text">${text}</p>` : ''}
  </div>`;
}

// The second button never points at the page it sits on.
function ctaBand(site, second = { href: '/services/', label: 'See prices' }) {
  return html`<section class="shell cta-band" aria-labelledby="cta-title">
  <div class="cta-inner">
    <div>
      <p class="eyeline">Next step</p>
      <h2 id="cta-title">Got a job that <span class="accent">needs doing?</span></h2>
      <p>Tell me about it. It costs nothing to ask, it commits you to nothing, and you’ll get a straight answer.</p>
    </div>
    <div class="actions">
      <a class="btn btn-primary" href="/contact/">Start an enquiry ${icon.arrow}</a>
      <a class="btn btn-secondary" href="${second.href}">${second.label}</a>
    </div>
  </div>
</section>`;
}

function picture(project, { sizes, eager = false } = {}) {
  const base = `/assets/img/work/${project.image}`;
  return html`<img src="${base}-1280.webp" srcset="${base}-640.webp 640w, ${base}-1280.webp 1280w" sizes="${sizes}" width="1280" height="800" alt="${project.alt}"${eager ? '' : raw(' loading="lazy"')} decoding="async">`;
}

function externalLink(link) {
  return html`<a class="text-link" href="${link.href}">${link.label} ${icon.out}</a>`;
}

// ------------------------------------------------------------------ home

function home(site, services, work) {
  const oneOff = services.services.filter((s) => !s.unit);
  const monthly = services.services.filter((s) => s.unit);
  const cheapest = oneOff.reduce((a, b) => (b.price < a.price ? b : a));
  const fromParts = [formatPrice(cheapest, services.currency) + ' one-off' + (cheapest.introductory ? ' (introductory)' : ''), ...monthly.map((s) => formatPrice(s, services.currency))];
  const featured = work.projects.filter((p) => p.featured);

  const body = html`<section class="hero shell" aria-labelledby="hero-title">
  <div class="hero-copy">
    <p class="eyeline">Websites · Automation · Software</p>
    <h1 id="hero-title" class="display">Built properly.<br><span class="accent">Built for you.</span></h1>
    <p class="lead">Independent software development, websites and automation designed around your business, by one developer who builds it, tests it and answers your emails.</p>
    <div class="actions">
      <a class="btn btn-primary" href="/services/">Explore services ${icon.arrow}</a>
      <a class="btn btn-secondary" href="/contact/">Get in touch</a>
    </div>
    <p class="hero-note">${icon.lock}<span>Prices on the page. An enquiry commits you to nothing.</span></p>
  </div>
  <aside class="job-card" aria-labelledby="job-card-title">
    <div class="job-card-head"><h2 id="job-card-title">Job card</h2><span aria-hidden="true">No. 001</span></div>
    <dl class="job-card-rows">
      <div><dt>Customer</dt><dd>You</dd></div>
      <div><dt>Work</dt><dd>Websites, automation, bespoke software</dd></div>
      <div><dt>Built by</dt><dd>Jess, start to finish</dd></div>
      <div><dt>Where</dt><dd>Surrey, or remotely UK-wide</dd></div>
      <div><dt>Tracking</dt><dd>None. Not even on this site.</dd></div>
      <div><dt>Prices</dt><dd class="mono price-lines" data-price-line>${fromParts.map((part) => html`<span>From ${part}</span>`)}</dd></div>
    </dl>
    <div class="job-card-foot">
      <span class="status"><span class="status-dot" aria-hidden="true"></span>Taking on new work</span>
      <a class="text-link" href="/contact/">Book it in ${icon.arrow}</a>
    </div>
  </aside>
</section>
<div class="shell">
  <ul class="spec-strip" aria-label="What I do">
    <li>Websites</li><li>Repairs</li><li>Automation</li><li>Dashboards</li><li>Bespoke software</li><li>Maintenance</li>
  </ul>
</div>

<section class="section shell" aria-labelledby="services-title">
  ${sectionHead({ eyebrow: '01 / Services', id: 'services-title', title: raw('Six things, <br>done properly.'), text: 'From a quick fix to software shaped around your business. Every price is a starting point, and you’ll know the real one before any work starts.' })}
  <ul class="service-grid" role="list">
    ${services.services.map((s, i) => html`<li class="service-card">
      <span class="service-num" aria-hidden="true">${pad(i + 1)}</span>
      <h3><a class="stretched" href="/services/#${s.slug}">${s.name}</a></h3>
      <p>${s.short}</p>
      <p class="price" data-price="${s.slug}"><span class="price-from">from</span> <span class="price-amount">${formatPrice(s, services.currency)}</span>${offerTag(s, services)}</p>
      <span class="card-arrow" aria-hidden="true">${icon.arrow}</span>
    </li>`)}
  </ul>
  <p class="fine-print">${services.priceNote}</p>${services.offerActive ? html`
  <p class="fine-print offer-line">${offerLine(services)}</p>` : ''}
</section>

<section class="section shell" aria-labelledby="why-title">
  ${sectionHead({ eyebrow: '02 / Why JS SPEC', id: 'why-title', title: raw('Small on <br>purpose.'), text: 'No account managers, no sales team and no agency overheads. Just the work, done carefully.' })}
  <ol class="principles" role="list">
    <li><span class="principle-num" aria-hidden="true">01</span><h3>You deal with the person doing the work</h3><p>No hand-offs. The person who answers your email is the one who designs it, builds it and tests it.</p></li>
    <li><span class="principle-num" aria-hidden="true">02</span><h3>Built to last, not to impress a pitch</h3><p>Plain, fast code without frameworks that don’t earn their place. Cheaper to host, easier to change, and nothing to break when a trend moves on.</p></li>
    <li><span class="principle-num" aria-hidden="true">03</span><h3>Tested before it reaches you</h3><p>Features come with automated tests, and anything risky gets a separate review before it’s released.</p></li>
    <li><span class="principle-num" aria-hidden="true">04</span><h3>Private by default</h3><p>No trackers, no ad scripts and no data collected that you don’t need. This site doesn’t even set a cookie.</p></li>
  </ol>
</section>

<section class="section shell" aria-labelledby="work-title">
  ${sectionHead({ eyebrow: '03 / Selected work', id: 'work-title', title: raw('Things I’ve <br>actually built.'), text: 'Real projects, with the problem, the build and what it changed. No mock-ups, no made-up clients.' })}
  <ul class="work-grid" role="list">
    ${featured.map((p) => html`<li class="work-card">
      <div class="work-card-media">${picture(p, { sizes: '(min-width: 1100px) 380px, (min-width: 760px) 45vw, 100vw' })}</div>
      <div class="work-card-body">
        <p class="kicker">${p.kicker}</p>
        <h3><a class="stretched" href="/work/#${p.slug}">${p.name}</a></h3>
        <p>${p.forYou}</p>
        <span class="text-link" aria-hidden="true">Read the case study ${icon.arrow}</span>
      </div>
    </li>`)}
  </ul>
  <p class="section-more"><a class="text-link" href="/work/">See all ${work.projects.length} projects ${icon.arrow}</a></p>
</section>

<section class="section shell" aria-labelledby="who-title">
  ${sectionHead({ eyebrow: '04 / Who it’s for', id: 'who-title', title: raw('Software for businesses, <br>not agency budgets.'), text: `Working with businesses ${site.area}. If you’re not sure whether your job fits, ask.` })}
  <ul class="audience" role="list">
    <li><h3>Independent garages and automotive</h3><p>Websites that show the work you do, and tools for jobs, parts and vehicles. Most of my own projects are about cars, so you won’t be explaining the basics. <a href="/garages/">What I can do for garages</a>.</p></li>
    <li><h3>Engineering and machinery firms</h3><p>Clear websites for technical products, and tools to replace the spreadsheet on the workshop PC. I came to software from mechanical engineering.</p></li>
    <li><h3>Small and local businesses</h3><p>Around Surrey, or anywhere in the UK remotely. A proper website without an agency invoice.</p></li>
    <li><h3>Startups</h3><p>A credible site from day one, and a first version of your product built so it can grow.</p></li>
    <li><h3>Anyone buried in admin</h3><p>If someone does the same task by hand every week, it can probably be automated.</p></li>
    <li><h3>Businesses priced out of software</h3><p>Bespoke tools at small-business prices, without per-seat licences or a contract you can’t leave.</p></li>
  </ul>
</section>

<section class="section shell" aria-labelledby="how-title">
  ${sectionHead({ eyebrow: '05 / How it works', id: 'how-title', title: raw('No sales funnel. <br>Four steps.'), text: '' })}
  <ol class="steps" role="list">
    <li><span class="step-num" aria-hidden="true">1</span><h3>Tell me about the job</h3><p>Use the enquiry form or plain email. A rough idea is plenty.</p></li>
    <li><span class="step-num" aria-hidden="true">2</span><h3>I reply</h3><p>With questions, an honest view of what you actually need, and a clear price.</p></li>
    <li><span class="step-num" aria-hidden="true">3</span><h3>You decide</h3><p>No obligation. If it isn’t right for you, that’s the end of it.</p></li>
    <li><span class="step-num" aria-hidden="true">4</span><h3>I build, test and hand over</h3><p>You see progress along the way, and get something tested and explained.</p></li>
  </ol>
  <p class="section-more"><a class="text-link" href="/services/#how-a-job-works">How a job works, step by step ${icon.arrow}</a></p>
</section>

${ctaBand(site)}`;

  // Structured data for search engines, built from data/site.json and data/services.json.
  // On purpose there's no rating, review, street address or phone number.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: site.name,
    url: site.url + '/',
    email: site.email,
    description: site.description,
    image: site.url + '/assets/img/og.png',
    areaServed: [{ '@type': 'AdministrativeArea', name: 'Surrey' }, { '@type': 'Country', name: 'United Kingdom' }],
    founder: { '@type': 'Person', name: site.owner, url: site.portfolio },
    sameAs: [site.portfolio, site.github],
    makesOffer: services.services.map((s) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: s.name, description: s.summary, url: `${site.url}/services/#${s.slug}` },
      priceSpecification: { '@type': s.unit ? 'UnitPriceSpecification' : 'PriceSpecification', minPrice: s.price, priceCurrency: 'GBP', ...(s.unit ? { unitText: 'MONTH' } : {}) },
      ...(s.introductory ? { description: services.launchOffer.summary } : {}),
    })),
  };

  return { path: '/', current: '/', title: 'Websites, automation and bespoke software', ogTitle: `${site.name}: ${site.tagline}`, description: site.description, body, jsonLd, bodyClass: 'page-home' };
}

// ------------------------------------------------------------------ services

function servicesPage(site, services) {
  const body = html`<section class="page-hero page-hero-split shell" aria-labelledby="page-title">
  <p class="eyeline">Services and prices</p>
  <h1 id="page-title" class="display display-sub">Clear prices.<br><span class="accent">No surprises.</span></h1>
  <p class="lead">Six services, each with an honest starting price. Tell me what you need and you’ll get a clear price for your job before any work starts.</p>
</section>

<section class="shell price-board-wrap" aria-labelledby="price-board-title">
  <div class="price-board">
    <div class="price-board-intro">
      <h2 id="price-board-title" class="price-board-title">Starting prices</h2>
      <p class="price-note">${icon.lock}<span>${services.priceNote}</span></p>${services.offerActive ? html`
      <div class="offer-note" id="launch-offer">
        <h3>Introductory prices</h3>
        <p>${services.launchOffer.summary}</p>
        <ul class="ticks" role="list">${services.launchOffer.terms.map((x) => html`<li>${icon.check}<span>${x}</span></li>`)}</ul>
      </div>` : ''}
    </div>
    <div class="price-board-main">
      <table class="price-table">
        <caption class="sr-only">Starting price for each service</caption>
        <thead><tr><th scope="col">Service</th><th scope="col">From</th></tr></thead>
        <tbody>
          ${services.services.map((s) => html`<tr><th scope="row"><a href="#${s.slug}">${s.name}</a></th><td class="mono" data-price="${s.slug}">${formatPrice(s, services.currency)}${offerTag(s, services)}</td></tr>`)}
        </tbody>
      </table>
      <div class="price-board-cta">
        <p>Not sure which you need?</p>
        <a class="btn btn-primary btn-small" href="/contact/">Ask for a price ${icon.arrow}</a>
      </div>
    </div>
  </div>
</section>

<div class="shell service-list">
  ${services.services.map((s, i) => html`<section class="service" id="${s.slug}" aria-labelledby="${s.slug}-title">
    <div class="service-main">
      <p class="service-index" aria-hidden="true">${pad(i + 1)} / ${pad(services.services.length)}</p>
      <h2 id="${s.slug}-title">${s.name}</h2>
      <p class="service-price" data-price="${s.slug}"><span class="price-from">from</span> <span class="price-amount">${formatPrice(s, services.currency)}</span>${offerTag(s, services)}</p>
      <p class="service-summary">${s.summary}</p>
      <a class="btn btn-secondary" href="/contact/?service=${s.slug}">Enquire about this <span class="sr-only">(${s.name})</span>${icon.arrow}</a>
    </div>
    <div class="service-detail">
      <div class="detail-block">
        <h3>Good for</h3>
        <ul class="ticks" role="list">${s.whoFor.map((x) => html`<li>${icon.check}<span>${x}</span></li>`)}</ul>
      </div>
      <div class="detail-block">
        <h3>What’s included</h3>
        <ul class="ticks" role="list">${s.included.map((x) => html`<li>${icon.check}<span>${x}</span></li>`)}</ul>
      </div>
    </div>
  </section>`)}
</div>

${jobSteps()}

<section class="section shell faq" aria-labelledby="faq-title">
  ${sectionHead({ eyebrow: 'Before you ask', id: 'faq-title', title: 'Questions about prices', text: '' })}
  <div class="faq-list">
    <details><summary>Why “from”?</summary><p>Because a three-page site for a sole trader and a twelve-page site with a booking system aren’t the same job. The starting price is where each service begins; your price depends on what you actually need, and you’ll know it before anything starts.</p></details>${services.offerActive ? html`
    <details><summary>What happens when the introductory prices end?</summary><p>New quotes go back to the standard starting prices. A quote you’ve accepted and paid the deposit on keeps the price we agreed. If the places run out before your deposit is paid, your quote moves to the standard price, and I’ll tell you before any work starts.</p></details>` : ''}
    <details><summary>Does an enquiry cost anything?</summary><p>No. Asking is free and commits you to nothing. You’ll get a price for your job, and nothing happens unless you say yes.</p></details>
    <details><summary>How do I pay?</summary><p>For fixed-price projects, 50% is paid up front as a deposit and the other 50% on completion, unless we agree something different.</p></details>
    <details><summary>What if I change my mind?</summary><p>Before work starts, your deposit is refunded in full. After that, you pay for the work already done, never more than the quoted price. If you’re buying as an individual rather than a business, you keep your 14-day cancellation right.</p></details>
    <details><summary>What if the job changes?</summary><p>Your fixed quote covers the requirements we agree at the start. Anything outside that is quoted separately, and nothing extra goes ahead until you’ve agreed the price.</p></details>
    <details><summary>Do I have to pay monthly?</summary><p>Only if you want maintenance. Everything else is priced as a one-off job. Any recurring costs or third-party services, such as a domain name or hosting, are agreed with you before anything is set up.</p></details>
    <details><summary>Can you work with what I’ve already got?</summary><p>Usually, yes: that’s what repairs and improvements are for. If your current platform rules out a proper fix, I’ll tell you before you spend anything.</p></details>
    <details><summary>Do you only work around Surrey?</summary><p>No. Local is great, but most work can be done remotely, anywhere in the UK.</p></details>
  </div>
</section>

${ctaBand(site, { href: '/work/', label: 'See the work' })}`;
  const oneOff = services.services.filter((s) => !s.unit).sort((a, b) => a.price - b.price);
  const monthly = services.services.filter((s) => s.unit);
  const price = (s) => formatPrice(s, services.currency);
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  const count = words[services.services.length] || String(services.services.length);
  const maintenance = monthly.length ? `, and ${monthly[0].name.toLowerCase()} from ${price(monthly[0])}` : '';
  // While the offer is on, the description opens with the offer's own summary from the data, so
  // the wording lives in one place. The price range is kept short to fit the 200-character limit.
  const description = services.offerActive
    ? `${services.launchOffer.summary} One-off work from ${price(oneOff[0])} to ${price(oneOff[oneOff.length - 1])}${maintenance}.`
    : `${count} services with clear starting prices: from ${price(oneOff[0])} for ${oneOff[0].name.toLowerCase()} to ${price(oneOff[oneOff.length - 1])} for ${oneOff[oneOff.length - 1].name.toLowerCase()}${maintenance}.`;
  return { path: '/services/', current: '/services/', title: 'Services and prices', description, body };
}

// ------------------------------------------------------------------ work

function workPage(site, work) {
  const body = html`<section class="page-hero page-hero-split shell" aria-labelledby="page-title">
  <p class="eyeline">Work</p>
  <h1 id="page-title" class="display display-sub">Real projects.<br><span class="accent">Real code.</span></h1>
  <p class="lead">${work.intro}</p>
  <nav class="case-index" aria-label="Case studies">
    <ul role="list">${work.projects.map((p) => html`<li><a href="#${p.slug}">${p.name}</a></li>`)}</ul>
  </nav>
</section>

<div class="shell case-list">
  ${work.projects.map((p, i) => html`<article class="case${i % 2 ? ' case-flip' : ''}" id="${p.slug}" aria-labelledby="${p.slug}-title">
    <figure class="case-media">
      <div class="frame">${picture(p, { sizes: '(min-width: 1100px) 600px, (min-width: 900px) 50vw, 100vw' })}</div>
      ${p.imageNote ? html`<figcaption>${p.imageNote}</figcaption>` : ''}
    </figure>
    <div class="case-body">
      <p class="case-meta"><span class="kicker">${p.kicker}</span><span class="badge${p.visibility === 'private' ? ' badge-private' : ''}">${p.visibility === 'private' ? 'Private project' : 'Open source'}</span></p>
      <h2 id="${p.slug}-title">${p.name}</h2>
      <ul class="chips" role="list" aria-label="Built with">${p.tags.map((t) => html`<li>${t}</li>`)}</ul>
      <div class="case-story">
        <h3>The problem</h3><p>${p.problem}</p>
        <h3>What I built</h3><p>${p.built}</p>
        <h3>How it helps</h3><p>${p.helps}</p>
      </div>
      <p class="case-foryou"><strong>For your business:</strong> ${p.forYou}</p>
      ${p.links.length ? html`<p class="case-links">${p.links.map(externalLink)}</p>` : html`<p class="case-private-note">A private tool, so there’s no public link. Happy to talk it through.</p>`}
    </div>
  </article>`)}
</div>

${ctaBand(site)}`;
  return { path: '/work/', current: '/work/', title: 'Work and case studies', description: `Case studies of real projects by JS SPEC: ${work.projects.map((x) => x.name.replace('JS SPEC // ', '').replace(/\b([A-Z])([A-Z]+)\b/g, (m, a, b) => a + b.toLowerCase())).join(', ').replace(/, ([^,]+)$/, ' and $1')}. The problem, what was built and how it helps.`, body };
}

// ------------------------------------------------------------------ about

function aboutPage(site) {
  const body = html`<section class="page-hero page-hero-split shell" aria-labelledby="page-title">
  <p class="eyeline">About</p>
  <h1 id="page-title" class="display display-sub">One developer.<br><span class="accent">Start to finish.</span></h1>
  <p class="lead">I’m Jess, a self-taught developer in the UK. JS SPEC is the name I build under, and JS SPEC // SERVICES is where I build for other people.</p>
</section>

<section class="section section-tight shell about-story" aria-labelledby="story-title">
  <div class="about-aside">
    <p class="eyeline">The short version</p>
    <h2 id="story-title">How I work with you.</h2>
    <p class="callout">A clear price first. Plain English throughout. Tested work that’s yours once it’s paid for.</p>
  </div>
  <div class="prose">
    <p>Every job starts with a conversation and a fixed quote for the requirements we agree, before any work begins. Anything outside that is quoted separately, so there are no surprises on the bill. While I build, I explain what I’m doing in plain English rather than jargon. Everything is tested before you see it, and when it’s done you get the work and notes on how it works.</p>
    <p>Once it’s paid for, the bespoke work I built for you is yours, so you’re never tied to me. The only thing I keep is my own existing toolkit: the reusable tools and setup I bring to every job.</p>
    <p>I came to software from mechanical engineering, and I still work like an engineer: find out how the thing works, find what can be improved, and build something that makes the job easier. Engineering taught me to check the details, test properly and write down what I’ve done, and I’ve carried those habits into every piece of software I’ve built since.</p>
    <p>I build my own tools the same way: a lap-time board, a tuning calculator, dashboards, and the tooling that checks my code before it ships. Most of them are about cars. All of them are small, fast and built to be relied on.</p>
    <p>JS SPEC // SERVICES is the same approach, applied to websites, automation and software for businesses that need something built properly without paying agency prices.</p>
    <p class="signature">Built with curiosity. <span>JS SPEC</span></p>
  </div>
</section>

<section class="section shell" aria-labelledby="approach-title">
  ${sectionHead({ eyebrow: 'How I build', id: 'approach-title', title: raw('The same rules, <br>every job.'), text: 'These are the rules I build my own tools by. Your project gets the same.' })}
  <ol class="principles" role="list">
    <li><span class="principle-num" aria-hidden="true">01</span><h3>Small and dependency-free</h3><p>Mostly plain JavaScript, Node.js and Python, with no frameworks unless they earn their place. It starts fast and there’s very little to go wrong.</p></li>
    <li><span class="principle-num" aria-hidden="true">02</span><h3>Tested</h3><p>Features come with automated tests, and anything risky gets a separate review before it’s merged.</p></li>
    <li><span class="principle-num" aria-hidden="true">03</span><h3>Private by default</h3><p>Tools keep their data local and only talk to the outside world when they have to.</p></li>
    <li><span class="principle-num" aria-hidden="true">04</span><h3>Honest about status</h3><p>If something is still in development, it says so. No made-up numbers, no fake reviews.</p></li>
  </ol>
</section>

<section class="section shell" aria-labelledby="toolkit-title">
  ${sectionHead({ eyebrow: 'Toolkit', id: 'toolkit-title', title: 'What I build with', text: 'Picked because they’re reliable and cheap to run, not because they’re fashionable. With a growing interest in DevOps: how software gets tested, shipped and kept running.' })}
  <ul class="toolkit" role="list">
    <li>JavaScript</li><li>Node.js</li><li>HTML</li><li>CSS</li><li>Python</li><li>SQLite</li><li>Git</li><li>GitHub Pages</li><li>Automation</li><li>Networking</li>
  </ul>
  <p class="section-more about-links">
    <a class="text-link" href="${site.portfolio}">My portfolio at portfolio.jsspec.uk ${icon.out}</a>
    <a class="text-link" href="${site.github}">My GitHub ${icon.out}</a>
  </p>
</section>

${ctaBand(site)}`;
  return { path: '/about/', current: '/about/', title: 'About', description: 'JS SPEC is Jess Bradford, a self-taught developer who came to software from mechanical engineering. Small, tested, private-by-default software.', body };
}

// ------------------------------------------------------------------ garages

// What the garages page offers. Each card names the service in data/services.json that it is
// priced from, so the prices on this page always match the services page.
export const GARAGE_OFFERS = [
  {
    slug: 'single-page-websites',
    also: 'business-websites',
    title: 'A website that gets you found',
    text: 'What you fix, where you are, when you’re open and how to book in, on a fast site that works properly on the phone in your customer’s hand.',
    points: ['Your services, specialisms, opening hours and directions', 'Search basics: page titles, descriptions and sharing previews', 'On your own domain name, in your name'],
    note: 'One page to start.',
  },
  {
    slug: 'website-repairs',
    title: 'Booking and enquiry forms',
    text: 'A form that asks the right questions up front: the registration, what needs doing and a day that suits. It reaches you ready to reply to, with less back-and-forth.',
    points: ['Booking requests for services, MOTs and repairs', 'Added to the website you already have, or part of a new one', 'If you need a live online diary, I’ll tell you straight whether a ready-made booking service suits you better'],
    note: 'Added to the site you already have. On a new website, it’s part of the build.',
  },
  {
    slug: 'bespoke-software',
    title: 'Simple job and stock tools',
    text: 'A board showing which cars are in, what each one is waiting on and what’s ready to go. A parts list that isn’t a spreadsheet on the workshop PC.',
    points: ['Built around how your workshop already runs', 'Your data kept where you want it, including on your own machines', 'No per-seat licences or contract you can’t leave'],
    note: 'A first version focused on the job that matters most.',
  },
  {
    slug: 'business-automation',
    title: 'Less repetitive admin',
    text: 'If someone does the same office job by hand every week, it can usually be automated, leaving the decisions to you.',
    points: ['Service and MOT reminders, prepared for you to check and send', 'Follow-up emails and the weekly report', 'Copying details from one system into another'],
    note: 'One small, tested tool for one dull job.',
  },
];

function garagesPage(site, services, work) {
  const bySlug = (slug) => services.services.find((s) => s.slug === slug);
  const price = (s) => formatPrice(s, services.currency);
  // A price inside a sentence says so when it's the introductory one, as the home page job card does.
  const inline = (s) => price(s) + (s.introductory ? ' (introductory price)' : '');
  const care = services.services.find((s) => s.unit);
  const repairs = bySlug('website-repairs');
  const projects = ['garage', 'tune'].map((slug) => work.projects.find((p) => p.slug === slug));

  const body = html`<section class="page-hero page-hero-split shell" aria-labelledby="page-title">
  <p class="eyeline">Garages and automotive</p>
  <h1 id="page-title" class="display display-sub">Built for<br><span class="accent">the workshop.</span></h1>
  <p class="lead">Websites, booking and enquiry forms, and simple tools for jobs and stock, for independent garages, workshops and automotive businesses. Most of my own projects are about cars, so you won’t be explaining the basics.</p>
</section>

<section class="section section-tight shell" aria-labelledby="offers-title">
  ${sectionHead({ eyebrow: '01 / What I can do', id: 'offers-title', title: raw('The jobs around <br>the actual job.'), text: 'Pick one, or start small and add to it later. Every price is a starting point, and you’ll know the real one before any work starts.' })}
  <ul class="garage-offers" role="list">
    ${GARAGE_OFFERS.map((o, i) => {
      const s = bySlug(o.slug);
      const also = o.also ? bySlug(o.also) : null;
      return html`<li class="garage-offer">
      <span class="service-num" aria-hidden="true">${pad(i + 1)}</span>
      <h3>${o.title}</h3>
      <p>${o.text}</p>
      <ul class="ticks" role="list">${o.points.map((x) => html`<li>${icon.check}<span>${x}</span></li>`)}</ul>
      <div class="garage-offer-foot">
        <p class="price" data-price="${s.slug}"><span class="price-from">from</span> <span class="price-amount">${price(s)}</span>${offerTag(s, services)}</p>
        <p class="garage-offer-note">${o.note}${also ? html` More pages: <a href="/services/#${also.slug}">${also.name.toLowerCase()}</a> from ${inline(also)}.` : ''}</p>
        <a class="text-link" href="/services/#${s.slug}">What’s included<span class="sr-only"> in ${s.name.toLowerCase()}</span> ${icon.arrow}</a>
      </div>
    </li>`;
    })}
  </ul>
  <div class="garage-care">
    ${icon.dot}
    <p>Already have a site that needs work? <a href="/services/#${repairs.slug}">Repairs and improvements</a> start from ${inline(repairs)}. Want someone to keep it up to date? <a href="/services/#${care.slug}">Care</a> is from ${price(care)}.</p>
  </div>
  <p class="fine-print">${services.priceNote}</p>${services.offerActive ? html`
  <p class="fine-print offer-line">${offerLine(services)}</p>` : ''}
</section>

<section class="section section-tight shell" id="job-board" aria-labelledby="board-title">
  <p class="eyeline">Interactive demo · Fictional jobs</p>
  <h2 id="board-title">A morning in the workshop</h2>
  <p>Pick a car, fit a part and adjust the labour. See the stock count and estimate change together. These are example costs. Nothing is saved or sent.</p>
  <noscript><p>For example, fitting a set of brake pads takes one set out of stock and adds its cost to the job. Turn on JavaScript to try the board.</p></noscript>
  <div class="bay-board" data-demo-board hidden>
    <div class="bay-list">
      <p class="kicker" data-garage="summary"></p>
      ${bays.map((job, i) => html`<button type="button" data-bay="${i}"><strong>${job.car}</strong> · ${job.work}<small>${stages[job.step]}</small></button>`)}
    </div>
    <div class="bay-card">
      <h3 data-garage="title"></h3>
      <div class="bay-line"><div>Labour <strong data-garage="labour"></strong></div>
        <div><button type="button" data-garage="minus" aria-label="Remove half an hour">−</button>
        <button type="button" data-garage="plus" aria-label="Add half an hour">+</button></div>
      </div>
      <div class="bay-line"><span data-garage="part"></span><button type="button" data-garage="fit"></button></div>
      <div class="bay-line"><p aria-live="polite">Estimate <strong data-garage="total"></strong></p><button class="btn btn-primary" type="button" data-garage="advance"></button></div>
      <button type="button" class="bay-reset" data-garage="reset">Reset demo</button>
    </div>
  </div>
  <a class="text-link" href="/contact/">Talk about your own workshop ${icon.arrow}</a>
</section>

<section class="section shell" aria-labelledby="garage-work-title">
  ${sectionHead({ eyebrow: '02 / Built with car data', id: 'garage-work-title', title: raw('Real projects, <br>about cars.'), text: 'These are my own projects, not customer jobs. They show how I work with real car data: clear numbers, a margin of error you can see, and working you can check.' })}
  <ul class="work-grid work-grid-2" role="list">
    ${projects.map((p) => html`<li class="work-card">
      <div class="work-card-media">${picture(p, { sizes: '(min-width: 1100px) 600px, (min-width: 900px) 45vw, 100vw' })}</div>
      <div class="work-card-body">
        <p class="kicker">${p.kicker}</p>
        <h3><a class="stretched" href="/work/#${p.slug}">${p.name}</a></h3>
        <p>${p.forYou}</p>
        <span class="text-link" aria-hidden="true">Read the case study ${icon.arrow}</span>
      </div>
    </li>`)}
  </ul>
  <p class="section-more"><a class="text-link" href="/work/">See all ${work.projects.length} projects ${icon.arrow}</a></p>
</section>

<section class="section shell" aria-labelledby="garage-know-title">
  ${sectionHead({ eyebrow: '03 / Good to know', id: 'garage-know-title', title: raw('No jargon. <br>No lock-in.'), text: '' })}
  <ol class="principles" role="list">
    <li><span class="principle-num" aria-hidden="true">01</span><h3>A written quote first</h3><p>You know the price and what’s included before any work starts. An enquiry commits you to nothing.</p></li>
    <li><span class="principle-num" aria-hidden="true">02</span><h3>Everything in your name</h3><p>Your domain, hosting and accounts are yours. Once it’s paid for, the work is yours too, so you’re never tied to me.</p></li>
    <li><span class="principle-num" aria-hidden="true">03</span><h3>Checked on every screen</h3><p>Every page and form is checked on phones, tablets and desktops before you see it.</p></li>
    <li><span class="principle-num" aria-hidden="true">04</span><h3>Local or remote</h3><p>Working ${site.area}. Most of the work can be done without anyone leaving the workshop.</p></li>
  </ol>
</section>

${ctaBand(site)}`;
  return {
    path: '/garages/',
    current: '/garages/',
    title: 'For garages and automotive businesses',
    description: 'Websites, booking forms, job and stock tools and admin automation for independent garages and automotive businesses, with clear starting prices.',
    body,
  };
}

// ------------------------------------------------------------------ contact

function contactPage(site, services) {
  const body = html`<section class="page-hero page-hero-aside shell" aria-labelledby="page-title">
  <div class="page-hero-copy">
    <p class="eyeline">Contact</p>
    <h1 id="page-title" class="display display-sub">Tell me about<br><span class="accent">the job.</span></h1>
    <p class="lead">A rough idea is plenty. The form turns your answers into an email that you send from your own email app. Nothing is stored, and an enquiry commits you to nothing.</p>
  </div>
  <section class="aside-card next-card" aria-labelledby="next-title">
    <h2 id="next-title">What happens next</h2>
    <ol class="mini-steps" role="list">
      <li><span aria-hidden="true">1</span><p><strong>You send the email</strong> from your own email app, so you keep a copy.</p></li>
      <li><span aria-hidden="true">2</span><p><strong>I reply</strong> with questions, ideas and a clear price. I aim to reply within two working days.</p></li>
      <li><span aria-hidden="true">3</span><p><strong>You decide.</strong> No obligation and no follow-up sales emails.</p></li>
    </ol>
    <p class="next-more"><a href="/services/#how-a-job-works">How a job works, from quote to hand-over</a></p>
  </section>
</section>

<div class="shell contact-grid">
  <section class="form-card" aria-labelledby="form-title">
    <h2 id="form-title">Project enquiry</h2>
    <p class="form-intro">Everything is required unless it says optional. Pressing <strong>Open email draft</strong> opens your email app with all of this filled in; you check it and press send.</p>
    <noscript><p class="notice">JavaScript is off, so this form can’t check your answers or write the email for you. The button may still open your email app. If it doesn’t, email the same details to <a href="mailto:${site.email}">${site.email}</a>.</p></noscript>

    <div class="error-summary" id="error-summary" tabindex="-1" hidden aria-labelledby="error-summary-title">
      <h3 id="error-summary-title">Please check your enquiry</h3>
      <ul id="error-list"></ul>
    </div>

    <form id="enquiry-form" class="enquiry-form" action="mailto:${site.email}" method="post" enctype="text/plain" data-email="${site.email}">
      <div class="field-row">
        <div class="field">
          <label for="f-name">Your name</label>
          <input id="f-name" name="name" type="text" autocomplete="name" required maxlength="100">
          <p class="field-error" id="f-name-error" hidden></p>
        </div>
        <div class="field">
          <label for="f-business">Business name <span class="optional">(optional)</span></label>
          <input id="f-business" name="business" type="text" autocomplete="organization" maxlength="120">
          <p class="field-error" id="f-business-error" hidden></p>
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="f-email">Email address</label>
          <input id="f-email" name="email" type="email" autocomplete="email" inputmode="email" spellcheck="false" required maxlength="254">
          <p class="field-error" id="f-email-error" hidden></p>
        </div>
        <div class="field">
          <label for="f-service">Type of service</label>
          <div class="select-wrap">
            <select id="f-service" name="service" required>
              <option value="">Choose a service</option>
              ${services.services.map((s) => {
                const shown = `from ${formatPrice(s, services.currency)}${s.introductory ? `, ${services.launchOffer.label.toLowerCase()}` : ''}`;
                return html`<option value="${s.slug}" data-name="${s.name}" data-price="${shown}">${s.name} (${shown})</option>`;
              })}
              <option value="not-sure" data-name="Not sure yet">Not sure yet</option>
            </select>
          </div>
          <p class="field-error" id="f-service-error" hidden></p>
        </div>
      </div>
      <div class="field">
        <label for="f-description">About the project</label>
        <p class="field-hint" id="f-description-hint">What it is, what you have now and what you’d like to change. Links to sites you like are useful too.</p>
        <textarea id="f-description" name="description" rows="7" required minlength="20" maxlength="2000" aria-describedby="f-description-hint"></textarea>
        <p class="field-error" id="f-description-error" hidden></p>
      </div>
      <div class="field-row">
        <div class="field">
          <label for="f-budget">Estimated budget <span class="optional">(optional)</span></label>
          <div class="select-wrap">
            <select id="f-budget" name="budget">
              <option value="">Prefer not to say</option>
              ${BUDGETS.map((b) => html`<option value="${b}">${b}</option>`)}
            </select>
          </div>
          <p class="field-error" id="f-budget-error" hidden></p>
        </div>
        <div class="field">
          <label for="f-date">Ideal completion date <span class="optional">(optional)</span></label>
          <input id="f-date" name="date" type="date">
          <p class="field-error" id="f-date-error" hidden></p>
        </div>
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" type="submit">Open email draft ${icon.arrow}</button>
        <button class="btn btn-secondary js-only" type="button" id="copy-enquiry">Copy enquiry</button>
      </div>
      <p class="form-small js-only">No email app on this device? Use <strong>Copy enquiry</strong> and paste it into an email to <a href="mailto:${site.email}">${site.email}</a>.</p>
      <p class="form-small no-js-only">No email app on this device? Send the same details from any email account to <a href="mailto:${site.email}">${site.email}</a>.</p>
    </form>

    <div class="result" id="enquiry-result" tabindex="-1" hidden aria-labelledby="result-title">
      <h3 id="result-title">Your enquiry is ready</h3>
      <p id="result-message">Your email app should have opened with everything filled in. Check it and press send.</p>
      <p>Nothing opened? Copy the enquiry below and send it to <a href="mailto:${site.email}">${site.email}</a> from whatever email you use.</p>
      <label class="result-label" for="enquiry-text">Your enquiry</label>
      <textarea id="enquiry-text" class="enquiry-text" readonly rows="12"></textarea>
      <div class="form-actions">
        <button class="btn btn-secondary" type="button" id="copy-result">Copy enquiry</button>
        <a class="btn btn-ghost" id="reopen-mail" href="mailto:${site.email}">Open email app again</a>
      </div>
    </div>
    <p class="sr-only" id="form-status" role="status" aria-live="polite"></p>
  </section>

  <aside class="contact-aside" aria-label="About enquiries">
    <section class="aside-card" aria-labelledby="email-title">
      <h2 id="email-title">Prefer plain email?</h2>
      <p>Write to me directly at</p>
      <p class="email-big"><a href="mailto:${site.email}">${site.email}</a></p>
      <button class="btn btn-secondary btn-small js-only" type="button" data-copy="${site.email}">Copy address</button>
      <p class="sr-only" id="copy-address-status" role="status" aria-live="polite"></p>
    </section>
    <section class="aside-card aside-quiet" aria-labelledby="know-title">
      <h2 id="know-title">Good to know</h2>
      <ul class="ticks" role="list">
        <li>${icon.check}<span>An enquiry commits you to nothing.</span></li>${services.offerActive ? html`
        <li>${icon.check}<span>${offerLine(services)}</span></li>` : ''}
        <li>${icon.check}<span>This form doesn’t send or store anything itself. It only prepares an email.</span></li>
        <li>${icon.check}<span>Working ${site.area}.</span></li>
        <li>${icon.check}<span>How your details are handled: <a href="/privacy/">privacy</a>.</span></li>
      </ul>
    </section>
  </aside>
</div>`;
  return { path: '/contact/', current: '/contact/', title: 'Contact and enquiries', description: 'Enquire about a website, automation or bespoke software. The form prepares an email in your own email app; nothing is stored and an enquiry commits you to nothing.', body };
}

// ------------------------------------------------------------------ privacy

function privacyPage(site) {
  const body = html`<section class="page-hero page-hero-split shell" aria-labelledby="page-title">
  <p class="eyeline">Privacy</p>
  <h1 id="page-title" class="display display-sub">Your details,<br><span class="accent">in plain English.</span></h1>
  <p class="lead">The short version: this website collects nothing. If you email me, your email is used to reply to you and for nothing else.</p>
</section>

<div class="shell privacy-layout">
  <aside class="privacy-summary" aria-labelledby="summary-title">
    <h2 id="summary-title">In short</h2>
    <ul class="ticks" role="list">
      <li>${icon.check}<span>No cookies, analytics or trackers.</span></li>
      <li>${icon.check}<span>The form only prepares an email in your own email app.</span></li>
      <li>${icon.check}<span>Your email is used to reply to you, and nothing else.</span></li>
      <li>${icon.check}<span>Ask, and I’ll delete it.</span></li>
    </ul>
  </aside>
  <article class="prose prose-page">
    <p class="updated">Last updated ${longDate(site.updated)}.</p>

    <h2>Who I am</h2>
    <p>JS SPEC // SERVICES is run by ${site.owner}. If you have a question about your data, email <a href="mailto:${site.email}">${site.email}</a>.</p>

    <h2>What this website collects</h2>
    <p>Nothing. There are no cookies, no analytics, no tracking pixels, no advertising scripts, no embedded videos and no fonts or scripts loaded from anyone else. Every file comes from this website.</p>
    <p>The site is hosted on GitHub Pages. Like any web host, GitHub receives your IP address when your browser asks for a page, and may keep it in its logs for security. That’s covered by <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>; I don’t get those logs.</p>

    <h2>The enquiry form</h2>
    <p>The form runs entirely in your browser. When you press <strong>Open email draft</strong>, it checks your answers and opens your own email app with a message already written. Nothing is sent anywhere until you press send in your email app, and the form itself doesn’t store anything.</p>
    <p><strong>Copy enquiry</strong> puts the same text on your device’s clipboard so you can paste it into an email. It doesn’t go anywhere else.</p>

    <h2>When you email me</h2>
    <p>Enquiries go to <a href="mailto:${site.email}">${site.email}</a>, a Gmail inbox I run. That means Google hosts the mailbox and processes your email under its own terms, as it does for any Gmail address you write to.</p>
    <p>I use your name, email address and the details you send only to reply to your enquiry and, if we go ahead, to do the work. I won’t sell your details, share them for marketing or add you to a mailing list.</p>

    <h2>How long I keep it</h2>
    <p>Only as long as it’s useful for your enquiry. If you’d like your emails deleted, ask and I’ll delete them. If we work together, I’ll keep what the law requires for business records, such as invoices.</p>

    <h2>Your rights</h2>
    <p>Under UK data protection law you can ask what I hold about you, ask me to correct it, or ask me to delete it. Email <a href="mailto:${site.email}">${site.email}</a>. If you’re unhappy with how I’ve handled your data, you can complain to the <a href="https://ico.org.uk/make-a-complaint/">Information Commissioner’s Office</a>.</p>

    <h2>Changes</h2>
    <p>If anything here changes, this page will say so and the date at the top will change. The page’s full history is public in <a href="${site.source}">this site’s source code</a>.</p>
  </article>
</div>`;
  return { path: '/privacy/', current: '/privacy/', title: 'Privacy', description: 'How JS SPEC // SERVICES handles your data: the website collects nothing, and enquiry emails are used only to reply to you.', body };
}

// ------------------------------------------------------------------ 404

function notFound() {
  const body = html`<section class="page-hero shell not-found" aria-labelledby="page-title">
  <p class="eyeline">404 / Not found</p>
  <h1 id="page-title" class="display display-sub">Wrong turn.</h1>
  <p class="lead">That page doesn’t exist, or it’s moved. Here’s the way back.</p>
  <div class="actions">
    <a class="btn btn-primary" href="/">Back to the home page ${icon.arrow}</a>
    <a class="btn btn-secondary" href="/services/">Services and prices</a>
    <a class="btn btn-ghost" href="/contact/">Contact</a>
  </div>
</section>`;
  return { path: '/404.html', current: '', title: 'Page not found', description: 'This page doesn’t exist or has moved. Head back to JS SPEC // SERVICES for websites, automation and bespoke software.', body, noindex: true, file: '404.html' };
}

export function pages({ site, services: data, work }) {
  const services = withActivePrices(data);
  return [
    { file: 'index.html', ...home(site, services, work) },
    { file: 'services/index.html', ...servicesPage(site, services) },
    { file: 'work/index.html', ...workPage(site, work) },
    { file: 'garages/index.html', ...garagesPage(site, services, work) },
    { file: 'about/index.html', ...aboutPage(site) },
    { file: 'contact/index.html', ...contactPage(site, services) },
    { file: 'privacy/index.html', ...privacyPage(site) },
    notFound(),
  ];
}
