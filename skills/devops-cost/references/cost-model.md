# Cost model

A cost model is a set of explicit choices: period, currency, pricing basis, allocation rule and unit. Without them, two people can quote different "monthly costs" for the same system and both be wrong.

## When to load this reference

Load when establishing a baseline, attributing spend, defining unit economics, forecasting, reconciling a cost tool to an invoice, or stating confidence in a saving.

## Baseline record

| Field | Why it matters |
|---|---|
| Billing account, subscription or project | Defines the scope; a shared payer account hides the real owner. |
| Period and completeness | A partial month cannot be compared with a full month. State the last finalized day. |
| Currency and exchange treatment | Mixing currencies creates a false delta. |
| Pricing basis | On-demand, negotiated, amortized, blended, unblended, credits, discounts, tax. |
| Total and top drivers | The number and its composition, not only the headline. |
| Unit metric and denominator | Request, tenant, build, environment, GB, active user; same period as the numerator. |
| Tag or label coverage | The share of spend that can be attributed, and the untagged bucket. |
| Forecast and prior period | Context for variance; a rise can be growth rather than waste. |
| One-time items | Migration, backfill, rehydration, dual-running, annual fees. |
| Data status | Estimated, adjusted, final or forecast; source and extraction date. |

## Normalization

| Mismatch | Symptom | Fix |
|---|---|---|
| Partial versus full period | "Spend fell" near month end | Compare complete periods or the same number of days, and say which. |
| Currency | A delta appears after a currency switch | Convert at a stated rate and date, or compare in the billing currency. |
| Amortized versus unblended | Commitment upfront payments distort one view | Use one basis consistently; show the upfront or recurring treatment. |
| Credits and discounts | The bill falls without a usage change | Separate gross usage, credits, discounts and tax. |
| One-time migration | A spike looks like run-rate | Show one-time and recurring separately. |
| Region or service price change | Unit price moves with stable usage | Check the price sheet or billing adjustment before changing engineering. |
| Mixed tag and account views | Different totals for the same service | Reconcile scope and allocation rules before comparing. |

## Attribution

| Cost | Allocation | Evidence |
|---|---|---|
| Directly tagged resource | Charge to the tag owner | Resource ID, tag or label, usage meter |
| Account or subscription | Charge to the account owner | Billing account hierarchy |
| Shared platform | Driver-based split: usage, request count, GB, seat or equal share | Documented rule and owner agreement |
| Shared network | Traffic volume or connection count, if measurable | Flow logs or usage meters |
| Untagged | Explicit bucket; do not distribute silently | Tag coverage percentage and gap owner |
| Commitment or discount | Allocate by coverage or benefit received | Commitment report and covered usage |

Rules:

- Tag activation and data latency vary by provider. A tag added today may not appear in historical cost allocation.
- Showback informs; chargeback transfers budget. State which one the organization uses and whether the allocation is enforceable.
- A tag value that is missing, misspelled or applied after the fact is an attribution gap, not zero cost.
- Do not claim per-service savings when a large share of spend is untagged or shared without a rule.

## Unit economics

| Unit | Formula | Use | Pitfall |
|---|---|---|---|
| Cost per request | attributable cost / requests in period | API or serverless efficiency | Excludes idle minimums and shared platform cost |
| Cost per tenant | attributable cost / active tenants | SaaS unit margin | Averages hide large or abusive tenants |
| Cost per build | build and artifact cost / builds | CI efficiency | Ignores developer time and queue delay |
| Cost per environment | environment cost / active hours | Preview and staging cleanup | A short-lived environment distorts a monthly rate |
| Cost per GB stored | storage and request cost / GB-months | Storage class and lifecycle | Omits retrieval and early-deletion charges |
| Cost per GB transferred | data-transfer cost / GB | Egress and CDN decisions | Omits NAT, load balancer and cross-zone processing |
| Cost per active user | attributable cost / active users | Product economics | Definition of "active" changes the result |

A unit cost is only comparable when the scope, period, currency and allocation rule match. State excluded cost explicitly; an "infrastructure-only" unit cost is not a full unit margin.

## Forecast

1. Start from the observed run-rate for a complete period.
2. Separate fixed, variable and one-time cost.
3. Apply a stated growth or traffic assumption to the variable component only.
4. Add known step changes: new environment, commitment expiry, retention change, migration.
5. Show a low, expected and high case, and name the assumption that moves the result most.
6. State confidence: measured, modeled from a short period, or unknown.
7. Check quota limits and scaling ceilings; a forecast above quota is a capacity request, not a cost plan.
8. Re-check after the change against actual billing; a forecast is not a result.

Sensitivity beats a single number. If a modest traffic change moves the answer more than the proposed saving, the saving is not the main driver.

## Reconciliation checklist

- Total equals the sum of line items for the selected scope.
- The cost tool matches the invoice or export within a stated tolerance, or the gap is explained (credits, tax, late data, unallocated).
- Tagged + untagged + shared = total.
- The denominator and numerator cover the same period and scope.
- One-time cost is separated from run-rate.
- The data status and extraction date are recorded.
- Every assumption is visible to the budget owner.

## Reporting template

```text
Scope:        <billing account / subscription / project>
Period:       <start-end; complete or partial>
Currency:     <currency; conversion basis if any>
Pricing:      <on-demand / amortized / negotiated / credits>
Baseline:     <total; top three drivers>
Unit:         <cost per request/tenant/GB; denominator and period>
Coverage:     <tagged %, untagged bucket, shared rule>
Options:      <mechanism; expected delta range; one-time; risk; reversibility; owner>
Floor:        <SLO, backup, retention, audit and failover constraints>
Confidence:   <measured / modeled / unknown; what would improve it>
Decision:     <owner; observation window; stop condition>
```

## Sources

- AWS, Cost and Usage Reports: https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html — accessed 2026-12-08.
- AWS, Cost Optimization Pillar: https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/ — accessed 2026-12-08.
- Microsoft, How to optimize cloud investment with Cost Management: https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/cost-mgt-best-practices — accessed 2026-12-08.
- Google Cloud, Cost optimization pillar: https://cloud.google.com/architecture/framework/cost-optimization — accessed 2026-12-08.
- FinOps Foundation, FinOps Framework: https://www.finops.org/framework/ — accessed 2026-12-08.
