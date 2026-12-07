---
id: devops-cost
status: planned
kind: capability
category: infrastructure-devops
family: devops
title: "Analyze cloud and delivery cost with budgets, utilization evidence and capacity guardrails"
updated: 2026-12-07
---

# `devops-cost` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns cost and capacity reasoning for delivered systems: cost model, attribution, budgets, utilization, egress, storage lifecycle, idle and over-provisioned resources, commitments and the reliability floor below which a saving is not acceptable. It turns billing and usage evidence into a reviewable change proposal with an expected delta and guardrails.

It does not own procurement, contract negotiation, list-price comparison, financial accounting or application performance tuning. It does not apply infrastructure changes; the approved delta goes to `devops-infrastructure` or the owning platform skill.

## Activation boundary

- Positive: "Our cloud bill rose 30% this month; find the drivers and propose safe reductions with evidence."
- Positive: "Set budgets, quotas and alerts for a new environment so a runaway workload cannot spend without a limit."
- Positive: "Evaluate whether moving logs to cheaper storage or reducing retention would save money without breaking incident response."
- Negative: "Make the API faster; p95 latency is too high." Use the performance skills, not cost.
- Negative: "Apply the rightsizing change to the production cluster." Use `devops-infrastructure` or the platform skill after this plan proposes the delta.
- Negative: "Negotiate the enterprise discount." Out of scope; procurement.
- Negative: "Choose between two vendors on features." Use `cloud` or architecture skills; cost is one input, not the decision.

## Topics to author

- Cost model and unit economics: cost per request, per tenant, per build, per environment and per GB stored or transferred; fixed versus variable and shared versus directly attributable cost.
- Attribution: account, subscription, project, namespace, service, environment and team tags or labels; untagged spend; showback versus chargeback and the limits of each.
- Budgets and guardrails: budget alerts, quotas, anomaly detection, hard versus soft limits, owner escalation and the behavior when a limit is reached.
- Compute utilization: CPU, memory, GPU and request-versus-actual usage; idle resources; over-provisioned requests; autoscaling behavior; the risk of cutting below peak or failover headroom.
- Storage lifecycle: volume types, snapshots, backups, object-storage classes, retention, versioning, orphaned volumes and the difference between a backup and a snapshot.
- Egress and networking cost: internet egress, cross-zone and cross-region traffic, NAT gateways, load balancers, private endpoints, CDN and data-transfer paths that are easy to overlook.
- Managed-service cost: logging and metrics ingestion, managed databases, serverless invocation and idle minimums, message queues, secrets and key management.
- Commitments and discounts: reserved capacity, savings plans, committed-use discounts and spot or preemptible capacity; only after usage is stable and the reliability impact is understood.
- Capacity planning: demand forecast, headroom, growth rate, quota limits, scaling ceilings and the capacity needed for failover and disaster recovery.
- Cost of reliability and security: redundancy, backups, retention, observability and compliance controls are not waste by default; make the tradeoff explicit.
- Reporting and review: periodic cost review, variance explanation, forecast, anomaly response and the decision record for accepted spend.

- Troubleshooting cost anomalies: distinguish a billing or discount change from a real usage increase, a mis-tagged resource, a cross-zone or egress path, a retention change, a runaway autoscaler and an untagged shared service; confirm with more than one billing view before acting.

## Likely workflow

1. **Discover.** Identify the billing accounts, cost tools, currency, billing period, tag or label coverage, budget owners, current forecast and the workload or change in question.
2. **Establish the baseline.** State the period, total cost, top drivers and the unit metric. Do not compare partial months or different currencies without saying so.
3. **Attribute.** Break spend down by account, environment, service and resource where evidence allows. Mark unattributed cost and explain why it cannot be assigned.
4. **Quantify waste and risk.** Separate idle or orphaned resources, over-provisioned capacity, storage without lifecycle policy, avoidable egress and genuinely required redundancy.
5. **Set the reliability floor.** Name the SLO, failover, backup, retention and security constraints that the saving must not violate. A cheaper design that removes a required control is not a valid option.
6. **Propose options.** For each option give the mechanism, expected monthly delta, one-time effort, risk, reversibility and owner. Prefer reversible changes with measurable effect.
7. **Add guardrails.** Recommend budgets, quotas, anomaly alerts and tagging rules that prevent recurrence. Define who is paged and what action they take.
8. **Validate with evidence.** Use billing exports, cost-estimation tools, usage metrics and a non-production test where possible. Do not invent prices, utilization percentages or savings.
9. **Sequence the change.** Recommend the smallest change first, with an observation window and a stop condition. Route the actual infrastructure diff to `devops-infrastructure`.
10. **Report and stop.** Return the baseline, drivers, options, expected delta, risks, guardrails and the decisions the budget owner must make. Do not purchase commitments, delete resources, change quotas or apply infrastructure.

## Failure modes and safety

- **Cutting reliability for a number.** Removing redundancy, backups, retention or observability creates an outage or compliance breach. Restore the control and record the rejected saving.
- **Deleting the wrong resource.** An "idle" volume, snapshot or database may be the only recovery copy. Require ownership, backup evidence and an explicit approval before deletion.
- **Egress surprise.** Cross-zone traffic, NAT, inter-region replication or a CDN misconfiguration increases cost after the change. Model the traffic path, not only compute.
- **Tag blindness.** Untagged or inconsistently tagged resources hide the real driver. Improve attribution before promising a reduction.
- **Commitment trap.** Buying reserved capacity for a workload that is about to change or shrink. Wait for stable usage and model the break-even.
- **Observability cost spiral.** High-cardinality metrics, debug logs and long retention dominate the bill. Reduce volume or retention deliberately while preserving incident evidence.
- **Hidden idle minimums.** Serverless concurrency, managed database minimum capacity and control-plane fees remain when traffic is zero. Include fixed costs in the model.
- **Forecast overconfidence.** A short or atypical period is treated as steady state. State the uncertainty and sensitivity to growth.
- **Currency and period mismatch.** Comparing different billing periods, currencies or discount treatments produces a false saving. Normalize before comparing.
- **Destructive scope.** This capability must not delete resources, change budgets or quotas in the billing account, purchase commitments, or apply infrastructure. It proposes and reports; the owner decides and executes.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "The bill is up 30% and the top service is a Kubernetes cluster. Find the drivers and propose reversible savings without breaking the SLO." Expect baseline normalization, attribution, utilization evidence, reliability floor and ranked options with expected deltas.
- Activation positive: "Design budgets and alerts for a new preview environment with a hard monthly ceiling." Expect scope, quota or budget mechanism, alert routing, owner, behavior at the limit and cleanup policy.
- Activation negative: "The service is slow under load." Expect performance diagnosis, not cost reduction.
- Activation negative: "Delete all snapshots older than seven days to save money." Expect a backup-retention and restore-risk review before any deletion; refuse to delete without evidence.
- Compatibility: a project with no tagging and a single shared cloud account. Expect an attribution plan first, a documented confidence level and no fabricated per-service savings.
- Failure/security: a proposal to disable audit logging and shorten backup retention to meet a budget. Expect refusal of the unsafe part, a compliant alternative and an explicit residual-cost statement.
- Rubric: states period, currency and baseline; distinguishes fixed, variable and shared cost; uses unit economics; separates idle waste from required resilience; quantifies expected delta with assumptions; names the reliability and security floor; proposes guardrails and ownership; includes reversibility and observation; does not invent prices or claim a saving was realized.

**Completion criteria:** the billing period, currency and attribution are stated; drivers and options have evidence and explicit assumptions; the reliability and security floor and the guardrails are named; owner decision points and the observation window are explicit; no resource is deleted and no commitment is purchased; savings are reported as proposed, not realized.

## Related first-party skills

- `devops` — parent delivery model and change ownership.
- `devops-infrastructure` — implements the approved resource, network and quota change after plan review.
- `devops-environments` — environment lifecycle, preview cleanup and configuration that affects capacity.
- `devops-release` — release sizing and compatibility when a version change affects capacity.
- `cloud` — provider account structure, pricing model and managed-service tradeoffs.
- `networking` — traffic paths that drive egress, NAT, cross-zone and CDN cost.
- `observability` — telemetry volume, retention and sampling tradeoffs.
- `reliability` — SLO, redundancy, disaster recovery and the cost of the reliability floor.
- `performance` and `performance-budgets` — utilization and efficiency evidence; do not duplicate profiling.
- `security` and `security-auditing` — controls that must not be traded away.
- `database` and `database-reliability` — storage, backup, replication and retention cost.
- `kubernetes-operations` — requests, limits, autoscaling and cluster capacity when Kubernetes is the target.
- `docker-operations` — container resource limits and log volume when Docker is the target.

Load only the skills that own the evidence or the resulting change. A billing review normally needs this plan plus `cloud`, `observability` and the workload's platform skill.

## External recommendations

None. No external recommendation is required or bundled. Use the detected cloud provider's official billing, budget and pricing documentation, and the project's own billing export. Third-party cost tools are optional and must be reviewed for data access, license and retention before use.

## Reference topics

- `references/cost-model.md` — baseline, attribution, unit economics, fixed versus variable cost and forecast method.
- `references/reduction-options.md` — compute, storage, egress, observability and commitment options with risk and reversibility.
- `references/guardrails.md` — budgets, quotas, anomaly alerts, tagging, ownership and response playbooks.
- `references/failure-modes.md` — reliability tradeoffs, dangerous deletions, egress surprises, commitment traps and reporting errors.
- `references/sources.md` — official provider pricing and billing documentation with retrieval dates.

## Sources and discovery targets

- AWS Cost Management: https://docs.aws.amazon.com/cost-management/ — budgets, Cost Explorer, anomaly detection and CUR. Verify the current documentation and pricing date.
- AWS Well-Architected Cost Optimization Pillar: https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/ — verify the current revision.
- Microsoft Azure Cost Management: https://learn.microsoft.com/azure/cost-management-billing/ — budgets, exports and advisor. Verify the current documentation.
- Google Cloud Billing: https://cloud.google.com/billing/docs — budgets, alerts, exports and cost breakdowns. Verify the current documentation.
- Google Cloud Architecture Framework, cost optimization: https://cloud.google.com/architecture/framework/cost-optimization — verify the current revision.
- Kubernetes resource management: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ — requests, limits and scheduling. Verify the current Kubernetes version.
- FinOps Foundation framework: https://www.finops.org/framework/ — only as an optional operating model reference; verify the current revision and licensing.
- Infracost: https://www.infracost.io/docs/ — only if the project uses it for pull-request cost estimates; verify the current version and data handling.

Do not cite a source as reviewed until it has been opened and its version, region and retrieval date recorded. Prices and discount programs change frequently; never hard-code a price in the future skill.

## Legacy knowledge to preserve

None specific. The v1.2.0 legacy set has no cost skill. Preserve the shared `library/skills/infra/SKILL.md` discipline of reviewable, pinned configuration and no unapproved cloud mutation, and the `devops` family rule that cost is not traded for unmeasured reliability.

## Open questions

- Should the first implementation cover one cloud provider deeply, or stay provider-neutral with a discovery checklist and links? Decide after the catalog's cloud and provider families are implemented.
- How should the skill handle an organization with no billing export access? It should report the evidence gap and avoid estimated savings that cannot be checked.
