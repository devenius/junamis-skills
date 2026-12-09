---
name: medusa-commerce
description: "Model and configure the merchandising side of a Medusa 2.x store: products, variants and options, categories, collections and tags, price sets, price lists and price rules, regions and currencies, sales channels, promotions, campaigns and budgets, and tax regions and rates. Use when setting up or debugging catalog data, multi-region pricing, product visibility, discounts or tax configuration, or when a cart total disagrees with the configured catalog."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: medusa
  category: product-integrations
  kind: capability
---

# Medusa commerce

## Purpose and activation

Outcome: a coherent merchandising model in Medusa where every variant has a resolvable price for its region and currency, products are visible only where intended, promotions apply for the right rules, and tax is configured per region.

Activate when:

- creating or organizing products, variants, options, categories, collections or tags;
- configuring prices per currency or region, price lists or tiered price rules;
- setting up regions, currencies, sales channels or product availability;
- authoring promotions, campaigns, discount rules or budgets;
- configuring tax regions, default tax rates or rate overrides;
- reconciling a cart or order total against the catalog and pricing configuration;
- deciding whether a problem belongs to catalog, pricing, promotion or tax.

## When not to use

| Concern | Use instead |
|---|---|
| Cart, checkout, order, fulfillment, returns or inventory reservations | `medusa-order-lifecycle` |
| Platform-neutral commerce invariants and terminology | `ecommerce`, `ecommerce-catalog` |
| Payment gateway APIs, checkout UI or webhooks | `payments`, `payments-providers`, `payments-checkout` |
| Product or price admin screens | `medusa-admin` |
| Building a custom module or data model | `medusa-modules` |
| Tax law, filing or jurisdiction advice | The tax service or a tax professional; this skill configures Medusa |
| Search indexing and relevance | `search`, `search-design` |
| Database schema and transaction mechanics | `database-modeling`, `postgresql` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `@medusajs/medusa` from the lockfile; docs checked at 2.23.2 (npm) |
| Modules | Product, Pricing, Region, Currency, Sales Channel, Promotion, Tax, Stock Location enabled in `medusa-config.ts` |
| Product model | Products, variants, options, categories, collections, tags, types, status and media |
| Pricing | Price sets per variant, currencies, region rules, price lists, tiered min/max quantity |
| Regions | Each region's currency, countries, payment providers and associated tax region |
| Sales channels | Channels, product availability links and stock-location links |
| Promotions | Promotion types, application methods, rule attributes, campaigns and budgets |
| Tax | Tax regions, default rates, overrides, combinable parent rates and tax provider |
| Money units | Whether stored amounts are major or minor units in this codebase, and where rounding happens |
| Acceptance | The Store API response or cart total that proves the configuration |

Version-dependent: module services and workflow names change between minors. Read the installed package's generated types and the matching documentation.

## Workflow

1. **State the merchandising outcome.** "Variant is purchasable in the EU region at the configured EUR price", "VIP promotion applies only to the B2B channel", "Shirts are taxed at the override rate". Write it as an observable API result.
2. **Map the models you will touch.** Identify which module owns each record and how it is linked: Product to Pricing, Region to Tax, Sales Channel to Product and Stock Location.
3. **Build the catalog first.** Create the product, its options and variants, then organize with category, collection, tag and type. A variant is the sellable unit; inventory items and price sets attach to it.
4. **Give every variant a price for each target context.** Create a price set with one price per currency, and add region rules or price lists only where they should override the default. Keep tiered prices explicit with `min_quantity`/`max_quantity`.
5. **Configure regions before selling.** A region carries currency, countries, payment providers and tax settings. A cart's currency is derived from its region, and a mismatched `currency_code` is rejected (enforced since 2.21.0).
6. **Scope visibility with sales channels.** Publish products to the intended channels and link stock locations to channels, so the storefront lists only what can be sold and shipped.
7. **Author promotions with exact rule attributes.** Use supported attributes and the right scope (`items.`, `shipping_methods.`). An unrecognized attribute on an automatic promotion silently filters it out, so validate attribute names and test the cart.
8. **Configure tax at the region.** Create the tax region for the country, set the default rate, then add rates with rules (`reference` and `reference_id`) for overrides. Mark child rates combinable only when parent inheritance is intended.
9. **Change catalog data through workflows and module services.** Do not write core tables with raw SQL; use the module service or the core workflow so links, prices and events stay consistent.
10. **Verify through the Store API and totals.** List products for a region and channel, add to cart, apply the promotion, and compare the returned totals with the configured price and tax.

### Model map

| Concern | Module | Core records |
|---|---|---|
| Products and organization | Product | Product, ProductVariant, ProductOption, ProductOptionValue, ProductCategory, ProductCollection, ProductTag, ProductType |
| Prices | Pricing | PriceSet, Price, PriceList, PriceRule |
| Market context | Region, Currency | Region with `currency_code` and countries; supported currencies |
| Visibility | Sales Channel | SalesChannel linked to products and stock locations |
| Discounts | Promotion | Promotion, ApplicationMethod, PromotionRule, PromotionRuleValue, Campaign, budgets |
| Tax | Tax | TaxRegion, TaxRate, TaxRateRule, tax provider |
| Stock context | Stock Location | StockLocation linked to channels; levels live in Inventory |

### Pricing precedence

| Layer | What it decides |
|---|---|
| Price set | Baseline prices per currency for a variant |
| Price rules | Context narrowing, such as `region_id`, quantity tiers or custom rule values |
| Price list | An override active only within its conditions and `start_date`/`end_date` |
| Region | Supplies the currency and tax context for the cart |
| Cart calculation | Chooses the best matching price and applies promotion and tax adjustments |

Keep the distinction between a currency-only price and a region-specific price: a region price is a rule on top of a currency price, not a separate currency.

### Promotion rule scopes

| Scope | Set on | Supported attributes |
|---|---|---|
| Cart | Promotion `rules` | `customer.groups.id`, `region.id`, `shipping_address.country_code`, `sales_channel_id`, `currency_code`, computed totals with numeric operators |
| Cart items | Application method `target_rules`/`buy_rules` with `target_type: items` | `items.product.id`, `items.product.categories.id`, `items.product.collection_id`, `items.product.type_id`, `items.product.tags.id` |
| Shipping methods | Application method rules with `target_type: shipping_methods` | `shipping_methods.shipping_option.shipping_option_type_id` |

## Correctness, security and operations

**Correctness.** Prices are contextual: always resolve them with the same region, currency and quantity the cart uses. Promotion evaluation happens on the cart, so a rule that looks right in the admin can still fail because its attribute or scope is wrong. Tax is resolved per region and per taxable item; an override applies only when its `reference` matches the item's data model. Product organization is many-to-many: a product can belong to several categories and channels, so do not assume one.

**Security.** Treat price and promotion changes as privileged operations: require authorization and an audit trail through the admin or API layer. Never trust a client-supplied price or discount; the server resolves both. Validate promotion codes and rate limits to prevent enumeration and abuse.

**Performance and operations.** Catalog and price reads dominate storefront traffic: keep price sets small, index what you filter on, and cache only configuration that is safe to stale. Bulk imports should use workflows in bounded batches. Changing a region's currency or tax settings affects open carts, so schedule it and communicate. Version-dependent: module APIs, workflow names and rule attributes evolve; verify against the installed version.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| No price for context | Variant listed but cannot be added or shows zero | Add a price for the region's currency; check price rules |
| Currency/region mismatch | Cart creation throws | Align cart `currency_code` with the region; since 2.21.0 mismatches are rejected |
| Region price mistaken for currency price | Wrong amount in one region only | Inspect price rules; a region rule narrows, it does not create a currency |
| Major/minor unit confusion | Prices off by 100 | Establish the codebase's unit once; convert at the boundary |
| Wrong promotion attribute | Automatic promotion never applies, no error | Use supported attributes and prefixes; test on a real cart |
| Rule scope mismatch | Item discount applies to shipping or vice versa | Check `target_type` before the rule attribute |
| Budget exhausted | Promotion silently stops | Inspect promotion `limit` and campaign budgets |
| Sales channel not linked | Product missing from storefront | Link product to channel and channel to stock location |
| Tax region missing | Zero tax or fallback behavior | Create the tax region for the country and set the default rate |
| Tax override not matched | Default rate used for a special item | Check `TaxRateRule.reference` and `reference_id` |
| Raw SQL catalog edit | Links or prices inconsistent | Revert through module services or a remediation workflow |

Recovery: read the configured records and the calculated cart totals side by side, identify which layer produced the number, and change configuration through supported workflows. Never "fix" a total by editing cart or order rows directly.

## Verification and completion criteria

- **Catalog:** a variant exists with its options, and is reachable through category, collection and tag queries.
- **Pricing:** for each region and currency, the Store API returns the intended amount for quantity 1 and for a tier boundary.
- **Visibility:** a product published to channel A is absent from channel B.
- **Promotion:** the discount applies when rules match and does not apply when one rule fails; check both manual code and automatic promotion.
- **Tax:** a cart in the region returns the expected tax lines, and an override applies to the targeted product type.
- **Money:** cart subtotal, discount, tax and total reconcile with the configured values, with one documented rounding policy.
- **Evidence:** record the version, API route, request and observed response. Do not claim a total or rule was verified without the response.

Complete when catalog, price, channel, promotion and tax configuration are each observable through the Store API, the totals reconcile, and every unverified context (currency, region, provider) is listed.

## Related first-party skills

- `medusa` — family entry for versions, architecture and child selection.
- `medusa-order-lifecycle` — cart, checkout, order, fulfillment and returns that consume this configuration.
- `medusa-modules` — when catalog or pricing needs a custom module, link or migration.
- `medusa-workflows` — when configuration changes should run as a workflow with compensation.
- `medusa-api` / `medusa-admin` — when the change is exposed or operated through a route or dashboard.
- `ecommerce`, `ecommerce-catalog` — platform-neutral catalog, variant and pricing invariants.
- `payments` — money model and provider behavior that this catalog feeds.
- `database-modeling`, `postgresql` — schema and query concerns behind the modules.
- `search`, `search-design` — product indexing and relevance when the catalog is searched.

## External recommendations

None apply from `catalog/external-skills.yaml`. The official `medusajs/medusa-agent-skills` repository declares no license and is link-only research; do not copy it. Use the official Medusa documentation.

## Sources

Checked 2026-12-09 against `@medusajs/medusa` 2.23.2 (npm latest); the docs update page lagged at 2.23.1. Official Medusa documentation:

- Product Module: https://docs.medusajs.com/resources/commerce-modules/product
- Pricing Module: https://docs.medusajs.com/resources/commerce-modules/pricing
- Pricing concepts: https://docs.medusajs.com/resources/commerce-modules/pricing/concepts
- Promotion Module: https://docs.medusajs.com/resources/commerce-modules/promotion
- Promotion concepts: https://docs.medusajs.com/resources/commerce-modules/promotion/concepts
- Region Module: https://docs.medusajs.com/resources/commerce-modules/region
- Sales Channel Module: https://docs.medusajs.com/resources/commerce-modules/sales-channel
- Tax Module: https://docs.medusajs.com/resources/commerce-modules/tax
- Tax region: https://docs.medusajs.com/resources/commerce-modules/tax/tax-region
- Tax rates and rules: https://docs.medusajs.com/resources/commerce-modules/tax/tax-rates-and-rules
- Cart concepts (region currency rule): https://docs.medusajs.com/resources/commerce-modules/cart/concepts
- Inventory concepts (stock and reservations): https://docs.medusajs.com/resources/commerce-modules/inventory/concepts
- Store API reference: https://docs.medusajs.com/api/store
- Admin API reference: https://docs.medusajs.com/api/admin

## Reference map

| File | Load when |
|---|---|
| [Catalog](references/catalog.md) | Modeling products, variants, options and organization, and linking them to prices and channels. |
| [Pricing, regions and promotions](references/pricing-regions-promotions.md) | Resolving prices by currency or region, using price lists and rules, and authoring promotions. |
| [Tax](references/tax.md) | Configuring tax regions, default rates, overrides, combinable rates and providers. |
| [Failure modes](references/failure-modes.md) | A product, price, discount or tax result is wrong and needs a cause and recovery. |
| [Sources](references/sources.md) | Confirming a version, model name or documented default. |
