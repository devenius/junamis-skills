---
name: devops-cost
description: "Analyze cloud and delivery cost with a defensible baseline, attribution, unit economics, budgets, utilization, egress, storage lifecycle, commitments, a reliability floor and reviewable reduction proposals with expected delta, reversibility and stop conditions. Use for bill variance, cost guardrails, capacity planning or safe savings proposals. Read-only; the owner decides and executes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: devops
  category: infrastructure-devops
  kind: capability
---

# DevOps cost

## Purpose and activation

Outcome: a cost or capacity decision that states the billing period, currency and baseline; separates fixed, variable, shared and directly attributable cost; uses a unit metric; names the reliability and security floor; and ranks reversible options by expected delta, effort, risk and owner. Savings are proposed, never claimed as realized.

Activate this skill when:

- The bill rose, fell unexpectedly, or a variance needs an explanation with drivers rather than a total.
- You must design budgets, quotas, anomaly alerts or tagging for a new or existing environment.
- A workload needs unit economics: cost per request, tenant, build, environment, GB stored or GB transferred.
- Idle, orphaned or over-provisioned resources are suspected, or utilization and autoscaling behavior need review.
- Storage lifecycle, snapshots, backups, log retention or telemetry volume is the cost concern.
- Egress, NAT, cross-zone, cross-region, CDN or private-endpoint traffic may dominate the bill.
- Commitments, reserved capacity or savings plans are being considered and the break-even and reliability impact are unclear.
- A budget owner must decide between spend, capacity and reliability with explicit assumptions.

## When not to use

- **Applying the change.** This skill never deletes resources, changes budgets or quotas, purchases commitments or applies infrastructure. The approved delta goes to `devops-infrastructure` or the owning platform skill.
- **Procurement, contracts, private pricing or vendor selection.** Out of scope; cost is one input to a commercial decision, not the decision.
- **Financial accounting, statutory reporting, capitalization or tax.** Hand to finance; this skill reconciles engineering cost data to an export or invoice for analysis but does not close the books.
- **Provider-specific bill meters, quota mechanics, egress paths or commitment products.** Use `cloud-cost`; this skill keeps the cross-provider method, unit economics and reduction ranking. A cost review may consume provider evidence.
- **Performance tuning or latency diagnosis.** Use `performance`; `performance-profiling` (planned) covers deeper profiling once available. A cost review may consume their utilization evidence.
- **An active incident or a suspected compromised account.** Use `reliability-incident-response` and `security` first; stabilize before optimizing.
- **Kubernetes workload mechanics such as requests, limits or HPA implementation.** Use `kubernetes-operations` or the owning platform skill; this skill supplies the cost and capacity reasoning.
- **Deleting snapshots, backups or "idle" data without ownership and restore evidence.** Refuse; retention and recovery are part of the reliability floor.
- **Promising a savings percentage before the baseline and assumptions are checked.** Do not invent prices, utilization, discounts or realized savings.

## Project discovery

Billing data lags consumption and may be estimated, amortized or adjusted by credits. Record the source and date; never present a cost query as executed when it was not.

| Area | What to find |
|---|---|
| Billing scope | Billing accounts, subscriptions, projects, payer account, currencies, billing period and whether the month is complete. |
| Cost tooling | Native cost explorer or billing console, exports, cost-allocation reports, third-party tool, spreadsheet; who can access each. |
| Pricing basis | On-demand or list, negotiated, amortized, blended or unblended, credits, discounts, taxes and commitment coverage. |
| Attribution | Account, subscription, project, environment, service, namespace, team and owner tags or labels; which tags are activated for cost allocation. |
| Baseline | Total cost, top drivers, unit metric, forecast, prior period and known one-time or seasonal items. |
| Workload | Architecture, traffic path, instance or pod sizing, storage classes, managed-service minimums, autoscaling and failover. |
| Utilization | CPU, memory, GPU, request versus actual, peak and p95, idle time, storage growth and network volume. |
| Egress and network | Internet, cross-zone, cross-region, NAT, load balancer, private endpoint, CDN and replication paths. |
| Storage lifecycle | Volume types, snapshots, backups, object-storage classes, versioning, retention, orphaned volumes and delete protection. |
| Commitments | Existing reserved capacity or savings plans, coverage, term, utilization and expiry. |
| Reliability floor | SLO, redundancy, failover headroom, RPO/RTO, backup retention, audit retention, encryption and compliance controls. |
| Decision | Budget owner, approval path, observation window, stop condition and who executes the change. |

If there is no billing export or tag coverage, state the evidence gap. A cost review without a baseline is a hypothesis, not a finding.

## Workflow

1. **Discover and normalize.** Identify billing scope, period, currency and pricing basis. Do not compare a partial month, a different currency or an amortized figure with an unblended one.
2. **Establish the baseline.** State total cost, top drivers and the unit metric. Reconcile the cost tool to the invoice or export where possible, and label estimated versus final data.
3. **Attribute.** Break spend down by account, environment, service, resource and owner where evidence allows. Put untagged or shared cost in an explicit bucket and explain the allocation rule.
4. **Quantify waste and risk.** Separate idle or orphaned resources, over-provisioned capacity, storage without lifecycle policy, avoidable egress and genuinely required redundancy.
5. **Set the reliability and security floor.** Name the SLO, failover, backup, retention, audit, encryption and compliance constraints the saving must not violate. A cheaper design that removes a required control is not an option.
6. **Propose options.** For each: mechanism, expected monthly delta with assumptions, one-time effort, risk, reversibility and owner. Prefer the smallest reversible change with measurable effect.
7. **Add guardrails.** Recommend budgets, quotas, anomaly alerts, tagging rules and cleanup policy. Define who is paged, what they do and whether the limit is a notification or an enforceable stop.
8. **Validate with evidence.** Use billing exports, cost-estimation tools, usage metrics and a non-production test where possible. Do not invent prices, utilization percentages or savings.
9. **Sequence and observe.** Recommend the first change, an observation window and a stop condition. Route the infrastructure diff to `devops-infrastructure`; route quota or budget changes to the billing owner.
10. **Report and stop.** Return baseline, drivers, options, expected delta, risks, guardrails and the decisions the budget owner must make. Do not delete, purchase, change a quota or apply infrastructure.

### Cost model

| Cost class | Examples | Allocation rule | Common error |
|---|---|---|---|
| Fixed | Control planes, managed-service minimums, commitments, idle baseline, support plan | Assign to the environment or platform that requires it | Omitting it and treating the bill as all variable |
| Variable | Compute hours, requests, storage GB-months, egress GB, log ingestion | Use the meter and the usage period | Comparing a partial period with a full one |
| Directly attributable | Tagged resource whose owner and usage are known | Charge to the tag or account | Assuming tags are complete or activated |
| Shared | Network, observability platform, identity, shared database, platform team | Document a driver-based split (usage, headroom, equal share) | Assigning shared cost arbitrarily and calling it per-service |
| One-time | Migration, backfill, rehydration, egress during move, dual-running | Show separately from run-rate | Folding it into the monthly delta |

Unit economics:

```text
unit cost = total attributable cost in period / units in the same period
expected delta = (new unit cost x forecast units) - baseline run-rate +/- one-time cost
```

State the denominator (request, tenant, build, environment, GB, active user), the period and the allocation rule. A unit cost that excludes shared cost understates the service; one that allocates shared cost arbitrarily is not comparable across teams.

### Reduction options

| Lever | Evidence needed | Main risk | Reversibility | Stop condition |
|---|---|---|---|---|
| Remove idle or orphaned resource | Owner, last use, dependency map, backup and restore evidence | Deleting the only recovery copy or a shared dependency | Low once deleted | No owner or no restore evidence |
| Rightsize compute | Peak and p95 utilization, request versus actual, failover headroom | Cutting below peak or failover capacity | High | Latency or saturation crosses the SLO |
| Fix autoscaling | Scaling policy, traffic shape, scale-up latency, quota ceiling | Thrash, cold starts, quota exhaustion | High | Error rate or p95 regresses |
| Storage lifecycle | Access age, retrieval needs, minimum duration, transition cost | Early deletion, retrieval delay, lost evidence | Medium | Data still needed for recovery, audit or legal hold |
| Reduce telemetry volume | Which signals incident response uses, retention requirement, sampling | Blind spots and lost evidence | Medium | A required signal or audit record disappears |
| Change egress path | Traffic flow, NAT and endpoint topology, cross-zone/region volume | New path costs more or breaks residency | Medium | Reachability, latency or compliance fails |
| Commitment purchase | Stable usage, term, coverage, break-even, growth forecast | Lock-in to a shrinking or changing workload | Low | Usage is unstable or about to change |
| Architecture change | Measured driver, migration cost, reliability model | New failure mode or hidden fixed cost | Low | Reliability floor or delivery date is at risk |

A commitment is a financial instrument, not a utilization fix. Recommend it only after waste and rightsizing are addressed and usage is stable enough to model the break-even.

## Correctness, security, performance, operations and cost

**Correctness**

- Reconcile the cost tool to the invoice or export. A dashboard total that does not match the bill is not a baseline.
- Use one currency, one period and one pricing basis per comparison. State the treatment of credits, discounts, amortization and tax.
- Attribute before optimizing. An untagged shared service can look like waste in one view and like someone else's cost in another.
- Show the expected delta as a range with assumptions, not a single invented number. Include one-time migration and dual-running cost.
- Distinguish a price or discount change from a usage change before proposing an engineering fix.

**Security and reliability floor**

- Audit logging, backup retention, encryption, redundancy, failover headroom and incident evidence are not waste by default.
- A cheaper design must still meet the SLO, RPO/RTO, retention, residency and access-control requirements. If it does not, reject it and record the rejected saving.
- Do not delete a snapshot, backup, log archive or "idle" database without an owner, a restore test and explicit approval.
- Do not widen access, disable a control or shorten retention to hit a budget. Escalate the conflict; the budget owner and security owner decide.
- Treat billing exports and cost reports as sensitive: they reveal account structure, usage and sometimes customer or tenant detail.

**Performance**

- Rightsizing must use peak and p95 behavior, not an average that hides bursts. Check failover and degraded-mode headroom.
- Cost and performance interact: a smaller instance, shorter retention or a cheaper storage class can change latency and recovery time.
- Autoscaling needs a scale-up latency budget and a quota ceiling; a cheaper policy that cannot absorb a spike is not safe.
- Measure the user-visible effect after a change, not only the monthly bill.

**Operations**

- Name the budget owner, the alert recipient and the action at each threshold. A budget alert with no owner is a notification, not a guardrail.
- Know whether a limit is a notification or an enforceable stop. AWS Budgets can trigger actions; Azure budgets notify and do not stop resources; Google Cloud distinguishes alerts-only budgets from spend-cap budgets on a project.
- Review variance on a cadence, with a forecast and a decision record for accepted spend.
- Clean up preview and ephemeral environments on a schedule, with retention and evidence rules.
- Keep an observation window and a rollback path for every reduction; a deletion may not be reversible.

**Cost and capacity**

- Forecast from a stated growth assumption and show sensitivity. A short atypical period is not steady state.
- Include hidden idle minimums: serverless concurrency, managed database minimum capacity, control-plane fees and commitment floors remain at zero traffic.
- Include egress, NAT, load balancer, private endpoint and observability ingestion in the model, not only compute.
- Capacity must cover failover and disaster recovery, not only normal peak.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Cutting reliability for a number | A saving removes redundancy, backups, retention or observability | Restore the control, record the rejected saving and state the residual cost of the requirement. |
| Deleting the wrong resource | An "idle" volume, snapshot or database was the only recovery copy | Stop; attempt restore from an independent copy; require owner and restore evidence before any further deletion. |
| Egress surprise | Cost rises after a network or CDN change | Model the full traffic path, compare cross-zone/region and NAT paths, and revert if the new path is worse. |
| Tag blindness | A large share of spend is unattributed | Improve tagging and allocation first; report confidence and avoid per-service savings claims. |
| Commitment trap | Reserved capacity or a savings plan outlives the workload | Model break-even, term, growth and exit; do not buy while usage is unstable. |
| Observability cost spiral | Metrics, debug logs or retention dominate the bill | Reduce volume or retention deliberately while preserving incident evidence; verify the required signals remain. |
| Hidden idle minimums | The bill stays high at zero traffic | Inventory fixed fees, minimum capacity and control planes; include them in the baseline. |
| Forecast overconfidence | A short or atypical period is treated as steady state | State uncertainty, show sensitivity and extend the observation window. |
| Currency or period mismatch | A saving appears from comparing different months or currencies | Normalize period, currency and discount treatment, then recompute. |
| Discount change mistaken for usage | The bill moves without a usage change | Check credits, commitments, price changes and amortization before proposing engineering work. |
| Budget alert assumed to be a hard cap | Spend continues after the threshold | Verify the provider's enforcement behavior; add a quota or policy if a hard stop is required. |
| Unverified claim | "We saved 30%" without a measured baseline | Report the saving as proposed; require post-change billing evidence. |

When blocked, report the missing billing view, tag coverage or owner decision; do not fill the gap with an estimate presented as fact.

## Verification and completion criteria

Use the provider's billing export, cost explorer or invoice as the evidence source. Record the query or report name, date range, currency and whether the data is estimated or final.

- **Baseline check:** total equals the sum of the reported line items and reconciles to the invoice or export within a stated tolerance, or the gap is explained.
- **Attribution check:** tagged plus untagged plus shared cost equals the total; tag coverage is stated, not assumed.
- **Unit check:** numerator and denominator cover the same period and scope; the shared-cost rule is written down.
- **Delta check:** expected delta shows volume, unit price, one-time cost and the assumptions; a sensitivity range is included.
- **Floor check:** the SLO, backup, retention, audit, residency and failover constraints are named and unaffected, or the option is rejected.
- **Guardrail check:** budget, quota, alert recipient, threshold, action and owner are explicit; notification versus hard stop is stated.
- **Change check:** the proposed infrastructure diff has an owner and a route to `devops-infrastructure`; no resource, budget, quota or commitment was changed here.

Complete when the period, currency and baseline are stated; drivers and options have evidence and assumptions; the reliability and security floor and guardrails are named; owner decisions and the observation window are explicit; no resource was deleted and no commitment was purchased; and savings are reported as proposed, not realized.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `devops`: parent delivery model and change ownership.
- `devops-infrastructure`: implements the approved resource, network and quota change after plan review.
- `devops-environments`: environment lifecycle, preview cleanup and configuration that affects capacity.
- `devops-release`: release sizing and compatibility when a version change affects capacity.
- `observability` and `observability-metrics`: telemetry volume, retention, sampling and the signals incident response needs.
- `reliability`: SLO, redundancy, disaster recovery and the cost of the reliability floor.
- `reliability-rollback`: reversal when a reduction causes a regression.
- `performance` and `performance-budgets`: utilization and efficiency evidence; this skill does not duplicate profiling.
- `security` and `security-auditing`: controls that must not be traded away.
- `database` and `database-migrations`: storage, backup, replication and retention cost at the engine level.
- `docker-operations`: container resource limits and log volume when Docker is the target.
- `kubernetes-operations`: requests, limits, autoscaling and cluster capacity when Kubernetes is the target.
- `cloud`: provider account structure, pricing model and managed-service tradeoffs; `cloud-cost`: provider-specific meters, quotas, egress, storage lifecycle and commitment mechanics.
- `networking` (planned): traffic paths that drive egress, NAT, cross-zone and CDN cost.
- `terraform` and `terraform-changes`: deeper Terraform procedures for the approved diff when available.

## External recommendations

None. Cost models depend on the provider's billing export, contract, currency, discount treatment and the project's reliability floor, so a generic external skill cannot supply them. The first-party fallback is this skill and its references. No external cost modules, pricing scripts, discount calculators or policy bundles are bundled. Any third-party cost tool is optional and must be reviewed for data access, license and retention before use.

## Sources

- AWS, AWS Budgets, Cost and Usage Reports, and Cost Anomaly Detection documentation: https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html, https://docs.aws.amazon.com/cur/latest/userguide/what-is-cur.html and https://docs.aws.amazon.com/cost-management/latest/userguide/getting-started-ad.html — accessed 2026-12-08.
- AWS, Well-Architected Framework, Cost Optimization Pillar: https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/ — accessed 2026-12-08.
- AWS, Savings Plans: https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html — accessed 2026-12-08.
- AWS, Understanding data transfer charges: https://docs.aws.amazon.com/cur/latest/userguide/cur-data-transfers-charges.html — accessed 2026-12-08.
- Microsoft, Cost Management budgets and cost optimization best practices: https://learn.microsoft.com/azure/cost-management-billing/costs/tutorial-acm-create-budgets and https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/cost-mgt-best-practices — accessed 2026-12-08.
- Google Cloud, Billing budgets and alerts: https://cloud.google.com/billing/docs/how-to/budgets — accessed 2026-12-08.
- Google Cloud, Architecture Framework, Cost optimization pillar: https://cloud.google.com/architecture/framework/cost-optimization — accessed 2026-12-08.
- Google Cloud, VPC network pricing (for data-transfer paths and concepts): https://cloud.google.com/vpc/network-pricing — accessed 2026-12-08.
- Kubernetes, Resource management for pods and containers: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ — accessed 2026-12-08.
- FinOps Foundation, FinOps Framework: https://www.finops.org/framework/ — accessed 2026-12-08.
- Amazon S3, Object lifecycle management and storage classes: https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lifecycle-mgmt.html — accessed 2026-12-08.

Prices, discounts, quotas and billing features change by provider, region and date. These pages were opened for this revision; no billing query, cost report, price calculation or saving was executed.

## Reference map

| File | Load when |
|---|---|
| [Cost model](references/cost-model.md) | You are building the baseline, attribution, unit economics, forecast or confidence statement. |
| [Reduction options](references/reduction-options.md) | You are ranking compute, storage, egress, telemetry or commitment options and their reversibility. |
| [Guardrails](references/guardrails.md) | You are designing budgets, quotas, anomaly alerts, tagging, ownership or the response playbook. |
| [Failure modes](references/failure-modes.md) | A deletion, egress surprise, commitment trap, reliability tradeoff or reporting error is in front of you. |
| [Sources](references/sources.md) | You need the source-selection guide, the dated register or the provider boundaries. |
