---
name: medusa-storefront
description: "Use when connecting a storefront to a Medusa 2.x backend: initializing the JS SDK with a publishable key, listing products and prices for a region, building cart and checkout UI, handling the cart identifier and customer session, wiring React Query caching and invalidation, integrating with the Next.js App Router, or debugging Store API requests. Separates storefront concerns from generic Next.js, frontend and ecommerce skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: capability
---

# Medusa storefront

## Purpose and activation

Build the client integration between a storefront and a Medusa backend: the JS SDK instance, publishable-key and region context, cart and checkout calls, customer session handling, and the caching and server/client boundaries that keep the UI correct. The outcome is a storefront slice where catalog, cart and checkout state come from the Store API, mutations invalidate what they change, and no privileged credential reaches the browser.

Activate when:

- a frontend must connect to a Medusa backend or the `@medusajs/js-sdk`;
- the task scaffolds, adapts or debugs the Next.js starter storefront;
- cart, checkout, region/currency or customer-session UI is involved;
- cached catalog or cart data is stale after a mutation;
- the question is where a fetch belongs: server component, client component, route handler or SDK call.

## When not to use

- Generic storefront UX, SEO, layout or accessibility: use `frontend`, `frontend-*`, `nextjs-frontend`, `nextjs-seo`.
- Next.js rendering and cache mechanics in general: use `nextjs-rendering` and `nextjs-caching`; this skill covers only the Medusa adaptation.
- Admin dashboard extensions: use `medusa-admin`.
- Backend route, auth or workflow implementation: use `medusa-api` and `medusa-workflows`.
- Cart, order, payment or fulfillment domain rules on the backend: use `medusa-order-lifecycle`.
- Payment-gateway API details: use `payments-providers` and `payments-checkout`.
- Product/pricing configuration in the backend: use `medusa-commerce`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Backend version | `@medusajs/medusa` version from the backend `package.json` or `npx medusa -v`; the Store API shape follows it. |
| Storefront stack | Framework and version, router model (App Router versus Pages Router), React version, package manager and lockfile. |
| SDK | `@medusajs/js-sdk` and `@medusajs/types` versions; where the SDK instance is created and how it is imported. |
| Environment | Backend URL and publishable key source. Confirm the key starts with `pk_`, never `sk_`. |
| Region/currency | How the region is listed, selected and persisted; whether prices are displayed with or without tax. |
| Cart persistence | Where the cart ID lives (cookie or local storage), who reads it (server versus client), and when it is cleared. |
| Customer session | Auth token storage and how it is attached to SDK requests; what happens on expiry. |
| Caching | Next.js fetch cache settings, `next.tags` usage, React Query keys and defaults, CDN behaviour. |
| Checkout | Which of the five steps exist, which provider is used, and how completion result is handled. |
| Acceptance | A user path: browse, add to cart, change quantity, check out, see confirmation, with no secret in the bundle. |

If the backend URL, publishable key or SDK version cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** For example: "a product page that lists variants and prices for the selected region, adds to cart, and shows the updated totals."
2. **Discover the stack.** Complete the table above; record exact versions.
3. **Establish context providers.** Region first, then cart, because the cart is created for a region. Providers that use hooks are client components.
4. **Initialize one SDK instance.** Publishable key and backend URL from public environment variables; customer auth attached when present.
5. **Model the data.** For each screen decide server component, client component, route handler or server action. Keep per-customer data out of shared caches.
6. **Define cache keys and invalidation.** Every cart mutation invalidates the cart key; catalog keys include region, currency and filters.
7. **Implement one vertical slice.** Include loading, empty, error, out-of-stock and success states.
8. **Handle checkout carefully.** Persist the cart ID, walk the steps, disable duplicate submission, and branch on the completion response.
9. **Verify.** Run the storefront and backend, exercise the path, inspect the network requests and the built bundle. Report what was observed.

## Correctness, security and performance

- **The publishable key is public, the secret key is not.** `pk_` keys are sent from the browser. `sk_` admin keys and provider secrets must never be in storefront env vars or client bundles.
- **Every Store request needs a publishable key.** Without it, requests fail. The key is associated with sales channels, so products must be in the right channel to appear.
- **Region drives price and currency.** Create the cart for the selected region and show prices for it. Do not mix a region price with a bare currency amount.
- **Cart identity must persist across reloads.** The docs' React context uses local storage; the Next.js starter persists through cookies and server actions. Pick one, keep reads consistent between server and client, and clear it after an order or login/logout.
- **Complete-cart response is not a receipt.** `sdk.store.cart.complete(cart.id)` resolves with `type: "cart"` (failed, with `error`) or `type: "order"` (placed, with `order`). Only the latter is success, and it does not by itself prove the payment was charged. The workflow reverts an authorized/captured payment when completion fails.
- **Do not mutate the cart in the completion `validate` hook.** The workflow snapshots the cart before hooks run, so the order and authorized amount would not match. Change the cart in a separate step first and refresh the payment collection.
- **Server/client boundary.** `"use client"` is required for providers using state, effects and browser storage. Server components can fetch catalog data, but per-user cart and auth reads belong where the session is available.
- **Caching must include identity.** A cache entry keyed only by URL can serve one customer's cart to another. Include cart, customer or tenant scope, or keep those requests uncached.
- **CORS is part of the setup.** The backend's `storeCors` must include the storefront origin.
- **Version-dependent SDK APIs.** The SDK changes between minors. State the version and check the installed package, not memory.
- **Next.js cache semantics differ by major.** `next.tags` only matters when the fetch is cached; Next 15+ does not cache by default. Confirm the Next major first.
- **Money is region-scoped.** Display the region's currency and tax-inclusive/exclusive setting; never format a raw integer as if it were a universal currency.
- **Checkout is a state machine.** Guard each step with the cart state the API returns, not with local booleans that can drift after a refresh.

## Failure modes and recovery

| Symptom | Likely cause | Fix |
|---|---|---|
| Every request 401 or "publishable key required" | Missing or wrong `publishableKey`, or key from another environment | Set `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` for the matching backend; verify it starts with `pk_` |
| Products list but cart is empty or wrong | Cart created for a different region, or cart ID not persisted | Create the cart with the selected `region_id`; read the same storage on every path |
| Cart totals stale after add/update | No invalidation after the mutation | Invalidate the cart query key; refetch totals |
| Prices wrong for the country | Region not applied, or currency assumed instead of region | Use the region's currency and tax settings |
| Checkout "succeeds" but no order | Code assumed success from a resolved promise | Branch on `type === "order"`; surface `type === "cart"` errors |
| Double order or double charge | Button not disabled and no idempotency | Disable while pending; rely on server-side idempotency |
| CORS error in the browser | `storeCors` missing the storefront origin | Add the exact origin in `medusa-config.ts` |
| Cart visible to another user | Shared cache key or cart cookie not scoped | Scope keys; clear on login/logout |
| Secret in the bundle | `sk_` or provider secret in a `NEXT_PUBLIC_` variable | Remove, rotate, move the call to a server route |
| Works locally, fails in production | Env inlined at build, different backend URL or CORS | Rebuild with production values; check deployed config |

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
npm run build
npm run lint
npm run test        # if the storefront has tests
npm run dev         # storefront
# in the backend directory
npm run dev
```

Task-specific evidence:

- Network panel shows requests to the correct backend with the publishable key and no secret header.
- The product page shows region-appropriate prices and variants.
- Add, update and remove-from-cart update totals without a manual reload.
- The cart survives a page reload and is cleared after an order.
- Checkout reaches an order confirmation; a failed completion shows the error and keeps the cart.
- The built bundle contains no `sk_` key or provider secret.
- Loading, empty, error, out-of-stock and pending states were each observed.

Complete when the SDK version, context providers, persistence choice, cache keys, invalidation path and observed evidence are recorded, and any unverified behaviour is named.

## Related first-party skills

- `medusa` — family entry and version discovery.
- `medusa-order-lifecycle` — cart, checkout, order and payment semantics on the backend.
- `medusa-commerce` — catalog, region, pricing and promotion configuration.
- `medusa-admin` — the merchant dashboard, not the storefront.
- `medusa-api` — custom Store API routes the storefront may call.
- `nextjs`, `nextjs-data-access`, `nextjs-caching`, `nextjs-frontend`, `nextjs-backend` — App Router structure, server data, caching and mutations.
- `frontend`, `frontend-data-fetching`, `frontend-state`, `frontend-forms`, `frontend-feedback`, `frontend-accessibility` — generic UI method.
- `ecommerce`, `ecommerce-cart`, `ecommerce-orders` — platform-neutral commerce invariants.
- `payments-checkout`, `payments-providers` — payment UI and provider integration.
- `state-management-tanstack-query` if the project uses it for server state.
- `typescript`, `typescript-contracts` for typed SDK payloads.

## External recommendations

None from `catalog/external-skills.yaml`. The official `medusajs/medusa-agent-skills` repository is an unlicensed, reference-only link: do not copy or adapt its content. First-party fallback: this skill, its references, and the official Medusa documentation.

## Sources

Checked 2026-12-09. `@medusajs/medusa` 2.23.2 is the npm latest; the docs update page lagged at 2.23.1. The installed versions outrank every source.

- Medusa documentation, "Medusa JS SDK" (config options, publishable key, auth, `client.fetch`, `FetchError`, Next.js `next.tags`) — https://docs.medusajs.com/resources/js-sdk
- Medusa documentation, "Next.js Starter Storefront" (monorepo since v2.14.0; standalone starter deprecated) — https://docs.medusajs.com/resources/nextjs-starter
- Medusa documentation, "Connect Your Storefront to Medusa" (SDK setup, `storeCors`) — https://docs.medusajs.com/resources/storefront-development/tips
- Medusa documentation, "Create Cart Context in Storefront" (region + cart providers, local storage) — https://docs.medusajs.com/resources/storefront-development/cart/context
- Medusa documentation, "Checkout in Storefront" and "Checkout Step 5: Complete Cart" (five steps, `type` result, payment revert) — https://docs.medusajs.com/resources/storefront-development/checkout and https://docs.medusajs.com/resources/storefront-development/checkout/complete-cart
- Medusa documentation, "Revalidate Cache in Next.js Starter Storefront" (subscriber → revalidate endpoint) — https://docs.medusajs.com/resources/nextjs-starter/guides/revalidate-cache
- Medusa documentation, Store API reference — https://docs.medusajs.com/api/store
- npm registry, `@medusajs/medusa` latest (2.23.2) — https://registry.npmjs.org/@medusajs/medusa/latest

## Reference map

| File | Load when |
|---|---|
| [SDK and data](references/sdk-and-data.md) | Initializing the SDK, choosing SDK methods, handling errors, defining React Query keys and invalidation, or splitting server and client work |
| [Next.js storefront](references/nextjs-storefront.md) | App Router structure, region and cart providers, cart persistence, and the checkout steps and UI states |
| [Caching](references/caching.md) | Next.js fetch tags and revalidation, catalog versus cart cache scope, and the subscriber-driven invalidation flow |
| [Failure modes](references/failure-modes.md) | Diagnosing auth, cart, price, checkout, CORS or secret-leak symptoms |
| [Sources](references/sources.md) | Checking the version gate, page date or exact URL behind a storefront claim |
