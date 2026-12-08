# Cart sources and version notes

## When to load this reference

Load when a cart claim depends on a platform version, a promotion engine's stacking rules, a tax service's calculation shape, or a database isolation behavior. Confirm the installed versions first.

## Verified anchors

Checked 2026-12-08.

| Source | What it establishes | Caution |
|---|---|---|
| Shopify Cart (Storefront API) | Cart lines, discounts, cost fields and checkout URL | GraphQL field names and page version change |
| Medusa Cart and Promotion modules | Cart lifecycle, line items, promotions and tax boundary | Module versions and configuration differ |
| Stripe Tax | Calculation inputs, tax codes and persistence | Provider behavior, not a local rate table |
| Stripe idempotency | Key scope, replay, 24-hour pruning for API v1 | API v2 behavior differs |
| PostgreSQL transaction isolation | Read committed, repeatable read, serializable and retry | Engine and version specific |
| ISO 4217 | Currency codes and minor units | Some currencies use 0 or 3 decimals |

## Version discovery

- Read the commerce platform's API version from configuration, not from a "latest" URL.
- Read the tax service's API version and the account's registration set.
- Confirm whether discounts are computed by the platform or by application code.
- Confirm whether the cart stores a total or recomputes on read.
- Confirm the database isolation default and the driver's retryable error codes.

## Behaviors not to assume

Do not assume discount stacking order, tax-inclusive semantics, coupon reuse behavior, reservation expiry, free-shipping threshold basis or currency rounding from memory. Each is configuration or version dependent and must be read from the project or provider.

## Dated source register

| Date accessed | Source | Use |
|---|---|---|
| 2026-12-08 | https://shopify.dev/docs/api/storefront/latest/objects/Cart | Cart fields and checkout handoff |
| 2026-12-08 | https://docs.medusajs.com/ | Cart and promotion modules |
| 2026-12-08 | https://docs.stripe.com/tax | Tax calculation boundary |
| 2026-12-08 | https://docs.stripe.com/api/idempotent_requests | Idempotency semantics |
| 2026-12-08 | https://www.postgresql.org/docs/current/transaction-iso.html | Isolation and serialization retry |
| 2026-12-08 | https://www.iso.org/iso-4217-currency-codes.html | Currency minor units |

## Sources

- Shopify, Cart object, Storefront API, accessed 2026-12-08.
- Medusa, Cart and Promotion module documentation, accessed 2026-12-08.
- Stripe, Stripe Tax and idempotent requests, accessed 2026-12-08.
- PostgreSQL 19, Transaction Isolation, accessed 2026-12-08.
