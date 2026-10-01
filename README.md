# Secret Mouse Tickets

Full-stack prototype for checking Walt Disney World group/convention ticket access windows, routing eligible visitors to checkout, and sending a confirmation email after payment.

## Local development

```bash
npm install
npm run dev
```

Open the local URL printed by the dev server. Exact-price searches require a real ingested event with a Disney booking URL and a configured `BROWSERLESS_API_TOKEN`. Demo events cannot supply verified ticket prices.

## Environment

Copy `.env.example` to `.env.local` for local work. In production, configure these as hosted runtime secrets:

- `ADMIN_INGEST_TOKEN`
- `DAILY_PURCHASE_LIMIT`
- `SQUARE_ENVIRONMENT`
- `SQUARE_APPLICATION_ID`
- `SQUARE_ACCESS_TOKEN`
- `SQUARE_LOCATION_ID`
- `SQUARE_WEBHOOK_SIGNATURE_KEY`
- `SQUARE_WEBHOOK_NOTIFICATION_URL` (optional, use only if Square's configured URL differs from the request URL seen by the app)
- `PAYPAL_CLIENT_ID`
- `PAYPAL_CLIENT_SECRET`
- `PAYPAL_ENVIRONMENT` (`sandbox` or `production`)
- `RESEND_API_KEY`
- `FROM_EMAIL`
- `GOOGLE_SEARCH_CONSOLE_CLIENT_EMAIL`
- `GOOGLE_SEARCH_CONSOLE_PRIVATE_KEY`
- `GOOGLE_SEARCH_CONSOLE_SITE_URL`
- `GOOGLE_ADS_TAG_ID`
- `GOOGLE_ADS_BEGIN_CHECKOUT_LABEL` (optional)
- `GOOGLE_ADS_PURCHASE_LABEL`
- `META_PIXEL_ID`
- `META_TEST_EVENT_CODE` (optional, for Meta Events Manager Test Events verification)
- `SERPER_API_KEY`
- `GOOGLE_SEARCH_URL`
- `SEARCH_NORMALIZER_PROVIDER`
- `TICKET_PRICE_COLLECTOR_ENDPOINT` (optional browser-capable ticket-price collector)
- `TICKET_PRICE_COLLECTOR_TOKEN` (optional bearer token for the collector)
- `BROWSERLESS_API_TOKEN` (preferred Browserless token for referral-session price collection)
- `TRUSTPILOT_REVIEW_URL` (optional, defaults to `https://www.trustpilot.com/evaluate/secretmousetickets.com`)

Checkout supports Square card and wallet payments plus PayPal. PayPal uses server-side Orders API calls to create and capture each payment before the existing confirmation and fulfillment flow runs.

Square production webhooks should point to:

```text
https://secret-mouse-savers.grant-raderm-6472.chatgpt-team.site/api/square/webhook
```

Subscribe to Square payment events that include completed payment updates, such as `payment.updated`. The webhook verifies Square's HMAC signature, matches the payment to the local order, marks completed payments as paid, logs Square payment details, and sends the confirmation email.

## Exact ticket comparisons

The search collects fresh, tax-inclusive whole-party prices from Disney's standard ticket store and the matched event's convention store. It supports 2–10 days, one park per day, and up to nine guests in each age band. Arrival and first park day are separate because Disney prices tickets by their start date.

`lib/ticket-quote-service.ts` uses `scripts/disney-regular-quote.mjs` with separate Browserless sessions and a 30-minute D1 cache keyed by the exact date, party, ticket days, and event referral plus booking URL. Catalog “from” prices are never used for this comparison. The collector verifies the final selection, ticket validity, unit prices, tax, and party totals before the app shows savings.

Search returns the date match immediately. Fresh cached comparisons return with it; otherwise the `TICKET_QUOTES` Cloudflare Workflow collects both quotes in parallel and saves the comparison to the lead. The result card polls `/api/ticket-quote` every 2.5 seconds, stops on completion/failure or after five minutes, and cancels polling when dates change. Checkout still requires a fresh, verified positive comparison. Workflow configuration lives in `vite.config.ts`, and its entrypoint is exported by `worker/index.ts`.

The price bar reports collection milestones stored in `ticket_quote_progress`, with animated stripes while a stage is running and reduced-motion support. Each price source gets one automatic retry. Scheduled pre-caching is disabled: quotes are collected only when a search needs them, and successful quotes are reused for up to 30 minutes. The explicit empty cron list in `vite.config.ts` removes the previous production schedule.

Search is free and does not require email. A fresh, positive comparison is required before new searches can create a $29 service-fee checkout. The result shows both ticket savings and savings after the fee; email is collected when continuing. Failed collections show a retry state without a payment button. Disney prices and availability may change before the customer purchases tickets.

Run the focused checks with:

```bash
node --test tests/ticket-quotes.test.mjs tests/ticket-checkout.test.mjs tests/pricing.test.mjs
```

## Event ingestion

The ingestion script expects either explicit event URLs or a search normalizer endpoint. The default normalizer URL is the Google results URL with omitted results included via `filter=0`.

```bash
SEARCH_PROVIDER_ENDPOINT="http://localhost:3003/api/search/disneyevent" npm run ingest:events
```

The `/api/search/disneyevent` endpoint defaults to Serper, requests the `site:disneyevent.com` results with `filter=0`, aggregates up to 15 result pages, normalizes links into `items[].link`, and only returns `https://disneyevent.com/` URLs. Direct Google HTML parsing is still available with `provider=google-html`, but it can be blocked or changed by Google. In production, this endpoint is protected by `ADMIN_INGEST_TOKEN`.

Parsed events are posted to `INGEST_ENDPOINT` when set, usually `/api/admin/events`. Duplicate event URLs are upserted. Expired events and pages with the excluded brochure image are deleted/ignored.

The event parser also stores each qualifying page's Disney ticket-store URL and campaign code. Because Disney's ticket storefront rejects ordinary server-side HTTP requests, the scheduled ingest can use `BROWSERLESS_API_TOKEN` to open the event referral, continue into Disney's admission catalog, and collect representative offer cards. `TICKET_PRICE_COLLECTOR_ENDPOINT` remains available as an override for a separate collector. A collector must return either `prices` or `products` with normalized rows:

```json
{
  "collectedAt": "2026-07-22T12:00:00.000Z",
  "prices": [
    {
      "productName": "1-Day Magic Kingdom Ticket",
      "priceCents": 16560,
      "currency": "USD",
      "ticketDays": 1,
      "park": "Magic Kingdom",
      "parkHopper": false,
      "ageBand": "10+",
      "validDate": "2026-07-25"
    }
  ]
}
```

Only `productName` and `priceCents` are required. A failed or unconfigured collection attempt does not prevent event ingestion and does not erase the last successful price snapshot.

Production scrape runs can be triggered from `/admin/scrape`. The page runs one search page at a time to stay within Cloudflare Worker subrequest limits.

## Daily production ingest

The full 15-page daily scrape now runs outside the Worker in GitHub Actions:

- Workflow: `.github/workflows/daily-event-ingest.yml`
- Schedule: daily at `10:15 UTC`
- Manual fallback: GitHub Actions -> `Daily Event Ingest` -> `Run workflow`

The workflow calls:

- `${SITE_BASE_URL}/api/search/disneyevent`
- `${SITE_BASE_URL}/api/admin/events`

Required GitHub Actions secret:

- `ADMIN_INGEST_TOKEN`

Recommended GitHub Actions configuration:

- Repository variable `SITE_BASE_URL`
- Repository secret `SITE_BYPASS_TOKEN` when the chosen host is protected
- Repository variable `TICKET_PRICE_COLLECTOR_ENDPOINT` when automated prices are enabled
- Repository secret `TICKET_PRICE_COLLECTOR_TOKEN` when the collector requires authentication
- Repository secret `BROWSERLESS_API_TOKEN` when the built-in referral-session collector is enabled
- If `SITE_BYPASS_TOKEN` is set, the workflow sends it as `OAI-Sites-Authorization: Bearer ...`

This external job avoids Cloudflare's per-invocation subrequest cap while still using the live production search and ingest endpoints.

## Abandoned checkout reminders

Pending checkout reminders now run outside the Worker in GitHub Actions:

- Workflow: `.github/workflows/abandoned-checkout-reminders.yml`
- Schedule: every 15 minutes
- Reminder timing: one reminder per pending order after it has been pending for at least 2 hours

The workflow calls:

- `${SITE_BASE_URL}/api/admin/checkout-reminders`

Recommended GitHub Actions configuration:

- Repository variable `SITE_BASE_URL`
- Repository secret `SITE_BYPASS_TOKEN` when the chosen host is protected

The reminder flow applies coupon code `COMEBACK25` to qualifying pending orders before sending the email so the discounted price is already reflected when the customer returns to checkout.

## Trustpilot review requests

Completed orders can now trigger a follow-up review request email:

- Workflow: `.github/workflows/trustpilot-review-requests.yml`
- Schedule: every 30 minutes
- Reminder timing: one review request per paid order after it has been paid for at least 4 hours

The workflow calls:

- `${SITE_BASE_URL}/api/admin/trustpilot-review-requests`

Recommended GitHub Actions configuration:

- Repository variable `SITE_BASE_URL`
- Repository secret `SITE_BYPASS_TOKEN` when the chosen host is protected

The review email sends customers to `TRUSTPILOT_REVIEW_URL`, which defaults to the public Trustpilot page for `secretmousetickets.com`.
