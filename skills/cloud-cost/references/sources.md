# Sources

A dated register of the primary provider and FinOps pages used to build this skill. It is a re-check list, not a price list.

## When to load this reference

Load when you need the authoritative page for a provider billing, quota, budget, egress, storage or commitment claim; when a statement in this skill conflicts with the provider's current documentation; or when recording provenance for a cost review.

## How to use this register

- Prefer the provider page over this skill for any versionless behavior: meters, export schema, quota defaults, budget enforcement, tier names and commitment rules.
- Record the page title, URL, access date and the account type or region you checked. The same page can describe different behavior for enterprise agreements, resellers or new accounts.
- Treat a vendor savings claim as marketing, not as an estimate for this account. Do not repeat a percentage without the contract and usage calculation behind it.
- Re-check the page when the account, region, contract, provider product name or billing export changes.
- If a page is unavailable, say so and mark the dependent claim unverified. Do not substitute a blog, forum post or memory for the primary page.

## AWS

| Topic | Page | Use |
|---|---|---|
| Cost and usage data | https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html | Export content, line items, report timeline and columns |
| Data transfer | https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html | Within-region, cross-region, internet, Direct Connect, CloudFront and acceleration paths |
| Budgets | https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html | Cost, usage, reservation and Savings Plan tracking; notifications and actions |
| Savings Plans | https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html | Commitment shape, term, eligibility and plan types |
| Service Quotas | https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html | Quota viewing, management and request model |
| Object lifecycle | https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html | Transition, expiration, billing timing and cost caveats |
| Storage classes | https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html | Class behavior, durability, availability and access pattern |

## Microsoft Azure

| Topic | Page | Use |
|---|---|---|
| Budgets | https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets | Budget scope, thresholds, alerts and action groups |
| Reservations | https://learn.microsoft.com/en-us/azure/cost-management-billing/reservations/save-compute-costs-reservations | Term, scope, exchange and cancellation concepts |
| Quotas | https://learn.microsoft.com/en-us/azure/quotas/quotas-overview | Quota types, scope and request flow |
| Blob access tiers | https://learn.microsoft.com/en-us/azure/storage/blobs/access-tiers-overview | Tier behavior, early deletion and rehydration |

## Google Cloud

| Topic | Page | Use |
|---|---|---|
| Budgets and alerts | https://cloud.google.com/billing/docs/how-to/budgets | Alerts-only budgets, forecast thresholds, scopes, Pub/Sub and spend-cap boundary |
| Committed use discounts | https://cloud.google.com/docs/cuds | Resource-based and spend-based commitments, term and credit model |
| Cloud Quotas | https://cloud.google.com/docs/quotas/overview | Quota model, scope and adjustment |
| Network pricing | https://cloud.google.com/vpc/network-pricing | Intra-zone, intra-region, inter-region and internet paths |
| Storage classes | https://cloud.google.com/storage/docs/storage-classes | Class behavior, minimum duration and retrieval model |

## Cross-provider

| Topic | Page | Use |
|---|---|---|
| FinOps Framework | https://www.finops.org/framework/ | Vocabulary for practice, personas, phases and capabilities; not a pricing source |

## Version and date boundary

- All pages above were opened 2026-12-08.
- Billing products, quota defaults, export schemas and commitment terms are versionless and change without a language-version anchor. Re-check them for the detected account and region.
- Terraform 1.17.3 and OpenTofu 1.13.11 are orientation anchors for the repository, not evidence about any cloud bill.
- No billing query, report generation, price calculation, budget change or commitment purchase was executed for this revision.

## Sources

Opened 2026-12-08.

- AWS, *What are AWS Cost and Usage Reports?*: https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html
- AWS, *Understanding data transfer charges*: https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html
- AWS, *Managing your costs with AWS Budgets*: https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html
- AWS, *What are Savings Plans?*: https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html
- AWS, *What is Service Quotas?*: https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html
- AWS, *Managing the lifecycle of objects*: https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html
- AWS, *Understanding and managing Amazon S3 storage classes*: https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html
- Microsoft, *Tutorial: Create and manage budgets*: https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-acm-create-budgets
- Microsoft, *What are Azure Reservations?*: https://learn.microsoft.com/en-us/azure/cost-management-billing/reservations/save-compute-costs-reservations
- Microsoft, *Quotas overview*: https://learn.microsoft.com/en-us/azure/quotas/quotas-overview
- Microsoft, *Access tiers for blob data*: https://learn.microsoft.com/en-us/azure/storage/blobs/access-tiers-overview
- Google Cloud, *Budgets and budget alerts*: https://cloud.google.com/billing/docs/how-to/budgets
- Google Cloud, *Committed use discounts*: https://cloud.google.com/docs/cuds
- Google Cloud, *Cloud Quotas overview*: https://cloud.google.com/docs/quotas/overview
- Google Cloud, *Network pricing*: https://cloud.google.com/vpc/network-pricing
- Google Cloud, *Storage classes*: https://cloud.google.com/storage/docs/storage-classes
- FinOps Foundation, *FinOps Framework*: https://www.finops.org/framework/
