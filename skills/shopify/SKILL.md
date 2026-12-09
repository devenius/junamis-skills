---
name: shopify
description: "Plan Shopify work at the platform level: identify whether the task belongs to the storefront, the admin or an app, choose the right API and dated version, account for rate limits, and decide between a Liquid theme and a headless build. Use when a request names Shopify but no specific API, when hosted-versus-headless or versioning shapes the answer, or when choosing the narrowest Shopify child plus any ecommerce, payments, frontend or React skill. Discovers the store, channel, API version and hosting model before advising."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shopify
  category: product-integrations
  kind: domain
---

# Shopify

## Purpose and activation

Outcome: a Shopify plan that names the surface (storefront, admin or app), the API and its dated version, the hosting model (Liquid theme or headless), the limits that shape the design, and the smallest set of first-party skills to load. Shopify is a proprietary hosted platform: build against its public documentation and APIs, never against its source.

Activate when:

- A request names Shopify but not a specific API or product area.
- The same symptom could come from storefront data, admin data, app authentication or checkout.
- You must choose between a theme and headless, or between Hydrogen, the Storefront API, mobile commerce or web components.
- API versioning, rate limits, query cost or platform limits affect the design.
- You need to select a Shopify child skill and any cross-domain commerce, payment, frontend or React capability.

Deactivate once the task resolves to one child; load that child directly instead of carrying the family.

## When not to use

- **Platform-neutral commerce invariants** (money, totals, inventory, order state, refunds): use `ecommerce` and its children. Shopify is an adapter, not the invariant.
- **Payment-provider mechanics, SDK calls, webhooks or PCI scope**: use `payments` or the relevant `payments-*` skill.
- **Storefront UI, layout, accessibility or design system**: use `frontend` and `frontend-*`.
- **Admin GraphQL/REST detail, bulk operations, metafields or admin webhooks**: use `shopify-admin-api`.
- **Embedded apps, OAuth, app extensions, Functions, checkout extensibility, CLI or billing**: use `shopify-apps`.
- **Hydrogen client, cart, Markets, customer accounts, caching or Oxygen**: use `shopify-hydrogen`.
- **React, React Router or Next.js mechanics**: use `react*`, `react-router*` or `nextjs`.
- **A different commerce platform** (WooCommerce, Saleor, Vendure, Medusa): use that platform's skill or the generic family.

## Project discovery

Record what you observe; never assume a plan, channel or version.

| Area | Evidence to collect |
|---|---|
| Store and plan | `*.myshopify.com` domain, plan (including Shopify Plus), currency, markets, B2B or wholesale features. |
| Surface | Liquid theme, headless storefront, embedded admin app, checkout/admin UI extension, POS, or a mix. |
| API and version | Storefront, Admin GraphQL or REST, Customer Account, Functions, Partner. Read the version from the request URL or SDK, not memory. |
| Channel and credentials | Headless channel or Hydrogen channel; public/private Storefront token; app client ID/secret; granted scopes. Never print secret values. |
| Hosting and runtime | Oxygen, Vercel, Cloudflare, Fly.io or self-hosted; Web Worker versus Node server. |
| Commerce model | Catalog, cart, checkout, markets and currencies, customer accounts, discounts, subscriptions, fulfillment. |
| Limits | Rate-limit method for each API, query cost, webhook volume, payload size, variant or pagination ceilings. |
| Compliance | PCI scope, privacy and consent, data retention, tax obligations. |
| Conventions | Existing repo layout, tests, CI commands and which first-party skills the project already uses. |

Version note: Shopify releases a dated API version every quarter. Record the detected version and re-check it before quoting behavior.

## Workflow

1. **State the outcome.** One or two sentences about what the shopper, merchant or app user must be able to do, and how it will be observed.
2. **Discover the stack** with the table above. Separate observed configuration from documentation and from assumption.
3. **Classify the surface.** Storefront read or cart, admin data or automation, app auth or extension, checkout, or platform-level decision. Each points at a different child.
4. **Decide hosted versus headless** with the criteria below before choosing tooling.
5. **Select the narrowest child** from the table below, and record why adjacent children are not needed.
6. **Add cross-domain skills only for a real concern.** A cart page does not need admin, app and deployment guidance.
7. **Pin the API version and limits.** Name the version, the rate-limit model and any ceiling the design must respect.
8. **Plan one vertical slice** including loading, empty, error, unauthorized and success paths where they exist.
9. **Verify and report.** Run project-native checks plus one Shopify-specific check; distinguish passed, failed and not run.

### Hosted versus headless

| Choose | When | Cost and caveat |
|---|---|---|
| Liquid theme | Requirements fit Shopify's sales channels, themes and apps; the merchant wants the fastest path. | Lowest build and run cost; customization is bounded by the theme and app model. |
| Headless with Hydrogen | A full JavaScript storefront in a framework you already use, with Shopify handling commerce primitives. | More engineering; Hydrogen supplies cart, search, Markets, analytics and accounts, not UI. |
| Headless without Hydrogen | Any language or stack calling the Storefront API and Customer Account API directly. | You own more glue; use it when no JS toolkit fits. |
| Web components or buy buttons | Adding products or checkout to an existing site. | Smallest footprint; limited experience control. |

Shopify states that a headless storefront costs more to build and run than a theme and needs developers to maintain it. Do not recommend headless without stating that trade-off.

### Child selection

| Child | Select when | Do not load when |
|---|---|---|
| `shopify-hydrogen` | Building or debugging a JavaScript storefront with Hydrogen: client types, cart, products, collections, search, Markets, customer accounts, caching or Oxygen. | The task is admin data, an app, a theme or a platform-level choice. |
| `shopify-admin-api` | Admin GraphQL or REST, auth and scopes, bulk operations, admin webhooks and HMAC, metafields or resource automation. | The work is storefront-only or app-extension-only. |
| `shopify-apps` | Embedded apps, OAuth and session tokens, app extensions, Functions, checkout extensibility, Shopify CLI, app review or billing. | The work is a pure storefront or admin data query. |

The children are independently selectable; never load all three.

### Cross-domain composition

- `ecommerce` and `ecommerce-*` for catalog, cart, order, fulfillment and admin invariants. Shopify supplies the platform behavior; the family supplies the business rules.
- `payments`, `payments-checkout`, `payments-providers`, `payments-webhooks`, `payments-security` for payment method and provider mechanics. Checkout itself stays on Shopify.
- `frontend` and `frontend-*` for layout, navigation, forms, feedback, accessibility, SEO and performance.
- `react` and `react-*` for React mechanics; `react-router` (routing, rendering, migration) for the React Router starter; `nextjs` for the Next.js starter.
- `api-design-graphql` and `api-design-webhooks` for generic query, schema and webhook design.
- `authentication` and `authentication-*` for identity concepts beyond Shopify's own account and session model.
- `devops-deployment` when hosting outside Oxygen, or when CI/CD and environment promotion are in scope.

## Correctness, security and operations

**Versioning.** At the 2026-12-09 check, `2026-10` was the latest stable API version (released 2026-10-01, accessible until 2027-10-16), with `2027-01` as release candidate. Each stable version is supported for at least 12 months with at least nine months of overlap. If a request targets an inaccessible version, Shopify falls forward to the oldest accessible stable version; compare the requested version with the `X-Shopify-API-Version` response header. Mark version-dependent advice explicitly.

**Trust boundaries.** The Storefront public token is browser-visible by design; the private Storefront token and any Admin access token are server-only. Never put a private token in client code or a public-prefixed environment variable. For server-side Storefront requests made on behalf of a buyer, forward a trusted buyer IP header; without it Shopify cannot separate buyers and may throttle or weaken bot protection. Admin tokens carry merchant-wide authority and belong only in server or app code.

**Limits.** Shopify uses different rate-limit models per API, most enforced with a leaky bucket whose size and restore rate depend on the API and plan. Storefront buyer traffic has no fixed request-per-minute limit, but automated traffic, checkout creation and tokenless query complexity are limited. Input arrays cap at 250 items, Storefront/Liquid pagination at 25,000 objects (the Admin API supports higher limits), and large stores face variant-creation throttles. Design queues, caching and retry with backoff instead of retry storms.

**Hosted platform.** You cannot self-host Shopify or read its source. Checkout, payments and much of the account surface stay on Shopify; a headless storefront hands off to them. Treat merchant and customer data as sensitive, and respect consent and privacy obligations.

**Money.** Shopify computes cart and order totals. Never recompute authoritative totals in the browser; format what the API returns.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong surface assumed | Storefront advice for an admin/app problem | Re-read the task and credentials; restate surface and child before changing code. |
| Version fiction | An API field quoted that the detected version lacks | Read the version from the request/SDK and the matching reference docs; downgrade or state the upgrade prerequisite. |
| Token leak | Private token in a bundle, log or mobile app | Rotate the credential immediately, remove it from client code, and audit where it was exposed. |
| Fall-forward surprise | Response uses a different version than requested | Compare `X-Shopify-API-Version`; update the pinned version. |
| Rate-limit storm | Repeated throttling after retries | Stop, read the limit metadata, queue work and back off; cache repeated reads. |
| Headless without cost acceptance | A theme would have met the requirement | State the build and run cost and get explicit acceptance. |
| Duplicate webhook or mutation | Double fulfillment, charge or inventory change | Idempotency key, event dedupe and a state guard; verify HMAC. |
| Checkout rebuilt by mistake | Custom payment-collection UI | Keep checkout on Shopify; customize only through supported extensibility. |
| Blocked by missing store or scope | Cannot query the needed data | Report `blocked`, name the missing store, channel, scope or reproduction, and the smallest decision needed. |

Recovery principle: stop writes first, preserve evidence (request ID, version header, payload), then reconcile from Shopify's data rather than patching derived state.

## Verification and completion criteria

Use the project's own commands plus Shopify-specific evidence:

- Confirm the API version from the request URL or SDK, and from the `X-Shopify-API-Version` response header on one read.
- Confirm which token each code path uses, and that no private or admin token appears in a client bundle or public environment variable.
- For storefront work, exercise a product, collection, search, cart and account path in the local or preview environment.
- For admin or app work, test one read and one mutation against a development store, including an error path.
- Run the repo's typecheck, lint, tests and build; report exact results.

Complete when the surface, API and version, hosting model, selected children, cross-domain set and limits are recorded with evidence; the security boundary is stated; and checks were run and reported. Never claim a live-store, checkout or payment result unless it was observed.

## Related first-party skills

Load on demand; none is mandatory.

- `shopify-hydrogen`, `shopify-admin-api`, `shopify-apps` - children, selected with the table above.
- `ecommerce` and `ecommerce-*` - platform-neutral commerce invariants.
- `payments` and `payments-*` - provider and checkout mechanics.
- `frontend` and `frontend-*` - storefront presentation and accessibility.
- `react`, `react-router*`, `nextjs` - the framework behind a Hydrogen starter.
- `api-design-graphql`, `api-design-webhooks` - generic API and webhook design.
- `authentication-*` - identity and session concepts.
- `devops-deployment` - hosting and release outside Oxygen.

## External recommendations

None in `catalog/external-skills.yaml` applies to Shopify at the time of writing. Use the official Shopify documentation as the primary source. Shopify's Hydrogen package ships its own agent skills upstream (https://shopify.dev/docs/storefronts/hydrogen); they are linked for reference only and are not copied or bundled here.

## Sources

Checked 2026-12-09. Patch versions move; re-check before implementation.

- Shopify, *About Shopify API versioning*: https://shopify.dev/docs/api/usage/versioning - `2026-10` latest stable, released 2026-10-01, accessible until 2027-10-16; `2027-01` release candidate; fall-forward and `X-Shopify-API-Version`.
- Shopify, *Shopify API limits*: https://shopify.dev/docs/api/usage/limits - per-API rate-limit models, leaky bucket, 250-item input arrays, Storefront/Liquid 25,000-object pagination, variant throttle.
- Shopify, *About headless commerce*: https://shopify.dev/docs/storefronts/headless - Storefront and Customer Account APIs, channels, tokens, headless cost.
- Shopify, *Storefront API reference* (2026-10): https://shopify.dev/docs/api/storefront - GraphQL-only endpoint, authentication types, `@inContext`, rate limits.
- Shopify, *Hydrogen documentation* (2026-10): https://shopify.dev/docs/storefronts/hydrogen - framework-agnostic toolkit; Hydrogen 2026-10 GA on 2026-10-14 per https://shopify.dev/changelog/blog/hydrogen-2026-10-is-now-available.
- Shopify, *Hydrogen repository*: https://github.com/Shopify/hydrogen - MIT-licensed toolkit, starters and bundled skills.

## Reference map

| File | Load when |
|---|---|
| [Platform model](references/platform-model.md) | Explaining Shopify's hosted architecture, surfaces, versioning, limits or hosted-versus-headless trade-offs. |
| [Selection](references/selection.md) | Choosing a Shopify child and cross-domain skills for a concrete task. |
| [Failure modes](references/failure-modes.md) | Diagnosing wrong-surface advice, token exposure, throttling or version mismatches. |
| [Sources](references/sources.md) | Checking the exact URL, version or date behind a claim. |
