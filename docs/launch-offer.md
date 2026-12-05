# Launch offer: introductory starting prices

For Jess. How the introductory prices for the first five paying customers work, how to keep
track of them and how to end the offer. Proposed in IDM #128.

| Service | Standard starting price | Introductory starting price |
| --- | --- | --- |
| Website repairs and improvements | £50 | £35 |
| Single-page websites | £249 | £149 |
| Business websites | £499 | £349 |
| Business automation | £149 | £99 |
| Bespoke software and dashboards | £399 | £299 |
| Website maintenance: Care | £29/month | unchanged |
| Website maintenance: Care Pro | £59/month | unchanged |

## The switch

Everything lives in `data/services.json`:

- `startingPrice` is each service's standard starting price. It never changes for the offer.
- `introductoryPrice` is the launch price, on the five one-off services only. The build refuses
  one on a monthly plan, or one that isn't below the standard price.
- `launchOffer.active` is the switch. `launchOffer.label`, `summary` and `terms` are the words
  shown beside the prices, on the services page and on the contact page.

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

Enquiries, unanswered quotes and quotes without a deposit don't take a place. The offer covers
each customer's first agreed project.

A simple private list is enough, one row per place:

| Place | Customer (private) | Service | Quote agreed | Deposit received | Quoted price |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |
| 4 | | | | | |
| 5 | | | | | |

Still to decide (they're not on the site yet): what happens to a place if a customer cancels or
asks for a refund, and whether a second project from the same customer gets the introductory
price. Until then the site says "first project", so repeat work is quoted at the standard
prices.

## Track the real time and cost of each job

The point of the offer is to learn what jobs really take. For each introductory project, note
in the same private place:

- the hours you actually spent (build, revisions, emails and calls);
- direct costs you paid (domain, hosting, paid tools or services), and which of them the customer
  paid for separately;
- what you quoted and what you were paid.

Review the numbers after the fifth place, before deciding the standard prices.

## Ending the offer

End it after the fifth place, or earlier if you decide to.

1. In `data/services.json`, set `"active": false` inside `launchOffer`. Leave the
   `introductoryPrice` values where they are (they're ignored while the switch is off), or remove
   them.
2. Run `npm run build`, then `npm test`. The tests check that the standard prices are back
   everywhere and that nothing mentions the offer.
3. Commit the changed data and pages and open a pull request as usual. It goes live when it's
   merged.

Quotes a customer has already accepted keep the price you agreed with them, even after the
offer ends; the services page says so while the offer is on. Only new quotes use the standard
prices.

To start it again later, set `"active": true` and rebuild.
