# Billing model

A bill is a set of rated usage records, not a single number. The task is to find which meter moved, why it moved, and which adjustment changed the amount payable.

## When to load this reference

Load when reading a cost export or invoice, reconciling a cost tool to the bill, decomposing a variance into usage and price, or explaining credits, amortization, commitment coverage and tag attribution. Load it before quoting any per-service or per-team cost.

## Evidence hierarchy

| Rank | Evidence | Strength | Limitation |
|---|---|---|---|
| 1 | Rated usage export with meter or line-item detail | Reproducible, queryable, joinable to tags | Can lag, be restated, and require schema knowledge |
| 2 | Provider cost explorer or cost analysis view | Fast, grouped, forecast included | Aggregates away meter detail; filter choices change the answer |
| 3 | Invoice | Authoritative amount payable | Summarized; may include tax, marketplace, support and adjustments not in the usage view |
| 4 | Dashboard or third-party tool | Convenient | Unknown normalization; reconcile before trusting |
| 5 | A single monthly total | Useful only as a cross-check | Cannot attribute or explain |

Start at the highest available rank. If only a total exists, treat attribution as unknown and say so.

## Provider evidence model

| Concept | AWS | Azure | Google Cloud |
|---|---|---|---|
| Usage record | Line item in a Cost and Usage Report | Cost record grouped by meter | Cost record grouped by SKU |
| Meter identity | Usage type plus operation and region | Meter ID and meter subcategory | SKU ID and service |
| Quantity | Usage amount with a unit | Quantity with a unit of measure | Usage amount with a usage unit |
| Rated cost | Unblended cost; blended cost for account-level view | Actual cost; amortized cost for reservation and savings-plan purchase allocation | Cost before credits; cost after credits |
| Commitment effect | Savings Plan or Reservation coverage and effective cost | Reservation and savings-plan coverage; amortized view | Committed use discount credits; resource-based or spend-based |
| Credit effect | Credit line items and discount line items | Credits and adjustments at the billing scope | Promotional, free-tier, sustained-use and commitment credits |
| Attribution key | Account, cost category, resource tag, cost allocation tag | Subscription, resource group, tag, meter | Project, folder, label, SKU |
| Scope model | Payer account and linked accounts, organization units | Billing account, enrollment, subscription, management group | Billing account, organization, folder, project |

These are conceptual mappings. Export schemas, column names and adjustment rules change; read the schema shipped with the detected export rather than assuming a field.

## Variance decomposition

Use this order so a price change is not mistaken for a usage change:

1. **Total delta.** New period minus comparison period, in one currency and one pricing basis.
2. **Volume effect.** Change in quantity at the old unit rate.
3. **Rate effect.** Change in unit rate at the new quantity.
4. **Mix effect.** Change in the share of expensive meters, regions or tiers.
5. **Adjustment effect.** Credits, discounts, private pricing, commitment coverage, amortization, tax, marketplace and support.
6. **One-time effect.** Migration, backfill, rehydration, dual running or data transfer during a move.
7. **Residual.** Anything not explained. State it; do not hide it in the largest bucket.

```text
delta = volume effect + rate effect + mix effect + adjustment effect + one-time effect + residual
```

A dashboard that cannot separate these effects is a starting point, not an explanation.

## Pricing basis

| Basis | What it answers | Trap |
|---|---|---|
| Unblended or actual | What was charged at list or negotiated rates before some allocations | Commitment purchases appear when bought, not when consumed |
| Blended | Average rate across accounts or usage | Hides which account or meter caused the change |
| Amortized | Commitment cost spread across the covered usage | Does not match cash flow or the invoice |
| Cost after credits | What the account effectively bears | Credits can expire or be one-time |
| List estimate | What a design would cost at public rates | Ignores contract, region, tier and commitment |

Choose the basis that matches the decision and write it down. Never compare an amortized figure with an unblended figure, or a cost-after-credits total with a list estimate.

## Attribution and tag activation

- A tag or label on a resource is not automatically a billing dimension. Cost allocation tags and labels must be activated or enabled at the billing scope; verify which ones are live.
- Tag coverage has three states: tagged and activated, tagged but not activated, and untagged. Report each separately.
- Shared cost — network, identity, observability, support, control planes, shared data — needs a written driver-based rule. Do not assign it arbitrarily and call the result per-service.
- Historical cost cannot be re-attributed by adding a tag today. Backfill only where the export preserves the key; otherwise state the start date of attribution.
- Accounts, subscriptions, projects and folders are often more reliable attribution boundaries than tags. Use hierarchy first, tags second.

## Data quality checks

- Period is complete and timezone-aligned; a partial month is labeled.
- Currency is single and matches the invoice; foreign-currency resources are not silently mixed.
- Estimated versus final status is recorded, with the export generation time.
- Credits, refunds, adjustments and tax are either included deliberately or excluded explicitly.
- The sum of grouped records equals the total within a stated tolerance, or the remainder is listed.
- The comparison period has the same number of days and the same known events, or the difference is normalized.
- No price, discount or exchange rate is inferred from memory; use the provider's current price or contract source.

## Reporting template

| Field | Example content |
|---|---|
| Scope | Payer account, subscription or billing account; linked accounts or projects included |
| Period | Start and end date; complete or partial; data generated at |
| Basis | Unblended, amortized or after credits; currency; tax treatment |
| Total | Reported total and reconciled export total, with tolerance |
| Top meters | Meter or SKU, quantity, unit rate, delta, share of total |
| Attribution | Tagged and activated, tagged not activated, untagged, shared |
| Adjustments | Credits, discounts, commitments, one-time items |
| Confidence | High, medium or low, with the reason and the missing evidence |
| Next evidence | The export, contract term or owner decision needed to close the gap |

## Sources

Opened 2026-12-08.

- AWS, *What are AWS Cost and Usage Reports?*: https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html
- AWS, *Understanding data transfer charges*: https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html
- AWS, *Managing your costs with AWS Budgets*: https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html
- Microsoft, *Tutorial: Create and manage budgets*: https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets
- Google Cloud, *Budgets and budget alerts*: https://cloud.google.com/billing/docs/how-to/budgets
- FinOps Foundation, *FinOps Framework*: https://www.finops.org/framework/

These pages describe the concepts above at a point in time. Export schemas and billing rules are versionless and change; verify the schema and account type in use.
