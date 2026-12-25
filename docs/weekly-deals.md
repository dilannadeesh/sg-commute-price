# Weekly deals and Hot Deals

Two jobs run once a week, one after the other. They add to the nightly Telegram refresh (`vercel.json` crons), which is unchanged.

| Job | What it does | Command | Data |
|---|---|---|---|
| 1. Weekly deal hunt | Research Singapore sources, post each deal to its section | `node scripts/weekly-deals.mjs post candidates.json` | `data/weekly-deals.json` |
| 2. Hot Deals | Pick the 5 strongest for the top of the home page | `node scripts/hot-deals.mjs shortlist`, then `set picks.json` | `data/hot-deals.json` |

Job 2 refuses to run unless job 1 finished in the last 2 days. Never edit the data files by hand: the scripts hold the rules.

## Where each deal goes

| `group` | Page |
|---|---|
| `food`, `restaurant` | `/food-deals` |
| `supermarket` | `/supermarket-deals` |
| `electronics` | `/electronics-deals` |
| `ride-hailing`, `car-sharing` | `/ride-deals` |
| `event` | `/weekend` |

## Candidate format

```json
{
  "group": "electronics",
  "merchant": "Gain City",
  "title": "Dyson PencilVac SV50 at $599 (usual $899)",
  "summary": "Save $300 on Dyson's slim cordless vacuum, online, with a two-year warranty.",
  "url": "https://… the merchant's page if you have it, otherwise the source page",
  "sourceName": "Little Big Red Dot",
  "sourceUrl": "https://… the page you read",
  "checkedOn": "2026-12-25",
  "validFrom": "2026-12-14",
  "validUntil": "2027-01-03",
  "price": 599,
  "usualPrice": 899,
  "badge": "Save $300",
  "code": null,
  "requires": null,
  "tags": ["#dyson", "#vacuum"]
}
```

- `title` up to 90 characters without the merchant name, `summary` up to 260. Write both in your own words.
- Every deal needs a measurable saving: `price` + `usualPrice`, `discountPct`, `saveAmount` (dollars), or `free: true` for events.
- Fill in `usualPrice` only if the source states it. For a 1-for-1, use `discountPct: 50`.
- Set `upTo: true` for "up to X% off" headlines; they score half.
- `requires` names the card, membership or new-user rule, e.g. `"DBS/POSB card"`. Leave it `null` if anyone can use the deal.
- If the source gives no end date, use `ongoing: true` with no `validUntil`. The deal leaves the site after 21 days.
- Tags are lowercase. Rides need `#ridehailing` or `#carsharing`; events need `#events`; restaurants need `#restaurant`.

## Duplicates

`lib/dealRules.mjs` holds the rules, and the site and the scripts share them:

- A new weekly deal is refused if the same merchant already has the same promo code, the same link with similar wording, or near-identical wording. Ended deals are remembered for 90 days.
- An offer may return only when its new period starts after the old one ended.
- A nightly Telegram post is hidden when a weekly deal already covers it, and reposts inside a channel collapse to one.
- Hot Deals are left out of the category previews further down the home page.

Run `npm run check:deals` before every push.
