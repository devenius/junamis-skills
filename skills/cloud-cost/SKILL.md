---
name: cloud-cost
description: "Read provider billing evidence and turn it into defensible cloud cost constraints: meters, line items, quotas, budgets and alerts, forecasts, egress paths, storage lifecycle and commitment coverage. Use for provider-specific bill analysis, budget and quota design, or commitment review. Cross-provider cost method stays in devops-cost; this skill is read-only and the owner changes budgets, resources and commitments."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloud
  category: infrastructure-devops
  kind: capability
---

# Cloud cost

## Purpose and activation

Outcome: a provider-grounded cost statement that names the billing account, period, currency and pricing basis; maps spend to the provider's actual billing units, meters, SKUs or line items; separates usage, price, discount and credit effects; and states the quota, budget, forecast, egress, storage and commitment constraints that any decision must respect. The cross-provider method — baseline, attribution model, unit economics, reduction ranking and reliability floor — belongs to `devops-cost`. This skill supplies the provider evidence and the provider-specific mechanics that method needs.

Activate this skill when:

- A provider bill or cost export must be explained at meter, SKU or line-item level, including credits, amortization and commitment coverage.
- You must design or review budgets, budget alerts, forecast thresholds or anomaly detection for AWS, Azure or Google Cloud.
- A quota is being confused with a spending cap, or a limit must be checked before a scaling or capacity decision.
- Egress, NAT, cross-zone, cross-region, peering, CDN or private-endpoint charges need a path model.
- Storage class, lifecycle, versioning, snapshot or minimum-duration charges are the cost concern.
- A Savings Plan, Reservation or committed use discount is proposed, renewed or expiring.
- A provider-native guardrail — organization policy, budget action, tagging policy or quota — is being selected.

## When not to use

- **The decision method.** Use `devops-cost` for baselines, attribution rules, unit economics, reduction options, reliability floor and savings proposals. Do not restate that procedure here; add provider evidence to it.
- **Changing anything.** This skill never edits a budget, purchases or exchanges a commitment, requests a quota increase, changes a storage class, deletes a resource, or applies infrastructure. The user or billing owner executes.
- **Architecture and service selection.** Use `cloud-architecture` for compute, storage, database and network choice; `cloud-reliability` for redundancy, backup and DR; `cloud-security` for IAM, encryption and audit controls.
- **Kubernetes workload rightsizing.** Use `kubernetes-operations` for requests, limits, HPA and namespace quotas; this skill supplies provider billing context only.
- **Procurement, private pricing, contracts, tax or statutory reporting.** Hand to finance and the account team; a bill is evidence, not a contract interpretation.
- **An active incident or suspected fraud.** Use `security` and `reliability-incident-response` first; contain before optimizing.
- **A promise of a percentage saving.** Do not quote a discount, price or realized saving that was not measured for this account and period.

## Project discovery

Provider billing constructs change continuously and differ by account type, region and contract. Record what you inspected, from which console or export, and on what date. Terraform 1.17.3 and OpenTofu 1.13.11 are orientation anchors only; they do not describe cloud billing behavior.

| Area | What to establish |
|---|---|
| Provider and account | AWS account or Organizations payer, Azure subscription and billing scope, Google Cloud billing account and projects; reseller or partner layer. |
| Contract | On-demand, enterprise agreement, committed contract, private pricing, credits, free tier, support plan and tax treatment. |
| Billing data | Cost Explorer or Cost Management view, Cost and Usage Report, billing export to BigQuery or storage, invoice, and the date each was produced. |
| Period and basis | Billing period, currency, estimated versus final, blended or unblended, amortized or actual, and whether the month is complete. |
| Meters | AWS line items and usage types, Azure meter IDs and quantities, Google Cloud SKUs and usage units; which meter drives the variance. |
| Attribution | Account, subscription, project, folder, resource group, service, environment and tag or label keys; which tags are activated for cost allocation. |
| Quotas | Service quotas by region, adjustable versus fixed, current usage, requested increases and whether the limit blocks scaling. |
| Budgets | Existing budget scopes, amounts, thresholds, recipients, actions and whether the provider enforces a stop. |
| Forecast | Provider forecast method and horizon, known launches, seasonality and one-time spend. |
| Egress | Internet, cross-zone, cross-region, peering, transit, NAT, load balancer, CDN, private endpoint, Direct Connect or Interconnect. |
| Storage | Classes or tiers, lifecycle rules, versioning, snapshots, replication, retrieval fees and minimum storage duration. |
| Commitments | Instrument, term, scope, coverage, utilization, expiry, exchange or cancellation rules and existing overlap. |
| Guardrails | Organization SCP, Azure Policy, Google Cloud organization policy, tag-on-create, budget action and quota policy. |

If the export is missing, partial or in another currency, state the gap and label every number as reported or estimated. A console total is not a meter-level explanation.

## Workflow

1. **Freeze the evidence.** Record provider, billing scope, period, currency, pricing basis, export or report name, generation time and whether the data is estimated or final. Never present a query as executed if it was not.
2. **Reconcile the total.** Compare the cost tool, export and invoice. Explain credits, discounts, amortization, tax, marketplace or support lines and any residual difference. Do not compare a partial month with a complete one.
3. **Map spend to meters.** Identify the top meters or line items and split each into quantity and unit price. Separate a usage change from a price, discount, credit or commitment-coverage change before proposing engineering work.
4. **Apply the cross-provider method.** Hand baseline, attribution confidence, unit metric and reduction ranking to `devops-cost`; return with provider-specific meter evidence and constraints. Do not rebuild the whole cost model here.
5. **Model egress by path.** Name source, destination, zone, region and network product for each significant transfer. Include NAT processing, cross-zone replication, CDN fill, private endpoints and internet egress. Compare the new path with the old over the same volume.
6. **Review storage lifecycle.** Map each class or tier to access pattern, retrieval need, minimum duration, transition request cost and deletion or legal-hold constraint. Check versioning, noncurrent versions, snapshots and replicas.
7. **Check quotas and capacity.** Distinguish a quota from a budget. Record current usage, the limit, whether it is adjustable, the request path and the lead time. A quota increase adds capacity; it does not authorize spend.
8. **Design budget and forecast guardrails.** Set scope, amount basis, period, actual and forecast thresholds, recipient, owner and action. State whether the mechanism notifies or enforces. Verify provider behavior at the chosen scope.
9. **Evaluate commitments.** Require stable usage across a full period, coverage and utilization of existing instruments, break-even over the term, growth sensitivity and exit rules. A commitment is a financial instrument, not a fix for waste.
10. **Stop and report.** Return the evidence, meter findings, constraints, options and unverified items. The billing owner changes budgets, quotas and commitments; the platform owner changes resources.

### Billing model by provider

| Provider | Primary billing evidence | Unit and adjustment concepts to verify |
|---|---|---|
| AWS | Cost and Usage Report, Cost Explorer, Budgets, invoice | Line item type, usage type, operation, blended and unblended cost, amortized cost, credits, Savings Plan effective cost and reservation coverage. |
| Azure | Cost Management exports and views, invoices, budgets | Meter, meter ID, quantity, actual and amortized cost, reservation and savings-plan coverage, EA or MCA scope, credits. |
| Google Cloud | Cloud Billing reports and exports, budgets, invoice | SKU, usage unit, cost before and after credits, committed use discount credits, sustained use, labels and project or folder scope. |

These are evidence models, not price lists. Read the provider's current export schema before naming a column or field.

### Budget, quota and enforcement

| Mechanism | What it does | What it does not do |
|---|---|---|
| Budget alert | Compares actual or forecast spend with a threshold and notifies | Stop resources or guarantee a cap, unless paired with an enforcing action |
| Budget action | Runs a configured action when a threshold is met | Apply universally; verify the supported action and scope, and test it |
| Service quota | Caps a resource dimension or count in a region or project | Limit spend; a higher quota can increase it |
| Organization policy | Denies or constrains resource configuration | Predict the bill; an allowed resource can still be expensive |
| Resource tag policy | Requires or normalizes attribution metadata | Allocate cost until the tag is activated in billing |

## Correctness, security and operations

**Correctness**

- One period, one currency and one pricing basis per comparison. State the treatment of credits, discounts, amortization and tax.
- A blended rate hides mix changes; an amortized view hides cash timing. Use the view that answers the question and say which one it is.
- Billing data lags usage and can be restated. Record the generation time and avoid treating an in-month estimate as final.
- Meter totals must sum to the reported total, or the unexplained remainder must be named.
- Do not infer a price from a previous month. Prices, regions, tiers and discount eligibility change.

**Security and access**

- Billing exports reveal account structure, usage, and sometimes tenant or customer identifiers. Treat them as sensitive and restrict access.
- Cost and billing roles can expose payment and contract data. Request the minimum read scope and do not copy exports into a public location.
- Do not disable audit logging, shorten retention, remove encryption or widen access to hit a budget. Escalate the conflict to the control owner.
- A commitment purchase, marketplace subscription or private offer is a commercial commitment. Require the accountable finance owner.

**Operations and enforcement**

- Name who receives each alert and what they do. An alert with no owner is a notification, not a guardrail.
- Verify enforcement in the provider's current documentation: Google Cloud alerts-only budgets do not cap spend and spend caps apply only to supported services on a project; Azure budget alerts do not stop resources; AWS Budgets actions must be configured and tested.
- Test a deny policy or budget action in a non-production scope first. An untested hard stop can block delivery without reducing the bill.
- Review forecast, coverage and quota headroom on a cadence, and re-baseline after a known step change.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Budget mistaken for a cap | Spend continues after the threshold | State the actual enforcement behavior; add a policy or quota if a hard stop is required. |
| Quota treated as cost control | A higher quota raises spend or a low quota blocks scaling | Separate capacity from budget; size the quota from demand and the budget from the run-rate. |
| Blended versus unblended mismatch | A saving appears or disappears between views | Normalize the pricing basis and recompute; state which view is authoritative. |
| Credit or discount misread | Bill falls without a usage change | Check credits, private pricing, commitment coverage and amortization before proposing work. |
| Egress path omitted | Cost rises after a network change | Map the full path including NAT, cross-zone, CDN and endpoints; revert if the new path is worse. |
| Lifecycle transition cost | Storage bill rises after tiering | Account for transition requests, minimum duration and early deletion; verify access pattern first. |
| Commitment trap | Term outlives the workload or coverage exceeds usage | Model break-even, utilization, growth and exit; do not buy while usage is unstable. |
| Untagged spend | A large share is unattributed | Improve tag activation and the shared-cost rule; state confidence instead of inventing per-service cost. |
| Stale forecast | Forecast ignores a launch, migration or seasonal peak | Re-baseline with known events and show sensitivity. |
| Unverified claim | "We cut the bill sharply" without post-change billing evidence | Report the saving as proposed and name the evidence still required. |

When blocked, report the missing export, tag activation, contract term, quota visibility or owner decision. Do not fill the gap with an invented price, meter or percentage.

## Verification and completion criteria

Use the provider's own cost export, report or invoice as evidence. Record the report name, scope, date range, currency, pricing basis and generation time.

- **Reconciliation:** meter or line-item totals equal the reported total within a stated tolerance, or the remainder is explained.
- **Meter check:** the top variance is attributed to a named meter or SKU, with quantity and unit-price effects separated.
- **Egress check:** each material path is named, including NAT, cross-zone, cross-region, CDN and endpoint components.
- **Lifecycle check:** class or tier, access pattern, minimum duration, retrieval and transition cost, and retention constraint are stated.
- **Quota check:** limit, current usage, adjustability, request path and capacity effect are explicit, and the quota is not described as a budget.
- **Budget check:** scope, amount, period, thresholds, recipient, owner, action and notification-versus-enforcement are explicit.
- **Commitment check:** term, scope, coverage, utilization, break-even, growth and exit are stated, or the commitment is rejected.
- **Boundary check:** no budget, quota, resource or commitment was changed here; the executing owner is named.

Complete when the evidence is dated and reconciled; provider meters explain the variance; egress, storage, quota, budget and commitment constraints are stated; enforcement behavior is verified rather than assumed; and no price or saving is presented as measured unless it was.

## Related first-party skills

- `cloud`: provider, account and service model; load first when the target provider or account structure is unclear.
- `cloud-architecture`: service and topology choice that creates the meters being analyzed.
- `cloud-reliability`: redundancy, backup and DR constraints that limit safe savings.
- `cloud-security`: audit, encryption and access controls that must not be traded for cost.
- `devops-cost`: the cross-provider baseline, attribution, unit-economics, reduction-ranking and savings-proposal method; this skill feeds it provider evidence.
- `devops-infrastructure`: implements an approved resource, network or lifecycle change after plan review.
- `devops-environments`: preview and ephemeral environment lifecycle, which often drives avoidable spend.
- `observability`: telemetry volume, retention and sampling cost; required incident evidence remains a constraint.
- `reliability`: SLO, RPO/RTO and failover headroom that define the floor.
- `security`: control ownership when a budget target conflicts with a required control.
- `kubernetes` and `kubernetes-operations`: cluster capacity, requests, limits and namespace quotas when the spend is cluster-based.
- `terraform` and `terraform-changes`: encoding an approved budget, quota or lifecycle change as reviewed infrastructure when the project manages it that way.

Load only what the decision needs. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Cloud billing schemas, quota behavior, discount instruments and enforcement features differ by provider, account type, region and contract, so a generic external skill or pricing script cannot carry the evidence. The first-party fallback is this skill, `devops-cost` and their references. No third-party cost modules, pricing calculators, commitment optimizers or policy bundles are bundled; any third-party tool must be reviewed for data access, license and retention before use.

## Sources

Opened 2026-12-08. Provider billing, quota and pricing pages change continuously; re-check the page for the detected account type and region.

- AWS, *Managing your costs with AWS Budgets*: https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html
- AWS, *What are AWS Cost and Usage Reports?*: https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html
- AWS, *Understanding data transfer charges*: https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html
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

The pages above were opened for this revision. No billing query, cost export, price calculation, budget change or commitment purchase was executed.

## Reference map

| File | Load when |
|---|---|
| [Billing model](references/billing-model.md) | You need to read a cost export, separate usage from price and credits, or map meters across providers. |
| [Egress and storage](references/egress-and-storage.md) | A network path or a storage class, lifecycle, snapshot or retrieval charge is the driver. |
| [Budgets and forecast](references/budgets-and-forecast.md) | You are designing budgets, alerts, forecast thresholds, quota checks or enforcement. |
| [Failure modes](references/failure-modes.md) | A cost anomaly, enforcement gap, lifecycle surprise or commitment decision needs triage. |
| [Sources](references/sources.md) | You need the dated register or guidance on which provider page to re-check. |
