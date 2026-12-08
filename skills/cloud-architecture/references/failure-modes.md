# Failure modes

Architecture failures usually appear as a mismatch between the contract and the placement: a single zone where availability was promised, a dependency that cannot fail independently, or a quota that was never checked.

## When to load this reference

Load when a design is suspected of a single point of failure, a hidden public path, a dependency or latency problem, a quota or regional availability gap, or a migration that is not behaving as planned.

## Diagnosis table

| Failure | Evidence to gather | Immediate action | Durable fix |
|---|---|---|---|
| Single zone in production | Resource placement, service support, failover test result | Do not claim multi-AZ; state the exposure | Add a zone, verify failover capacity and quota |
| Multi-zone claimed, multi-region delivered | Region list, replication topology, routing policy | Correct the claim; escalate if the requirement was contractual | Add a region with replication and tested failover, or accept the risk |
| Region lacks the service or tier | Service availability matrix for the exact region and tier | Stop the design; do not rely on a preview | Re-select service, tier or region |
| Quota blocks scale or failover | Quota page, usage, adjustable flag, pending request | Stop the rollout; request the increase | Headroom model and quota alerts |
| CIDR overlap | Address plan, peering or VPN status, route tables | Do not force peering; isolate the range | Re-plan address space; NAT or new range |
| Public data path | Effective endpoint policy, public-access flag, DNS record, external probe | Treat as a security finding; narrow access | Private endpoint, policy guard, exposure review |
| Shared identity | Role or service-account usage, audit log | Stop sharing; separate the principal | One identity per workload, short-lived credentials |
| Synchronous chain | Trace of the request path, timeout and retry settings | Add timeout and fallback; remove non-critical calls | Asynchronous or decomposed design |
| Engine cannot serve the query | Query plan, engine limits, benchmark on representative data | Do not scale blindly; validate the access pattern | Change engine or data model before volume grows |
| Migration cutover fails | Cutover log, data lag, validation result, DNS state | Execute the rollback trigger; stop the wave | Rehearse, reconcile data, re-plan the wave |
| Old path decommissioned too early | Traffic, backups, DNS, data reconciliation | Restore the old path if still possible | Keep the old path until validation and approval |
| Cost surprise after design | Billing export, traffic path, fixed minimums | Identify the driver before changing the design | Model egress, idle minimums and lifecycle with `cloud-cost` |

## Review sequence

1. **Restate the contract.** Availability, latency, consistency, recovery and residency. Without it, "failure" has no definition.
2. **Walk the request path.** Every hop, trust boundary, synchronous call and egress point. Mark the ones with no independent failure domain.
3. **Walk the data path.** Where data is written, replicated, backed up and restored. Distinguish replication from backup.
4. **Check placement.** Account or project, region, zone set and service support. Verify, do not assume.
5. **Check limits.** Quota, connections, throughput, storage and concurrency at normal load and at failover load.
6. **Check ownership.** Who patches, backs up, scales, pages and approves a change for each component.
7. **Route the fix.** Security controls to `cloud-security`; backup, DR and scaling to `cloud-reliability`; cost to `cloud-cost`; implementation to `terraform-*` and `devops-infrastructure`.

## Anti-patterns

- Adding a second zone without verifying that the surviving zone can carry the full load.
- Calling a managed service's intra-region replication a disaster-recovery strategy.
- Adding a cache or queue to hide a consistency or latency problem without defining the failure behaviour.
- Treating a quota increase as a substitute for capacity design.
- Designing around a preview feature that may change or disappear.
- Migrating without a rollback trigger because "the cutover is simple".
- Presenting a whiteboard design as a validated architecture.

## Blocked reporting

State the missing contract, access, region support, quota data or owner decision. Say what could not be verified, what risk remains and what would unblock it. Do not substitute a generic reference architecture for the missing evidence.

## Sources

- AWS, Well-Architected Framework: https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html — accessed 2026-12-08.
- AWS, Service Quotas concepts: https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html — accessed 2026-12-08.
- Microsoft, Azure Availability Zones overview: https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
- Microsoft, Migration readiness and discovery, Cloud Adoption Framework: https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/migrate/ — accessed 2026-12-08.
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones — accessed 2026-12-08.
- Google Cloud, Well-Architected Framework: https://cloud.google.com/architecture/framework — accessed 2026-12-08.
