---
name: shopify-hydrogen
description: "Build and debug Shopify storefronts with Hydrogen 2026-10: choose the right Storefront API client type, create the per-request client and request context, wire cart and account handlers, localize with Markets, cache catalog reads safely, and deploy to Oxygen or another runtime. Use for Hydrogen setup in React Router or Next.js, cart and product primitives, customer accounts, predictive search, caching or Oxygen Worker issues. Discovers the Hydrogen and API versions, framework, channel and token model before advising."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: shopify
  category: product-integrations
  kind: capability
---

# Shopify Hydrogen

## Purpose and activation

Outcome: a working Hydrogen storefront slice whose Storefront API client is correctly scoped, whose cart and market context are correct, whose caching cannot leak personalized data, and whose deployment target is understood. Hydrogen 2026-10 is a framework-agnostic JavaScript toolkit: it supplies Shopify commerce primitives while your framework keeps routing, data loading and rendering.

Activate when:

- Adding Hydrogen to an existing React Router, Next.js, Nuxt, Astro, SvelteKit or SolidStart project.
- Building or debugging product, collection, search, cart, Markets or customer-account behavior with Hydrogen primitives.
- Choosing between public, private and private-without-buyer-context Storefront clients.
- Configuring request handlers, `/api/cart`, account routes or session storage.
- Setting up caching, typed queries or GraphQL error handling.
- Deploying to Oxygen, adapting a Worker runtime, or configuring MiniOxygen.

## When not to use

- **Platform strategy, API versioning or hosted-versus-headless choice**: use `shopify`.
- **Admin GraphQL/REST, bulk operations, admin webhooks or metafields**: use `shopify-admin-api`.
- **Embedded apps, OAuth, app extensions, Functions or checkout extensibility**: use `shopify-apps`.
- **Platform-neutral commerce invariants** (totals, inventory, order state, refunds): use `ecommerce` and its children.
- **Payment-provider mechanics**: use `payments` or `payments-*`. Checkout stays on Shopify.
- **UI, layout, accessibility or design system**: use `frontend` and `frontend-*`.
- **React hooks and rendering**: use `react` and `react-*`.
- **React Router route trees and rendering modes**: use `react-router-routing` or `react-router-rendering`.
- **Next.js App Router mechanics**: use `nextjs` and its children.
- **A non-Hydrogen Storefront API client**: use `shopify` plus the official client documentation.

## Project discovery

Record evidence before recommending anything.

| Area | Evidence to collect |
|---|---|
| Framework | React Router 7 in framework mode, Next.js 16 App Router, or another server-capable framework; version from the lockfile. |
| Hydrogen version | `@shopify/hydrogen` version, typically `2026.10.x`; whether the range is caret or tilde. |
| API version | Storefront and Customer Account API version, `2026-10` for Hydrogen 2026-10. |
| Channel and tokens | Headless channel or Hydrogen channel; public/private Storefront token; storefront ID; shop ID; Customer Account client ID. |
| Client types | Where `public`, `private` and `private_no_buyer_context` clients are created and which headers each sends. |
| Request context | How `createShopifyRequestContext()` is built; resolved `i18n` market; buyer IP source. |
| Routes | `handleShopifyRoutes()`, `/api/cart`, `/account/login|authorize|refresh|logout`, redirects and route templates. |
| Cart | Cart server handlers, cart store, `initialData`, buyer-identity sync with the customer session. |
| Sessions | Where Customer Account tokens live (HttpOnly cookie or server storage) and how they are committed. |
| Caching | Cache store (`caches.open('hydrogen')`), `waitUntil`, per-query caching strategies, Next.js data cache. |
| Hosting | Oxygen Worker, Vercel, Cloudflare, Fly.io or Node; MiniOxygen for local preview. |
| Commands | Typecheck, lint, tests, build, preview and deploy scripts. |

Version note: Hydrogen and Shopify API versions move quarterly. Read them from the lockfile and the request, not from memory.

## Workflow

1. **State the outcome.** Name the page or capability, the buyer or merchant action, and the observable evidence of success.
2. **Discover the stack** with the table above; capture a baseline build before changing code.
3. **Classify the task**: new storefront, add Hydrogen to an existing app, cart, catalog/search, Markets, customer accounts, caching, deployment or upgrade.
4. **Choose client types** with the table below. Create per-request clients once per request and share them through request-scoped context.
5. **Create the request context** with the request, the resolved `i18n` market and a trusted buyer IP where the client is private.
6. **Wire request handlers** before the router, then commit the session and apply response headers at the final boundary.
7. **Build one vertical slice** using the primitives table: query, loading, empty, error, unauthorized and success states.
8. **Localize with Markets** by resolving the market server-side and declaring `$country`/`$language` in `@inContext` queries.
9. **Cache only catalog reads**, never cart or customer-specific data.
10. **Verify locally**, then in the deployment target; report passed, failed and not run.

### Client type selection

| Type | Token | Use for | Never use for |
|---|---|---|---|
| `public` | Public token, or none for tokenless/mock.shop | Browser-safe catalog reads and early scaffolding. | Cart or personalized data that needs a buyer context. |
| `private` | Private token plus trusted buyer IP | Server-rendered requests for a buyer: cart, personalized pages. | Code that can reach the browser; the factory throws there. |
| `private_no_buyer_context` | Private token, no buyer IP | Static/prerendered catalog, sitemap, webhooks. | Cart or anything personalized; all requests share one limit bucket. |

### Hydrogen primitives

| Primitive | What Hydrogen provides | What stays with you |
|---|---|---|
| Storefront client | Typed `gql()` queries, request context, caching, typed errors. | Query design and error policy. |
| Products and collections | Variant selection, collection filters, sorting, pagination. | Page layout and merchandising. |
| Predictive search | Search store, server handlers, form helpers. | UI and debounce behavior. |
| Cart | Server handlers, HTML forms, client store with optimistic and pending state, scoped errors. | Cart UI and the server-rendered `/cart` fallback. |
| Money and Markets | Market context, `formatMoney()` for `MoneyV2`. | Market resolution strategy and translated interface text. |
| Customer accounts | Customer Account API client, OAuth routes, session helpers. | Session storage, account UI and authorization policy. |
| Analytics and Shop Pay | Consent-aware analytics destinations; Shop Pay buttons. | Consent configuration and placement. |
| Request handlers | Standard product, cart, checkout, redirect and account routes. | Route templates and framework wiring. |

## Correctness, security and operations

**Versioning.** Hydrogen `2026.10.x` targets Storefront and Customer Account API `2026-10`. Hydrogen `2026-04` and earlier share the `@shopify/hydrogen` package name, so a caret range such as `^2026.4.0` can resolve to 2026-10; use a tilde range to stay on a line. Check the installed version before quoting behavior.

**Tokens and trust.** Public Storefront tokens are browser-visible; private tokens are server-only and must never appear in a client bundle, a `NEXT_PUBLIC_` variable or a mobile app. A private client needs a buyer IP from a header the host sets and customers cannot spoof (Oxygen `oxygen-buyer-ip`, Cloudflare `CF-Connecting-IP`, Vercel `x-forwarded-for`, Fly.io `Fly-Client-IP`). Customer Account tokens belong in an HttpOnly cookie or server-side storage, never browser storage, and must not be serialized into loader data.

**Cart correctness.** Shopify computes totals, discounts, taxes and duties. Hydrogen's store is optimistic display state with pending and revalidating flags; never compute a new total in the browser. Show pending values distinctly rather than replacing them with spinners. Keep a server-rendered `/cart` page that works without JavaScript, and pass `{cart, errors?}` as `initialData`.

**Markets.** Resolve the market once on the server from an allowlist of domains, subdomains or path prefixes. Pass it as `i18n`; the client fills `$country` and `$language` only when the query declares them and uses `@inContext`. Never convert currency in the app; format returned `MoneyV2` values. Keep `ShopifyScripts`, links and predictive-search URLs in the same market.

**Customer accounts.** `handleShopifyRoutes()` owns login, authorize, refresh and logout when you register the handlers. Keep its `return_to` sanitization, same-origin POST logout check and `no-store` behavior. Use the same customer session for cart handlers to keep buyer identity in sync. Customer accounts need a real store and an HTTPS origin other than `localhost`.

**Caching.** Hydrogen's sub-request cache needs a cache store and `waitUntil`, plus a strategy per query (`Cache.long()` is one hour with 23 hours stale-while-revalidate; `Cache.short()` is one second with nine seconds). The client never caches mutations or responses with GraphQL errors. Never cache the cart or any session-scoped read. On Next.js, use the framework data cache instead.

**Oxygen runtime.** Oxygen runs a module Web Worker, not a Node server: one server bundle plus client assets, `server.ts` entry, Web APIs instead of `Buffer`, `node:*`, streams and the filesystem. Environment variables come from the storefront, not `.env`. Use MiniOxygen to preview the same runtime locally, and pass the Cache API directly rather than wrapping it in an LRU.

**Errors and limits.** Transport failures, timeouts and invalid JSON throw `StorefrontApiError` or `StorefrontTimeoutError`; a 200 response with a GraphQL `errors` array does not throw, so check `errors` alongside `data`. Storefront buyer traffic is not rate-limited by a fixed figure, but checkout creation is throttled and automated traffic is limited. Retry with backoff and avoid duplicate cart mutations.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Private token in the client | Secret visible in bundle, network or logs | Rotate it immediately, move the call server-side, add a bundle check. |
| Wrong client type | Cart missing buyer context, or the factory throws in the browser | Use `private` for buyer requests, `private_no_buyer_context` for static catalog. |
| Missing buyer IP | Throttling or weak bot protection on server requests | Forward the host's trusted header into the request context. |
| Market not applied | Prices and languages fall back to the default market | Declare `$country`/`$language` and use `@inContext`; pass `i18n` to the context. |
| Client-side total math | Cart display drifts from checkout | Render Shopify's `MoneyV2`; treat pending totals as unconfirmed. |
| Personalized data cached | One customer sees another's cart or account | Remove the strategy, use a request-scoped client and a private cache key. |
| Node-only code on Oxygen | Build or runtime error in MiniOxygen | Replace with Web APIs; use `renderToReadableStream`, drop Node adapters. |
| Caret range surprise | API fields differ from the expected Hydrogen line | Pin with a tilde range and read the installed version. |
| mock.shop for accounts | Customer account routes fail | Use a real store; mock.shop does not support the Customer Account API. |
| Ignored GraphQL errors | Empty product page or misleading 404 | Check `errors` with `data` and validate queries in CI. |
| Deploy without checklist | Environment or Worker failure in production | Run the production checklist, pull environment variables, preview first. |
| Blocked | Missing store, token, scope or reproduction | Report `blocked`, name the missing evidence, and the smallest decision needed. |

## Verification and completion criteria

Run the project's own commands and report exact output:

```bash
pnpm exec tsc --noEmit        # or the project typecheck
pnpm test                    # unit and route tests
pnpm build                   # framework build
pnpm preview                 # MiniOxygen or framework preview
```

Task-specific evidence:

- A product, collection, search, cart and account request served by the built app, not just a server that starts.
- A market-resolution unit test plus one query whose GraphQL variables include the expected country and language.
- A cart test for concurrent quantity changes and a rollback on a failed mutation.
- A bundle or environment check proving no private token is client-visible.
- An unauthorized account or cart request that is rejected.
- A cache check showing catalog reads are cached and cart reads are not.

Complete when the Hydrogen and API versions, framework, client types, market strategy, session storage, caching policy and hosting runtime are recorded with evidence; the security boundary is enforced; and checks ran with reported results. Never claim a deployment, checkout or customer login unless it was observed.

## Related first-party skills

Load on demand; none is mandatory.

- `shopify` - the platform family: surfaces, API versioning, limits and hosted-versus-headless choice.
- `shopify-admin-api`, `shopify-apps` - sibling capabilities when the task leaves the storefront.
- `ecommerce`, `ecommerce-cart`, `ecommerce-catalog`, `ecommerce-orders` - platform-neutral commerce invariants.
- `payments`, `payments-checkout`, `payments-webhooks` - payment and checkout mechanics.
- `frontend-*` - storefront UI, accessibility, SEO and performance.
- `react*` - React mechanics; `react-router*` - React Router starter routing and rendering; `nextjs` - Next.js starter.
- `api-design-graphql` - query and schema design.
- `authentication-oauth-oidc`, `authentication-sessions` - account OAuth and session concepts.
- `devops-deployment` - hosting and release outside Oxygen.
- `testing` - test strategy for storefront flows.

## External recommendations

None in `catalog/external-skills.yaml` applies to Hydrogen at the time of writing. Hydrogen ships 20 official agent skills inside the `@shopify/hydrogen` package (https://shopify.dev/docs/storefronts/hydrogen); they are upstream references only and are not copied or bundled here.

## Sources

Checked 2026-12-09. Versions move; confirm against the lockfile.

- Shopify, *Hydrogen documentation* (2026-10): https://shopify.dev/docs/storefronts/hydrogen - framework-agnostic toolkit; Storefront and Customer Account APIs only; React Router 7 and Next.js 16 starters.
- Shopify, *Hydrogen 2026-10 is now available* (2026-10-14): https://shopify.dev/changelog/blog/hydrogen-2026-10-is-now-available - GA, library model, starters, bundled skills.
- Shopify, *Hydrogen API reference* (2026-10): https://shopify.dev/docs/api/hydrogen/2026-10 - package API and versioning.
- Shopify, *Query the Storefront API*: https://shopify.dev/docs/storefronts/hydrogen/data-fetching - client types, request context, `gql`, errors, buyer IP, testing.
- Shopify, *Cache Storefront API queries*: https://shopify.dev/docs/storefronts/hydrogen/data-fetching/caching - cache store, strategies, Next.js data cache.
- Shopify, *Support multiple markets*: https://shopify.dev/docs/storefronts/hydrogen/markets - market resolution, `@inContext`, `formatMoney`.
- Shopify, *Set up customer accounts*: https://shopify.dev/docs/storefronts/hydrogen/customer-accounts - OAuth routes, sessions, local HTTPS.
- Shopify, *About the Hydrogen cart*: https://shopify.dev/docs/storefronts/hydrogen/cart - optimistic state, pending, scoped errors, server-rendered fallback.
- Shopify, *Deploy to Oxygen*: https://shopify.dev/docs/storefronts/hydrogen/deploy/oxygen - Worker model, MiniOxygen, build and deploy commands.
- Shopify, *Storefront API reference* (2026-10): https://shopify.dev/docs/api/storefront - authentication and rate limits.
- Shopify, *Hydrogen repository*: https://github.com/Shopify/hydrogen - MIT license, templates and bundled skills.

## Reference map

| File | Load when |
|---|---|
| [Storefront client](references/storefront-client.md) | Choosing client types, creating request context, writing queries, handling errors or caching. |
| [Cart, markets and accounts](references/cart-markets-and-accounts.md) | Wiring the cart store, resolving markets or adding customer accounts and sessions. |
| [Frameworks and Oxygen](references/frameworks-and-oxygen.md) | Adapting React Router or Next.js, configuring MiniOxygen, deploying or debugging the Worker runtime. |
| [Failure modes](references/failure-modes.md) | Diagnosing token exposure, market fallback, cart drift, cache leaks or Oxygen errors. |
| [Sources](references/sources.md) | Checking the exact URL, version or date behind a claim. |
