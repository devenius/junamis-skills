# Commerce sources and version notes

## When to load this reference

Load when a claim depends on a Medusa version, a model name, a documented default or a behavior that has changed across minors.

## Verified anchors

Checked 2026-12-09. `@medusajs/medusa` was 2.23.2 on npm; the documentation update page stated 2.23.1. Treat documentation as a snapshot, not proof of a project's configuration.

| Source | What it establishes | Version note |
|---|---|---|
| Product Module | Products, variants/options, categories, collections, tags, inventory kits, tiered pricing | Checked 2026-12-09 |
| Pricing Module / concepts | PriceSet, Price, PriceList, PriceRule, currency and region support; `amount` in major units | Confirm unit convention in project |
| Promotion Module / concepts | `standard` and `buyget`, limits since 2.12.0, campaigns/budgets, rule attributes and operators | Version-dependent |
| Region Module | Region currency, countries and per-region settings | Checked 2026-12-09 |
| Sales Channel Module | Product availability, cart scoping, stock-location links | Checked 2026-12-09 |
| Tax Module / region / rates | TaxRegion, TaxRate, TaxRateRule, combinable rates, tax provider | Checked 2026-12-09 |
| Cart concepts | Cart currency from region; mismatch rejected since 2.21.0 | Enforced since 2.21.0 |
| Inventory concepts | InventoryItem, InventoryLevel, ReservationItem | Reservations detailed in order lifecycle |
| npm registry | Version, engines, license | 2.23.2 |

## Version facts

- npm latest `@medusajs/medusa`: **2.23.2**, engines **node >=22.22.0**, MIT.
- Docs update page at check time: **2.23.1**.
- Minor releases may include breaking changes.
- Cart/region currency enforcement: **v2.21.0**.
- Promotion `limit`: **v2.12.0**.
- Price list `metadata`: **v2.15.0**.
- Cart locale and order locale: **v2.12.3**.

## Behaviors that require discovery

- Whether the project treats stored amounts as major or minor units, and where rounding happens.
- Which modules and providers are enabled in `medusa-config.ts`.
- Whether prices are tax-inclusive for each region.
- Which price lists are active and their date windows.
- Which promotion rule attributes are actually in use.
- The tax provider and its configuration per region.
- Whether products are published per sales channel and which locations serve each channel.

## Dated source register

- https://docs.medusajs.com/resources/commerce-modules/product
- https://docs.medusajs.com/resources/commerce-modules/pricing
- https://docs.medusajs.com/resources/commerce-modules/pricing/concepts
- https://docs.medusajs.com/resources/commerce-modules/promotion
- https://docs.medusajs.com/resources/commerce-modules/promotion/concepts
- https://docs.medusajs.com/resources/commerce-modules/region
- https://docs.medusajs.com/resources/commerce-modules/sales-channel
- https://docs.medusajs.com/resources/commerce-modules/tax
- https://docs.medusajs.com/resources/commerce-modules/tax/tax-region
- https://docs.medusajs.com/resources/commerce-modules/tax/tax-rates-and-rules
- https://docs.medusajs.com/resources/commerce-modules/cart/concepts
- https://docs.medusajs.com/resources/commerce-modules/inventory/concepts
- https://docs.medusajs.com/api/store
- https://docs.medusajs.com/api/admin
- https://docs.medusajs.com/learn/update
- https://registry.npmjs.org/@medusajs/medusa/latest

All accessed 2026-12-09.
