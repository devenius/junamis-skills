# Failure modes

Most cloud failures at this level are model failures: the wrong boundary was assumed, a quota or tier was not checked, or a control was believed inherited. Diagnose the model before changing resources.

## When to load this reference

Load when a cloud task has an unexpected account, region, quota, exposure, ownership or evidence problem, or when a decision is blocked and you need to state what is unverified.

## Diagnosis table

| Failure | First evidence to gather | Immediate action | Durable fix |
|---|---|---|---|
| Wrong account or project | Resource ID, account or project owner, organization path | Stop changes; map the resource to its owner | Separate environments by account or project; enforce creation guardrails |
| Wrong region or zone | Resource region, zone mapping, service scope, latency data | Do not move data on assumption; confirm residency and dependency constraints | Document region strategy and zone mapping; test failover |
| Quota exhaustion | Service quota page, current usage, adjustable flag, pending request | Stop scaling or deployment; request an increase through the owner | Headroom model, quota alerts and a request lead time |
| Tier or feature gap | Service documentation for the exact region and tier, API error | Treat the feature as unavailable; do not design around a preview | Re-select tier or service; record the constraint |
| Public exposure | Effective policy, public-access setting, security group or firewall rule, DNS | Treat as a security finding; narrow access before further work | Private-by-default template, policy check, exposure review |
| Static credential | Key age, owner, storage location, last use | Rotate, then remove; check for use in logs and images | Workload identity or federation; short-lived credentials only |
| Unclear shared responsibility | Service documentation, control matrix, audit scope | Assign the control to a named owner; mark unverified | Control register with evidence and review cadence |
| Account or project sprawl | Organization inventory, owner tags, last activity | Freeze unowned creation; do not delete without owner evidence | Landing-zone pattern, delegated administration, cleanup policy |
| Cost surprise | Billing export, top meters, traffic path, fixed minimums | Stop the suspected driver only with owner approval | Egress-aware design, budgets and unit-cost review with `cloud-cost` |
| Region-wide dependency | Dependency map, replication topology, provider status | Declare the shared failure domain; do not claim DR | Multi-region design, restore test and explicit RTO/RPO |
| Drift from console change | Change record, configuration export, last reviewed commit | Identify the change owner and the intended state | Infrastructure as code, drift detection and reconciliation |
| Unverified claim | The command, account, region and timestamp behind the statement | Withdraw the claim and state the gap | Evidence log; require a reproducible read-only check |

## Triage sequence

1. **Fix the scope.** Provider, account or project, region, environment and service. A wrong scope invalidates every later conclusion.
2. **Separate observed from assumed.** Mark what came from console or API output, what came from documentation and what came from memory.
3. **Find the boundary.** Is this a family-level model problem or a child capability? Route architecture, security, reliability and cost work to the owning skill.
4. **Check the boring limits.** Quota, tier, region availability, identity permission and network path explain most "the cloud is broken" reports.
5. **Stop before mutation.** Do not delete, resize, widen access or move data to test a hypothesis. Read-only checks first.
6. **Record the residual risk.** State what remains unverified, who owns it and what evidence would close it.

## Anti-patterns

- Deleting and recreating a resource to "reset" it without an owner, backup or restore evidence.
- Widening IAM or a network rule to make a failing integration work.
- Treating a preview feature as generally available because it appears in the console.
- Comparing a partial month, a different region or a different currency in a cost discussion.
- Claiming multi-region because a managed service replicates within a region.
- Presenting a provider's marketing claim as a control that was tested.

## Blocked reporting

When access, quota data, billing data or an owner decision is missing, say exactly what is missing, why it matters, which risk remains and what would unblock it. Do not replace the missing fact with a plausible number or a generic best practice.

## Sources

- AWS, Well-Architected Framework: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- AWS, Service Quotas concepts: https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html — accessed 2026-12-08.
- AWS, Organizations concepts: https://docs.aws.amazon.com/organizations/latest/userguide/orgs_getting-started_concepts.html — accessed 2026-12-08.
- Microsoft, Shared responsibility in the cloud: https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility — accessed 2026-12-08.
- Microsoft, Azure Availability Zones overview: https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
- Google Cloud, Resource hierarchy: https://cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy — accessed 2026-12-08.
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones — accessed 2026-12-08.
