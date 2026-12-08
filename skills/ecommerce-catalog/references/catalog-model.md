# Catalog model

## When to load this reference

Load when designing a product and variant schema, reviewing an existing catalog that has duplicate SKUs or ambiguous options, or planning a migration from one product model to another. Load it before writing constraints or a platform import.

## Entities and ownership

| Entity | Owns | Must not own |
|---|---|---|
| Product | Title, description, media, merchandising category, lifecycle status | Inventory quantity, cart totals, order price |
| Variant | SKU, option combination, price reference, dimensions, inventory item link | Shared marketing copy |
| Option definition | Name, position, value ordering, presentation | Per-variant stock |
| Variant-option value | The exact combination that a variant represents | Price |
| Price record | Amount, currency, price list or market, effective window | Tax, shipping, discount |
| Category | Taxonomy placement and hierarchy | Channel visibility |
| Collection | Merchandising membership and sort rule | Physical product type |
| Media asset | Storage reference, type, alt text, position | Product price |
| Publication | Product-to-channel visibility and schedule | Stock availability |

## Identity and constraints

- Give every product and variant an opaque, immutable ID. Never reuse an ID after deletion.
- Keep the SKU human-readable and unique within the tenant; do not make it the primary key.
- Enforce one option-value combination per product with a unique constraint over normalized option-value IDs, not a concatenated string.
- Enforce one active price per variant, currency and price list at a given instant; overlapping effective windows are a defect.
- Keep a stable handle or slug with a uniqueness constraint; redirect old handles instead of reassigning them.
- Store dimensions and weight in explicit units; mixed units corrupt shipping rates later.

## Product to variant decision table

| Situation | Model |
|---|---|
| One sellable configuration | Product with one default variant |
| Size and colour axes | Product with two options and one variant per valid combination |
| Personalization text | Line-item attribute, not an option axis |
| Bundle of existing SKUs | Bundle or component relation, not a new opaque SKU with hidden stock |
| Digital asset | Variant with fulfilment type digital and no stock count |
| Marketplace listing | Same variant, separate channel publication and price list |

## Option design checklist

- [ ] Axes are customer-meaningful, not internal attributes.
- [ ] Ordering of option values is explicit and stable.
- [ ] Unsellable combinations are absent, not zero-priced.
- [ ] The maximum variant count is documented and enforced.
- [ ] Option renaming does not change variant identity.
- [ ] Filtering uses option definitions, not free-text titles.

## Price model

Store `amount_minor` as an integer, `currency` as an ISO 4217 code, and a `price_list_id` or equivalent. Add `valid_from` and `valid_to` when scheduled pricing is required. Presentation may format the amount, but never computes it from a float. A compare-at price is a display reference and must not be used in totals.

## Migration notes

When moving from product-level prices to variant-level prices, expand first: add the new price table, dual-write, backfill every variant, compare storefront output, then stop writing the old column. Never drop the old price source in the same release that introduces the new one. Keep the order snapshot independent of both.

## Sources

- Shopify, *Product* object and product model components, accessed 2026-12-08.
- Medusa, *Products and variants* module documentation, accessed 2026-12-08.
- Schema.org, *Product* and *ProductGroup*, accessed 2026-12-08.
