# Commerce failure modes

## When to load this reference

Load when a product, price, promotion or tax result is wrong and you need a cause, a recovery and a test that prevents recurrence.

## Triage by layer

Start from the observed number and walk backward:

1. **What did the Store API return?** Product listed, variant present, price, discount, tax, total.
2. **Which layer produced it?** Catalog visibility, price selection, promotion rule, tax resolution, or cart calculation.
3. **What is configured?** Read the records through module services; do not assume the admin display equals the effective rule.
4. **What changed?** Region, price list dates, promotion budget, tax rate, channel link.

## Catalog and visibility

| Failure | Symptom | Recovery |
|---|---|---|
| Product not linked to channel | 404 or absent from list | Link product to the sales channel |
| Stock location not linked to channel | Cannot add to cart or no availability | Link the location |
| Variant without option values | Invalid variant | Recreate with complete options |
| Unpublished status | Admin sees it, storefront does not | Publish |
| Deleted product referenced by orders | Broken historical display | Archive instead of delete; repair from snapshots |

## Pricing

| Failure | Symptom | Recovery |
|---|---|---|
| Missing currency price | Zero price or add-to-cart failure | Add a price for the region currency |
| Region rule mistaken for currency | Wrong amount in one region | Inspect `PriceRule`; keep currency and region layers distinct |
| Price list expired | Unexpected base price | Check `start_date`/`end_date` and conditions |
| Tier boundary error | Wrong unit price at a quantity | Fix `min_quantity`/`max_quantity` |
| Major/minor unit mix | Off by 100 | Establish one convention and convert at the boundary |
| Cart currency mismatch | Cart creation throws (since 2.21.0) | Align cart and region currency |

## Promotions

| Failure | Symptom | Recovery |
|---|---|---|
| Unsupported rule attribute | Automatic promotion silently ignored | Use a documented attribute with the right prefix |
| Wrong target scope | Item discount on shipping or vice versa | Match `target_type` to the rule |
| Missing cart attribute | Rule unsatisfied (except `ne`) | Populate the cart context or change the rule |
| Budget or `limit` exhausted | Promotion stops without a visible error | Inspect campaign budget and promotion limit |
| Conflicting promotions | Total not as expected | Evaluate each promotion and the allocation order |
| Client-supplied code abuse | Unlimited reuse | Enforce limits and rate-limit code attempts |

## Tax

| Failure | Symptom | Recovery |
|---|---|---|
| No tax region | Zero tax | Create the region for the country |
| Wrong override reference | Default rate used | Correct `reference`/`reference_id` |
| Unintended combinable rate | Double tax | Clear `is_combinable` |
| Provider error masked | Zero tax instead of failure | Treat missing lines as an error and alert |
| Inclusive/exclusive mismatch | Totals disagree with invoices | Align the setting and recompute |

## Cross-cutting

| Failure | Symptom | Recovery |
|---|---|---|
| Raw SQL on core tables | Links, prices or versions inconsistent | Repair through services or a remediation workflow |
| Direct total edit | Summary disagrees with transactions | Do not edit; reconcile and re-run the workflow |
| Client-trusted price | Tampering | Recompute server-side |
| No audit of admin changes | Cannot explain a price or rate | Enable audit logging and require reasons |

## Reporting

State the layer, the observed and expected values, the records inspected, the change made and the test that now covers it. Report `unverified` when the effective rule could not be read, and `blocked` when a provider or database is unavailable. Never present a guessed cause as confirmed.
