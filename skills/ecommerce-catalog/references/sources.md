# Catalog sources and version notes

## When to load this reference

Load when a claim depends on a platform version, an API field name, an option or variant limit, a taxonomy release, or a media format. Confirm the installed version before repeating any statement from the main skill.

## Verified anchors

Checked 2026-12-08. These are public documentation snapshots, not proof that a project uses them.

| Source | What it establishes | Note |
|---|---|---|
| Shopify Admin GraphQL API, `Product` object | Product, variants, options, media, category, status, tags, publication | Page declares API version 2026-10 |
| Shopify Admin GraphQL API, `ProductVariant` | Variant price, SKU, selected options, inventory item | Field names differ from REST |
| Shopify product taxonomy | Standard category IDs and hierarchy | Release-specific; do not hard-code IDs without checking |
| Shopify idempotency guide | `@idempotent` directive and key semantics | Required for some mutations from 2026-04 |
| Medusa commerce modules | Product, variant, price and sales-channel model | Module versions vary |
| Schema.org `Product` | Public structured-data vocabulary | Not a database schema |

## Version discovery

- Read the platform's declared API version, not "latest".
- Read the SDK or client package version from the lockfile.
- Check whether the store uses markets, catalog price lists or a single currency.
- Check option and variant limits in the platform's resource limits for the pinned version.
- Check whether publication is per channel, per market or both.

## Limits and defaults that must not be assumed

Option count, option value count, variant count, media count and file size differ by platform, plan and version. Read the current limits page or the admin's resource-limit query. Do not state a numeric limit from memory.

## Dated source register

| Date accessed | Source | Use |
|---|---|---|
| 2026-12-08 | https://shopify.dev/docs/api/admin-graphql/latest/objects/Product | Product model fields |
| 2026-12-08 | https://shopify.dev/docs/apps/build/graphql/migrate/new-product-model/product-model-components | Product, variant and option concepts |
| 2026-12-08 | https://shopify.dev/docs/apps/build/online-store/product-media | Media types and handling |
| 2026-12-08 | https://shopify.dev/docs/api/usage/idempotent-requests | Idempotent mutation behavior |
| 2026-12-08 | https://docs.medusajs.com/ | Alternative commerce platform model |
| 2026-12-08 | https://schema.org/Product | Public product vocabulary |
| 2026-12-08 | https://www.iso.org/iso-4217-currency-codes.html | Currency and minor units |

## Sources

- Shopify, *Product* object, GraphQL Admin API, page version 2026-10, accessed 2026-12-08.
- Shopify, *Product model components*, accessed 2026-12-08.
- Medusa, commerce module documentation, accessed 2026-12-08.
- Schema.org, *Product*, accessed 2026-12-08.
