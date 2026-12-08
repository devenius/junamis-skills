# Sources

Cost advice is only as good as the billing evidence and the pricing basis behind it. Use the provider's billing documentation for behavior and the project's own export for numbers.

## When to load this reference

Load when you need to choose an authoritative cost source, verify a budget or billing feature, record what was actually opened, or state the confidence and currency of a cost claim.

## Authority order

1. The project's billing export, invoice or cost-management report for its own numbers.
2. The provider's official billing, budget and pricing documentation for feature behavior.
3. The provider's Well-Architected or architecture-framework cost guidance for method.
4. The FinOps Framework for operating-model vocabulary, not for provider mechanics.
5. A third-party cost tool or blog as an untrusted lead; verify access, license and data handling.

Project evidence beats a generic benchmark. A public price list is not a contract, and a dashboard estimate is not an invoice.

## Source map

| Need | Primary source | Boundary |
|---|---|---|
| AWS budgets and actions | AWS Cost Management, AWS Budgets | Verify whether the action notifies or enforces; scope and delay matter. |
| AWS usage detail | AWS Cost and Usage Reports | Line items, resource IDs and tags; data is updated on a provider schedule. |
| AWS anomaly detection | AWS Cost Anomaly Detection | Managed monitors and alert subscriptions; tune for seasonality. |
| AWS commitment | AWS Savings Plans | Term, commitment, coverage and break-even; do not quote a discount as guaranteed. |
| AWS data transfer | AWS data-transfer charge documentation and Cost Optimization Pillar | Model source, destination, zone and region; verify current rates. |
| Azure budgets | Microsoft Cost Management | Budget alerts do not stop resources; data latency and evaluation cadence apply. |
| Azure optimization | Microsoft Cost Management best practices | Advisor and reservation recommendations are inputs, not decisions. |
| Google Cloud budgets | Cloud Billing budgets and alerts | Distinguish alerts-only from spend-cap; scope and automation matter. |
| Google Cloud method | Architecture Framework, cost optimization | Method and tradeoffs, not current prices. |
| Google Cloud network | VPC network pricing | Paths and billing dimensions; do not copy rates. |
| Kubernetes capacity | Kubernetes resource management | Requests, limits and scheduling; confirm the cluster version. |
| Operating model | FinOps Framework | Vocabulary and phases; not a provider manual. |

## Evidence rules

- Record the billing account, period, currency, pricing basis and extraction date.
- State whether the data is estimated, adjusted, final or forecast.
- Reconcile the cost tool to the invoice or export before calling it a baseline.
- Do not compare partial months, different currencies or different discount treatments.
- Do not quote a price, discount, quota or limit from memory. Verify the current provider page and region.
- Do not present a proposed or modeled saving as realized. Post-change billing evidence is required.
- Treat billing exports and cost reports as sensitive; they reveal accounts, usage and sometimes tenant detail.

## What not to cite

- A public price page as a negotiated contract.
- A third-party calculator as the provider's final bill.
- A dashboard screenshot without period, scope and currency.
- A vendor blog for an exact budget behavior when the product documentation exists.
- An external cost skill, script or policy bundle as bundled content; this library does not bundle third-party cost tooling.

## Discovery

Record:

```text
Billing scope:   <account / subscription / project / payer>
Period:          <start-end; complete or partial>
Currency:        <currency; conversion basis>
Pricing basis:   <on-demand / amortized / negotiated / credits>
Source:          <export / invoice / cost explorer / third-party tool>
Extraction date: <date>
Data status:     <estimated / adjusted / final / forecast>
Tag coverage:    <tagged %; untagged bucket; shared rule>
Owner:           <budget owner and decision maker>
```

## Dated register

| Source | URL | Accessed |
|---|---|---|
| AWS Budgets | https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html | 2026-12-08 |
| AWS Cost Anomaly Detection | https://docs.aws.amazon.com/cost-management/latest/userguide/getting-started-ad.html | 2026-12-08 |
| AWS Cost and Usage Reports | https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html | 2026-12-08 |
| AWS data transfer charges | https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html | 2026-12-08 |
| AWS Cost Optimization Pillar | https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/ | 2026-12-08 |
| AWS Savings Plans | https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html | 2026-12-08 |
| Azure Cost Management budgets | https://learn.microsoft.com/azure/cost-management-billing/costs/tutorial-acm-create-budgets | 2026-12-08 |
| Azure cost optimization best practices | https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/cost-mgt-best-practices | 2026-12-08 |
| Google Cloud budgets and alerts | https://cloud.google.com/billing/docs/how-to/budgets | 2026-12-08 |
| Google Cloud cost optimization pillar | https://cloud.google.com/architecture/framework/cost-optimization | 2026-12-08 |
| Google Cloud VPC network pricing | https://cloud.google.com/vpc/network-pricing | 2026-12-08 |
| Kubernetes resource management | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ | 2026-12-08 |
| Kubernetes resource quotas | https://kubernetes.io/docs/concepts/policy/resource-quotas/ | 2026-12-08 |
| FinOps Framework | https://www.finops.org/framework/ | 2026-12-08 |
| Amazon S3 lifecycle management | https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html | 2026-12-08 |
| Amazon S3 storage classes | https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html | 2026-12-08 |

## Sources

- The dated register above is the source of record for this revision; every entry was opened on 2026-12-08.
- AWS, Microsoft Azure, Google Cloud, Kubernetes, the FinOps Foundation and Amazon S3 were opened as primary references for billing behavior, cost method, capacity and storage lifecycle.
- Prices, discounts, quotas and billing features change by provider, region and date. Re-check the current page before a price or feature claim.
- No billing query, cost report, price calculation or saving was executed for this revision.
