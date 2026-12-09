# Shopify platform model

Checked 2026-12-09 against the official documentation listed in [sources](sources.md).

## What Shopify is

Shopify is a proprietary, hosted commerce SaaS. Merchants rent the platform; developers extend it through documented APIs, themes, apps and extensions. There is no self-hosted Shopify and no public source to read. Advice must come from the public docs and the behavior you observe through an API.

Hydrogen, the storefront toolkit, is different: it is an open-source, MIT-licensed JavaScript library published as `@shopify/hydrogen`. Even there, the proprietary Storefront API is the thing it calls.

## The three surfaces

| Surface | Who it serves | Main interfaces | Typical task |
|---|---|---|---|
| Storefront | Shoppers | Storefront API (GraphQL), Customer Account API, Liquid, web components, buy buttons, Hydrogen | Product and collection pages, search, cart, market pricing, account pages |
| Admin | Merchants and staff | Admin GraphQL API, Admin REST API, admin UI extensions, webhooks | Catalog and order automation, metafields, reporting, back-office tooling |
| App | Developers building for merchants | Embedded app frameworks, OAuth, session tokens, app extensions, Functions, Partner API | Installing and billing an app, extending checkout or admin, automating a merchant |

A checkout is not a place to rebuild. Shopify owns checkout and payment collection; headless storefronts hand the buyer off to it. Checkout extensibility is a supported boundary, not a replacement.

## API versioning

- Releases happen quarterly, at 5pm UTC on the first day of the quarter, with date-based names such as `2026-10`.
- At the check date, `2026-10` was latest stable (released 2026-10-01, accessible until 2027-10-16 15:00 UTC) and `2027-01` was the release candidate.
- Each stable version is supported for at least 12 months, with at least nine months of overlap between consecutive versions.
- Versioned APIs include Admin, Storefront, Customer Account, Functions, Partner, Payments Apps and webhooks. Unversioned surfaces include Ajax API, Liquid, Catalog API, Customer Privacy API, OAuth endpoints and Web Pixels API, and may change at any time.
- If a request targets an inaccessible version, Shopify falls forward to the oldest accessible stable version. Compare the requested version with the `X-Shopify-API-Version` response header.
- Deprecated fields are announced in the changelog and removed in a later release. Apps that keep using unsupported resources can be delisted.

Always pin a version in the URL or SDK, and record it in project discovery.

## Rate limits and platform limits

Most limits use a leaky bucket: each request adds cost to a bucket that drains at a restore rate. Bucket size and restore rate depend on the API and plan.

| API | Limit model |
|---|---|
| GraphQL Admin | Calculated query cost, by plan |
| REST Admin | Request-based bucket with response headers |
| Storefront | No fixed limit for buyer traffic; bots and crawlers limited; checkout creation throttled; tokenless complexity 1,000 |
| Customer Account | Cost points per store and customer, plus 3,000 requests per minute per customer |
| Payments Apps | Calculated query cost, by plan |
| Partner | Request-based limit per API client |

Cross-API limits:

- Input arrays cap at 250 items.
- Storefront/Liquid GraphQL pagination caps at 25,000 objects, including count queries; the Admin GraphQL API supports higher limits.
- After 500,000 product variants, a store can create at most 10,000 new variants per day on any API (Shopify Plus exempt).
- The recommended backoff after a throttle is at least one second; queue work rather than retrying immediately.

Storefront private requests made for a buyer must forward a trusted buyer IP. Without it, Shopify cannot distinguish buyers, which can cause throttling, weaker bot protection and unauthenticated checkout flows.

## Authentication and channels

- **Storefront public token** - safe in a browser or mobile app; sent as `X-Shopify-Storefront-Access-Token`.
- **Storefront private token** - server-only; sent as `Shopify-Storefront-Private-Token`, with `Shopify-Storefront-Buyer-IP` for buyer traffic.
- **Tokenless Storefront access** - products, collections, selling plans, search, pages/blogs/articles and cart read/write, with a complexity limit of 1,000.
- **Admin access tokens** - merchant-wide authority; server-side only.
- **Customer Account API** - OAuth client ID and, for confidential clients, a client secret.

Two sales channels provision headless credentials: the **Headless channel** for self-hosted storefronts on any stack, and the **Hydrogen channel** for Hydrogen storefronts deployed to Oxygen. In the Hydrogen channel, Oxygen injects environment variables such as `PRIVATE_STOREFRONT_API_TOKEN`, `PUBLIC_STOREFRONT_ID`, `PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID` and `SHOP_ID`.

## Hosted versus headless

Shopify's own guidance: consider headless when the merchant's experience cannot be built with sales channels, themes and apps, when the frontend stack does not use Liquid, when commerce must join existing infrastructure, or when selling on channels Shopify does not support. A headless storefront costs more to build and run than a theme and needs developers after launch.

| Option | Best fit | Trade-off |
|---|---|---|
| Liquid theme | Standard storefront, fastest path | Bounded by theme and app model |
| Hydrogen | Full JavaScript storefront in an existing framework | You build UI and routing; Hydrogen supplies Shopify primitives |
| Storefront API directly | Non-JS stack, mobile app, game or device | You own all glue and client behavior |
| Web components or buy buttons | Adding commerce to an existing site | Limited experience control |

Hydrogen does not include checkout UI or an Admin API client; it covers the Storefront and Customer Account APIs.

## What a Shopify skill must never do

- Claim access to Shopify source code or internal behavior.
- Present a field, default or limit that is not in the detected version's documentation.
- Put a private or admin token in client code.
- Recompute authoritative money in the browser.
- Promise a self-hosted Shopify deployment.
