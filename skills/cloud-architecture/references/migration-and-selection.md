# Migration and selection

A migration is a sequence of reversible moves with evidence, not a single cutover. Service selection is the same discipline applied before build: name the constraint, compare options, and write down what would make the choice wrong.

## When to load this reference

Load when planning a move from on-premises or another provider, deciding between migration strategies, designing coexistence and cutover, comparing managed and self-hosted options, or assessing portability and lock-in.

## Strategy selection

| Strategy | Evidence needed | Reversibility | Typical use |
|---|---|---|---|
| Retire | Owner confirms no business value; retention and legal hold checked | Low after deletion | Duplicate, unused or end-of-life systems |
| Retain | A named blocker: residency, latency, hardware, dependency or contract | High | Systems that cannot move yet |
| Rehost | The application runs unchanged on the target runtime | Medium; old path can usually stay warm | Fast datacenter exit |
| Relocate | The platform can move the workload natively to another account, VPC or region | Medium | Provider-native workloads, some databases |
| Replatform | A managed service removes real operational burden with limited change | Medium | Managed database or runtime substitution |
| Repurchase | A SaaS product meets the requirement and the contract is acceptable | Low | Commodity applications |
| Refactor | A measured business driver justifies redesign | Low | Products where the current architecture blocks the goal |

Prefer the least complex strategy that meets the driver. Refactoring during a large migration multiplies risk; modernize after the move when the driver does not require it.

## Migration plan fields

| Field | Content |
|---|---|
| Driver and scope | Why move, what is included, what is explicitly excluded, deadline |
| Inventory | Workload, owner, criticality, data class, dependencies, current runtime and version |
| Target design | Account or project, region, zone set, service, tier, identity and network path |
| Wave order | Grouping by dependency and risk; first wave is reversible and low blast radius |
| Data movement | Volume, method, encryption in transit, checksum, cutover delta and transfer window |
| Coexistence | How old and new run together; data ownership; dual-write or replication direction |
| Cutover | DNS, certificates, identity, traffic weight, freeze window and decision owner |
| Rollback | Trigger, time limit, data reconciliation and who can call it |
| Validation | Functional, performance, security and restore tests before and after cutover |
| Decommission | When the old path is removed, what is retained and who owns the remainder |
| Cost | One-time transfer, dual-running, licences and exit fees |

## Cutover rules

- Rehearse the cutover on a non-production copy, including DNS TTL and certificate steps.
- Lower DNS TTL before the window, and keep the old target warm until validation passes.
- Freeze schema and configuration changes on both sides during the final delta.
- Define the rollback trigger before the window: error rate, latency, data lag or a failed check.
- Reconcile data after cutover; a successful DNS switch is not a successful migration.
- Keep the old path read-only or isolated after cutover until decommission is approved.

## Selection comparison

| Criterion | Question | Weight |
|---|---|---|
| Functional fit | Does the service meet the required feature, protocol and consistency? | Must-have |
| Regional availability | Does the tier exist in the required region and zone set? | Must-have |
| Quota | Can it be provisioned at the required scale now? | Must-have |
| Identity | Does it support the required principal and federation model? | Must-have |
| Recovery | Can it meet RPO/RTO with the available backup and replication? | Must-have |
| Operations | Who patches, upgrades, scales and pages? | High |
| Portability | Can data and API be moved, at what cost? | Depends on driver |
| Cost model | What is the driver: hours, requests, storage, egress, minimums? | High |
| Support | Is the support plan and escalation path adequate? | High |

## Portability and lock-in

- Distinguish data portability, API portability and operational portability. A service can be strong on one and weak on another.
- Estimate exit cost as engineering time plus egress plus dual-running plus data reconciliation, not only the monthly bill.
- Abstraction layers reduce provider-specific leverage and add a translation surface; they do not make an unreliable service reliable.
- Multi-cloud is justified by a named driver such as regulation, acquisition or negotiated leverage. It is not a default architecture.
- Record accepted lock-in explicitly, with the reason and the review date.

## Failure points

- A migration plan with no rollback trigger or no data reconciliation.
- Cutover scheduled before DNS, certificate and identity ownership are confirmed.
- Discovery based on a server list rather than workload dependencies.
- Refactoring and migrating in the same wave.
- A "temporary" coexistence that becomes permanent and unowned.
- Exit cost estimated from storage price alone, ignoring egress and engineering.

## Sources

- AWS, About the migration strategies (the 7 Rs): https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html — accessed 2026-12-08.
- AWS, Well-Architected Framework: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- Microsoft, Migration readiness and discovery, Cloud Adoption Framework: https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/migrate/ — accessed 2026-12-08.
- Microsoft, Azure Well-Architected Framework: https://learn.microsoft.com/en-us/azure/well-architected/what-is-well-architected-framework — accessed 2026-12-08.
- Google Cloud, Well-Architected Framework: https://cloud.google.com/architecture/framework — accessed 2026-12-08.
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones — accessed 2026-12-08.
