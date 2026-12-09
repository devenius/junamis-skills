# Storefront sources

## When to load this reference

Load when checking the exact page, version or date behind a storefront claim, or when recording review evidence.

## Source register

All pages accessed **2026-12-09**. The installed frontend and backend versions outrank every entry.

| Source | Supports | Version/date |
|---|---|---|
| [Medusa JS SDK](https://docs.medusajs.com/resources/js-sdk) | Install, `new Medusa(...)` options, publishable key requirement, `auth` types, `client.fetch`, `fetchStream`, `FetchError`, Next.js `next.tags` | Living; checked 2026-12-09 |
| [Next.js Starter Storefront](https://docs.medusajs.com/resources/nextjs-starter) | Monorepo since 2.14.0, standalone starter deprecated, `apps/storefront`, env vars | Living; checked 2026-12-09 |
| [Connect Your Storefront to Medusa](https://docs.medusajs.com/resources/storefront-development/tips) | SDK setup in a storefront, `storeCors`, InstantSearch pointer | Living; checked 2026-12-09 |
| [Create Cart Context](https://docs.medusajs.com/resources/storefront-development/cart/context) | Region + cart providers, local-storage cart id, `refreshCart` | Living; checked 2026-12-09 |
| [Checkout in Storefront](https://docs.medusajs.com/resources/storefront-development/checkout) | Five checkout steps and their order flexibility | Living; checked 2026-12-09 |
| [Complete Cart](https://docs.medusajs.com/resources/storefront-development/checkout/complete-cart) | `sdk.store.cart.complete`, `type: cart|order`, payment revert, validate-hook warning | Living; checked 2026-12-09 |
| [Revalidate Cache in Next.js Starter](https://docs.medusajs.com/resources/nextjs-starter/guides/revalidate-cache) | Subscriber → storefront endpoint → `revalidatePath` | Living; checked 2026-12-09 |
| [Store API Reference](https://docs.medusajs.com/api/store) | Store routes and payloads | Living; checked 2026-12-09 |
| [Publishable API Keys](https://docs.medusajs.com/resources/storefront-development/publishable-api-keys) | Key/sales-channel association | Living; checked 2026-12-09 |
| [npm `@medusajs/medusa` latest](https://registry.npmjs.org/@medusajs/medusa/latest) | 2.23.2, MIT, Node >=22.22.0 | Checked 2026-12-09 |
| [Medusa releases](https://github.com/medusajs/medusa/releases) | Release history | Checked 2026-12-09 |

## Version statements used in this skill

- `@medusajs/medusa` 2.23.2 is the npm latest on the check date; the docs said 2.23.1.
- The Next.js Starter is part of the Medusa monorepo since v2.14.0; the standalone starter is deprecated.
- The SDK is versioned with Medusa packages; method names and options can change in a minor.
- Next.js 15+ changed fetch caching defaults; `next.tags` only applies to cached requests.
- Node.js 22.22.0+ (and below 25 for the starter) is the documented runtime floor at this version.

## How to use sources

1. Prefer the project: installed SDK types, lockfile, network responses and observed behavior.
2. Cite the page and date.
3. Separate documented fact, observation and assumption.
4. Do not cite an unopened page.
5. Record the access date.

## Maintenance note

Re-check when a Medusa minor ships, when the Next.js major changes, or when the starter's structure or SDK auth API changes.
