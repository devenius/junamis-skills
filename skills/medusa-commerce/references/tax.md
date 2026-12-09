# Tax

## When to load this reference

Load when configuring tax regions, default rates, overrides, combinable parent rates or tax providers, or when a cart's tax lines are missing or wrong.

## Tax records

| Record | Role |
|---|---|
| `TaxRegion` | Tax settings for a country; may have a parent region |
| `TaxRate` | A percentage rate; each region has a default |
| `TaxRateRule` | Targets a specific record to override the default rate |
| Tax provider | Per-region calculator, Medusa's default or a custom/third-party one |

## How tax resolves

1. The cart's shipping country (or region configuration) selects the tax region.
2. The region's default tax rate applies to taxable items.
3. A `TaxRateRule` with a matching `reference` and `reference_id` selects an overriding rate instead.
4. If the region has a parent and the child rate is `is_combinable: true`, both child and parent rates are returned.
5. The tax provider computes tax lines for line items and shipping methods.
6. The tax total is added to the cart total.

The `TaxRate.rate` is a percentage: `10` means 10%.

### Overrides

A rule identifies its target with:

- `reference`: the table name, for example `product_type`.
- `reference_id`: the ID of that record.

So a 15% rate for Shirts is a tax rate plus a rule whose `reference` is `product_type` and `reference_id` is the Shirt type. If the reference is wrong, the default rate applies silently.

### Combinable rates

Only set `is_combinable: true` when inheritance from the parent region is intended. Otherwise a child region may charge both rates.

## Configuration workflow

1. Confirm the countries the store sells into and the region-to-country mapping.
2. Create a tax region per country (or reuse a shared one where policy allows).
3. Set the default tax rate.
4. Add overriding rates with precise `reference`/`reference_id`.
5. Choose the tax provider; use a custom provider only when it is installed and configured.
6. Test with a cart address in each country.

```ts
const taxService = container.resolve(Modules.TAX)
const taxRegion = await taxService.createTaxRegions({ country_code: "us" })
```

Use module services or workflows; do not write tax tables directly.

## Tax-inclusive pricing

The Pricing Module supports tax-inclusive prices, where the displayed price already contains tax and Medusa derives the tax portion. Whether a store is tax-inclusive is a project and region setting; discover it before comparing prices or totals. Mixing inclusive and exclusive assumptions across catalog and cart is a common source of wrong totals.

## Correctness and operations

- Tax rates change by legislation. Keep effective dates and an audit of who changed what.
- Tax is calculated on the cart/order at the time; historical orders keep their snapshotted tax lines.
- Shipping methods can be taxable; verify both item and shipping tax.
- A tax provider can fail or return no lines; treat that as a failure, not zero tax.
- Do not encode legal advice in the skill. Configure the rates the merchant is responsible for, and defer jurisdiction questions to a tax professional.
- Version-dependent: tax provider interface and rule matching may change between minors.

## Failure modes

| Symptom | Cause | Recovery |
|---|---|---|
| Zero tax | No tax region for the country, or provider failure | Create the region; check provider logs |
| Default rate on a special item | Rule reference/ID mismatch | Fix the rule target |
| Double tax | Child rate combinable unintentionally | Set `is_combinable` correctly |
| Tax differs from invoice | Inclusive/exclusive mismatch | Align pricing and region settings |
| Tax on shipping missing | Shipping method not treated as taxable | Verify provider and configuration |

## Verification

- A cart per country returns the expected tax lines and rate.
- An override applies only to its target record.
- A parent/child region returns the intended combination.
- Tax-inclusive and tax-exclusive stores produce consistent totals for the same tax rate.
- The provider's output is recorded, not assumed.
