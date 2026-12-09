# Pricing, regions and promotions

## When to load this reference

Load when configuring prices per currency or region, using price lists or rules, setting up regions and sales channels, or authoring and debugging promotions.

## Pricing data model

| Record | Role |
|---|---|
| `PriceSet` | Collection of prices linked to a resource such as a variant |
| `Price` | One amount with `currency_code`, optional quantity bounds and rule values |
| `PriceList` | Group of overriding prices active under conditions and an optional date range |
| `PriceRule` | Context rule on a price, for example `region_id` equals `reg_123` |

The Pricing Module documentation describes `Price.amount` in **major units** (for example `20` for `$20.00`). Confirm the unit convention used by the project before doing arithmetic, and never mix major and minor units in one calculation.

### Precedence

1. The price set provides baseline prices per currency.
2. Price rules narrow selection by context: region, quantity tier, custom rule values.
3. A price list overrides when its conditions and `start_date`/`end_date` are satisfied.
4. The cart's region supplies the currency and tax context.
5. The cart calculation chooses the best matching price and then applies promotion and tax adjustments.

A region-specific price is a **rule on a currency price**, not a new currency. If a variant has a USD price and an EUR price, that is multi-currency; if it has two USD prices, one ruled to a region, that is regional pricing.

### Tiered prices

Use `min_quantity` and `max_quantity` on the price to express volume tiers. Test the boundary quantities (for example 4 and 5 when the tier ends at 4) because off-by-one at a boundary is a common defect.

## Regions and currencies

- A region has a `currency_code`, member countries, payment providers and tax settings.
- A cart's currency is derived from its region. Since **v2.21.0**, passing a `currency_code` that does not match the region is rejected.
- Multiple regions can share a currency but differ in countries, tax and providers.
- Supported currencies come from the Currency Module; do not assume every ISO code is enabled.
- Changing a region's currency affects open carts; schedule and communicate it.

## Sales channels

- Products are published per channel, and carts are scoped to a channel.
- Stock locations are linked to channels so availability matches what can ship.
- A product that exists but is not linked to the channel is invisible to that storefront.
- Since v2.23.2, publishable-key sales-channel enforcement on cart updates was tightened; verify channel ownership of the cart.

## Promotions

| Concept | Meaning |
|---|---|
| `Promotion` | Discount with a `standard` or `buyget` type, code, status and optional `limit` |
| `ApplicationMethod` | `percentage` or `fixed`, target `items`, `shipping_methods` or `order`, allocation and value |
| `PromotionRule` / `PromotionRuleValue` | Attribute, operator and one or more values |
| `Campaign` | Groups promotions with shared start/end dates and budgets |

### Rule attributes (verified)

| Scope | Where | Attributes |
|---|---|---|
| Cart | Promotion rules | `customer.groups.id`, `region.id`, `shipping_address.country_code`, `sales_channel_id`, `currency_code`, computed totals with numeric operators |
| Items | Application method `target_rules`/`buy_rules`, `target_type: items` | `items.product.id`, `items.product.categories.id`, `items.product.collection_id`, `items.product.type_id`, `items.product.tags.id` |
| Shipping | Application method rules, `target_type: shipping_methods` | `shipping_methods.shipping_option.shipping_option_type_id` |

Important behavior: an **unrecognized attribute on an automatic promotion filters the promotion out silently**, leaving a zero discount without an error. Manual code application may surface a different failure, so test both.

Other verified behaviors:

- A missing cart attribute makes a rule unsatisfied, except for the `ne` operator.
- Numeric operators (`gte`, `lte`, `gt`, `lt`) allow minimum-spend rules on totals; these are not exposed in the admin UI.
- Budgets and `limit` (since v2.12.0) can silently exhaust a promotion.
- Promotion totals are computed within one pass; a rule on a total does not see discounts from another promotion in the same computation.

## Verification

- For each region/currency: variant price at quantity 1 and at a tier boundary.
- Price list active and expired: the override applies only in the window.
- Region-specific rule: the price differs only in that region.
- Promotion: applies when all rules match; each single failing rule prevents it.
- Budget and limit: the promotion stops at the configured bound.
- Cart currency equals region currency.
- Product visible only in its sales channel.
