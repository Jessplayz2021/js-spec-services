# Launch offer: introductory starting prices

For Jess. How the introductory prices for the first five customers who book at these prices
work, how to keep track of them and how to end the offer.

| Service | Standard starting price | Introductory starting price |
| --- | --- | --- |
| Website repairs and improvements | £50 | £35 |
| Single-page websites | £249 | £149 |
| Business websites | £499 | £349 |
| Business automation | £149 | £99 |
| Bespoke software and dashboards | £399 | £299 |
| Website maintenance: Care | £29/month | unchanged |
| Website maintenance: Care Pro | £59/month | unchanged |

Review by: ____ (month). If the five places aren't filled by then, decide whether to end the
offer or keep it going. An introductory price shouldn't quietly become the usual price.

## The switch

Everything lives in `data/services.json`:

- `startingPrice` is each service's standard starting price. It never changes for the offer.
- `introductoryPrice` is the launch price, on the five one-off services only. The build refuses
  one on a monthly plan, or one that isn't below the standard price. While the offer is on, it
  also refuses a one-off service that has no `introductoryPrice`. With the offer off, none is
  needed.
- `launchOffer.active` is the switch. `launchOffer.label`, `summary` and `terms` are the words
  shown beside the prices, on the services page and on the contact page. The services page
  description and link previews start with `summary` too, so the wording lives in one place.

While `active` is `true`, every page shows the introductory price with a small "Introductory
price" label: the home page cards and job card, the services page table and sections, the
services page description and link previews, the structured data, the contact form's service
list and the "Starting price shown" line in the enquiry email. Set it to `false` and all of
them go back to the standard prices, with no mention of the offer anywhere.

The site never shows how many places are left. There's no counter, no countdown and no
crossed-out price, on purpose.

## Keeping count of the five places

Keep the count yourself, somewhere private. **Not in this repository**: it's public, so no
customer names or details go here.

A place counts when both of these have happened:

1. you and the customer have agreed a written quote, and
2. you've received their 50% deposit.

Enquiries, unanswered quotes and quotes without a deposit don't take a place. Work at custom
pricing, agreed as a separate deal, never takes one of the five places, even if that customer
pays first.

The offer covers each customer's first project only. A second project from the same customer
is quoted at the standard prices.

If a booking is cancelled or refunded, its place goes back for the next customer.

A simple private list is enough, one row per place:

| Place | Customer (private) | Service | Quote agreed | Deposit received | Quoted price |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |

## Track the real time and cost of each job

The point of the offer is to learn what jobs really take. For each introductory project, note
in the same private place:

- the hours you actually spent (build, revisions, emails and calls);
- direct costs you paid (domain, hosting, paid tools or services), and which of them the customer
  paid for separately;
- what you quoted and what you were paid.

Review the numbers after the fifth place, before deciding the standard prices.

## Ending the offer

Switch the offer off as soon as the fifth deposit is paid, or earlier if you decide to.

1. In `data/services.json`, set `"active": false` inside `launchOffer`. Leave the
   `introductoryPrice` values where they are (they're ignored while the switch is off), or remove
   them.
2. Run `npm run build`, then `npm test`. The tests check that the standard prices are back
   everywhere and that nothing mentions the offer.
3. Commit the changed data and pages and open a pull request as usual. It goes live when it's
   merged.
4. Optionally, ask search engines to recrawl the home and services pages (for example through
   Google Search Console). Search results can show the old prices in their snippets for a
   while after the change.

There may be a short gap between the fifth deposit and the switch-off going live. Enquiries
that arrive in that gap are told that the introductory places have gone and are quoted the
standard price.

A quote that has been accepted and has had its deposit paid keeps the price you agreed, even
after the offer ends; the services page says so while the offer is on. A quote that has been
accepted but not paid for doesn't hold a place: if the places run out before its deposit is
paid, it moves to the standard price, and you tell the customer before any work starts. Only
new quotes use the standard prices.

To start it again later, set `"active": true` and rebuild.
