---
name: cloud-reliability
description: "Design and review cloud reliability: failure domains across zones and regions, backup and restore evidence, RTO and RPO, disaster-recovery strategy, scaling behavior, service quotas, dependency failure and capacity headroom. Use when deciding whether a workload survives a zone or region loss, testing a restore, planning failover, sizing for growth, or diagnosing quota and capacity limits. Read-only; the user runs restores, failover and quota changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cloud
  category: infrastructure-devops
  kind: capability
---

# Cloud reliability

## Purpose and activation

Outcome: a workload whose failure domains are named, whose recovery is measured rather than assumed, and whose capacity and quotas are proven for both normal and degraded operation. The deliverable is a dependency and failure-domain map, per-tier RTO/RPO statements, restore and failover evidence, a scaling and quota inventory, and a list of the paths that remain unexercised.

Activate this skill when:

- A workload must survive the loss of an instance, zone, region, account or managed dependency.
- A backup exists and nobody has restored it, or the restore time is unknown.
- RTO or RPO is requested, quoted in a contract, or missing for a critical journey.
- A disaster-recovery strategy — backup and restore, pilot light, warm standby or active/active — is being chosen or reviewed.
- Autoscaling, warm capacity, burst limits or scale-in behavior is undecided.
- A quota, service limit or regional capacity constraint could block growth or failover.
- A dependency failure, retry storm or partial-region outage has occurred and the design must change.

### Read-only boundary

This skill inspects, models and specifies. It does not run a restore, promote a replica, shift traffic, raise a quota, resize a pool or delete a backup. Those actions belong to the user or an approved pipeline. "Verified" means the user produced the provider's output or a drill record; a design that has never run is a hypothesis.

## When not to use

- **Application SLOs, error budgets and alert thresholds.** Use `reliability`; this skill consumes the target and covers the cloud failure domains beneath it.
- **Deployment strategy, rollout verification and release health.** Use `devops-deployment`.
- **Rolling back a specific release.** Use `reliability-rollback`.
- **Active user harm and incident command.** Use `reliability-incident-response`; return here for the durable fix.
- **Provider cost optimization, commitments and rightsizing for price.** Use `cloud-cost`; this skill states the reliability cost of a choice, not the bill.
- **Provider, region and service selection from scratch.** Use `cloud` and `cloud-architecture`.
- **IAM, private networking and encryption.** Use `cloud-security`; cross-region replication still needs its key and trust design checked there.
- **Kubernetes workload availability, probes, PDB and HPA.** Use `kubernetes-workloads` and `kubernetes-operations`.
- **Database engine replication, consistency and migration semantics.** Use `database` and `database-migrations`.
- **Executing chaos or load experiments.** Use `reliability-resilience-testing` (planned) when available; this skill defines the scenario and acceptance evidence.

## Project discovery

Cloud reliability behavior is service-, region- and plan-specific. Establish the provider, region, zone model and service tier before advising; do not assume a service is regional, zone-redundant or backed up by default.

| Area | Evidence to collect |
|---|---|
| Workload and tiers | Services, critical journeys, internal dependencies, acceptable degradation and the owner of each tier. |
| Provider and placement | Provider, account, region, zones used, whether each resource is zonal, zone-redundant, regional or global. |
| Failure domains | Shared compute, network, identity, DNS, key service, control plane, data store, third party and human operator. |
| Data protection | Backup service and policy, snapshot frequency, point-in-time recovery, replication, retention, immutability, cross-account and cross-region copies. |
| Objectives | RTO and RPO per tier, who approved them, and the last measured result against them. |
| DR strategy | Backup and restore, pilot light, warm standby or active/active; what is pre-provisioned and what must be created at failover. |
| Failover mechanics | Health checks, DNS or global traffic manager, promotion procedure, split-brain risk, and whether the path uses data-plane or control-plane operations. |
| Scaling | Autoscaling rules, minimum and maximum capacity, warm pools, scale-in behavior, cold-start time and load balancer draining. |
| Quotas and limits | Account, region and zone quotas for compute, network, storage, IP addresses and the DR region; current usage and headroom. |
| Detection | Metrics, health checks, synthetic probes, dependency dashboards, alert routing and who is on call. |
| Recovery assets | Runbooks, access for the recovery team, out-of-band communication, artifact and infrastructure reproducibility. |
| Constraints | Budget for standby capacity, data residency, maintenance windows, change freezes and the risk owner. |

If the zone model, backup policy or quota usage cannot be read, mark the affected claim `unverified` and say which decision it blocks.

## Workflow

1. **Classify the workload and its tiers.** Name the critical journeys and what degradation is acceptable. A reliability design without a tier cannot decide where to spend.
2. **Map failure domains and shared fate.** For each component record whether it is zonal, zone-redundant, regional or global, and which other components fail with it. Two "independent" services on one database or one NAT gateway are one domain.
3. **Record RTO and RPO.** Use the approved number; if none exists, write `unset` and name who must set it. Do not invent a target, and do not treat a vendor SLA as your RTO.
4. **Layer data protection.** Distinguish backup from replication from point-in-time recovery. Replication copies corruption and deletion; only versioned, immutable or point-in-time backups let you go back. Keep at least one copy outside the account and region that could be compromised.
5. **Prove restore before promising recovery.** Restore into an isolated account or network, measure elapsed time and recovered data, start the application against it, and record the result. Backup job success is not restore evidence.
6. **Choose the DR strategy against the objective.** Match cost and complexity to RTO/RPO: backup and restore, pilot light, warm standby, or multi-site active/active. State what is pre-created, what must be scaled, and which step depends on a control plane that may be unavailable.
7. **Design failover and failback.** Name the trigger, the decision owner, the traffic mechanism, the data promotion step, the split-brain guard and the failback path. Prefer data-plane operations for the critical switch. Rehearse both directions.
8. **Model scaling honestly.** Establish baseline, peak, burst and growth. Test scale-out latency including image pull, boot, warm-up and health-check delay. Test scale-in for connection draining and data rebalancing. Autoscaling is a dependency, not a guarantee.
9. **Inventory quotas and capacity.** List the quotas that the workload and its failover consume at account, region and zone scope. Record current usage and the headroom needed for zone loss and region failover. Request increases before the drill, not during the incident.
10. **Map dependency failure behavior.** For each synchronous dependency define timeout, retry budget, circuit breaking, fallback and the user-visible result. Check that retries cannot amplify a partial outage, and that the degraded mode has capacity.
11. **Drill and record.** Run a restore, a zone-failure simulation or a traffic shift appropriate to the tier, with a stop condition and an observer. Record date, scope, measured RTO/RPO, surprises and follow-up owners.
12. **Report and hand off.** State the failure-domain map, objectives, evidence, quota headroom, unexercised paths and the exact action the user must take.

### Strategy selection

| Strategy | What runs in the recovery site | Recovery characteristics | Watch for |
|---|---|---|---|
| Backup and restore | Data only; infrastructure recreated | Slowest; depends on infrastructure reproducibility and restore time | Untested restore; missing infrastructure-as-code; key and secret availability |
| Pilot light | Data replicated; core infrastructure present but scaled down or off | Faster than restore; still needs scale-out | Whether "off" means deleted; quota for the scale-out |
| Warm standby | Scaled-down but serving-capable copy | Can take traffic immediately at reduced capacity | Capacity of the reduced copy; data lag; configuration drift |
| Multi-site active/active | Full capacity in more than one region | Near-continuous availability for regional loss | Data conflict strategy; cost; blast radius of a bad change to both sites |

### Failure-domain checklist

| Domain | Question | Evidence |
|---|---|---|
| Instance or pod | Does losing one reduce capacity below peak? | Redundancy count and drain behavior |
| Zone | Is the resource zonal, and is there capacity in the remaining zones? | Placement, zone-redundant option, headroom |
| Region | Which resources are single-region, including DNS, keys and logs? | Regional inventory and replication |
| Account | Can a compromised or misconfigured account take the recovery path with it? | Separate account, cross-account backup |
| Control plane | Does failover depend on an API that may be degraded? | Data-plane alternative or pre-provisioned capacity |
| Dependency | What happens when a managed service, DNS or third party is slow or down? | Timeout, fallback, degradation test |
| Data | Can you recover from corruption or deletion, not only from hardware loss? | Point-in-time or immutable backup and restore date |
| Human | Who decides, who has access, and can they reach the runbook? | Named owner and out-of-band access |

## Correctness, security, performance and cost

**Correctness**

- A backup is a claim until a restore produces usable data and the application starts. Record the restore, not the job status.
- Replication is not backup. It preserves the latest state, including a bad migration or a malicious delete; pair it with point-in-time or immutable copies.
- Failover must avoid split brain. Define the write winner before the event, and make promotion idempotent.
- Restore order matters: identity, network, keys, data, then compute. A restore that cannot decrypt or authenticate has not recovered.
- Test failback as deliberately as failover; a failed failback leaves you in the expensive site.

**Security**

- Recovery environments need the same authorization, encryption and audit as production. A DR copy with weaker controls becomes the attack path.
- Backups contain sensitive data and often credentials. Encrypt with a key that survives the primary region's loss, restrict restore rights, and log restores.
- Do not widen IAM, network or key permissions to make failover work; request the specific grant with an owner.
- Verify that the recovery account's trust and key policy still allow the workload; a cross-account backup is useless if the key is in the failed account.
- Preserve audit logs through the event; a log destination inside the failed region is not evidence.

**Performance**

- Cross-zone and cross-region traffic changes latency and cost. Measure the user-visible effect of synchronous replication and of failing over.
- Autoscaling reacts after the signal. Boot, image pull, warm-up and health-check delay determine whether it helps during a spike.
- Degraded mode must fit in remaining capacity: if one zone absorbs all traffic, the survivors need headroom for it.
- DNS TTL and connection reuse determine how fast traffic actually moves; a low TTL is not a failover plan on its own.

**Cost**

- Standby capacity is an insurance premium. State the reliability benefit per tier and hand price optimization to `cloud-cost`.
- Cross-region replication, retained backups, data transfer and duplicate non-production environments are recurring costs; do not remove them to hit a target without naming the reliability loss.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Green backup, failed restore | Backup jobs succeed; restore fails or is never tried | Restore into isolation, fix the cause, record measured RTO |
| Replication mistaken for backup | Corruption or deletion appears in every copy | Add point-in-time or immutable backup; test recovery to before the event |
| Quota blocks failover | Scale-out fails in the recovery region during the drill | Raise quota ahead, reserve capacity, add quota monitoring |
| Autoscaling dependency | Recovery relies on an API that is degraded | Pre-provision static capacity for the critical tier |
| Hidden shared fate | Two services fail together through one database, NAT or identity provider | Redraw by failure domain and duplicate or remove the shared component |
| Zone mapping mismatch | "Zone 1" means different physical zones across subscriptions | Use provider zone-mapping data, not zone numbers |
| DNS or traffic switch too slow | TTL and cached connections keep sending traffic to the failed site | Lower TTL ahead, use a global traffic layer, test the switch |
| Split brain | Both sites accept writes during failover | Define the winner, fence the loser, make promotion idempotent |
| DR environment drift | Recovery copy lacks the current configuration or secrets | Deploy from the same pipeline and artifacts; test parity |
| Untested failback | Return to the primary fails or loses data | Rehearse failback with the same rigor and a data-reconciliation step |
| Permanent standby cost | Warm capacity is over-provisioned for the tier | Right-size per tier and hand cost decisions to `cloud-cost` |
| Unowned runbook | Nobody knows who declares disaster or has access | Name the owner, publish out-of-band, rehearse contact |

When blocked, report which failure domain, backup, quota or drill could not be inspected, what risk remains, and which access or decision would unblock it. Never describe an unexercised failover or restore as working.

## Verification and completion criteria

These are checks for the user or an approved environment; record the date, scope and measured result.

- **Restore:** a backup restores into an isolated environment, the application starts, row or object counts match expectation, and elapsed time is recorded against RTO.
- **Recovery point:** the restored state matches the intended RPO, and the gap is explained.
- **Zone failure:** losing one zone leaves enough capacity, and the provider's placement shows the workload actually spans zones.
- **Region loss:** the chosen strategy can be invoked, with pre-provisioned capacity or a measured scale-out, and traffic moves within the stated RTO.
- **Failback:** the return path is exercised or explicitly marked `not rehearsed`.
- **Quotas:** the quotas consumed by normal peak and by failover are listed with current usage and approved headroom.
- **Scaling:** scale-out and scale-in are tested, including boot and warm-up time, and the maximum is not below forecast peak.
- **Dependencies:** every synchronous dependency has a timeout, retry policy, fallback and owner.
- **Detection:** a synthetic failure reaches the named channel and the on-call owner.

Complete when each critical tier has an approved RTO/RPO or an explicit `unset`, restore and failover have evidence or are marked unexercised, quota headroom covers the failure scenario, dependency behavior is documented, and the remaining risk has an owner.

## Related first-party skills

If a named skill is planned, apply this skill's method and record the gap rather than inventing its procedure.

- `cloud` — provider, region and account model.
- `cloud-architecture` — topology and managed-service selection that this skill stress-tests.
- `cloud-security` — isolation, keys and audit for backups and the recovery account.
- `cloud-cost` — price of standby, replication, retention and cross-region transfer.
- `reliability` — SLOs, error budgets and the service-level target this design serves.
- `reliability-incident-response` — command during an outage; this skill prepares the recovery path.
- `reliability-rollback` — returning a release to a known-good artifact.
- `reliability-disaster-recovery` (planned) — deeper application-level DR procedure when available.
- `reliability-resilience-testing` (planned) — fault and load experiments that prove the behavior.
- `devops-deployment` — rollout verification and release health.
- `devops-infrastructure` — reproducible infrastructure and change review for the recovery site.
- `observability`, `observability-metrics`, `observability-reliability` — health signals, dependency dashboards and alerting.
- `database`, `database-migrations` — engine replication, consistency and restore semantics.
- `kubernetes-workloads`, `kubernetes-operations` — in-cluster availability, autoscaling and capacity.
- `terraform-*` — infrastructure state and module mechanics for the recovery environment.

## External recommendations

None. Failure domains, RTO/RPO and recovery procedures depend on the workload's topology, provider region model and risk tolerance, so no external recommendation can supply them. The first-party fallback is this skill and its references. Do not bundle third-party runbooks, chaos scripts or DR templates; cite the provider's current documentation and verify it against the detected region and service tier.

## Sources

- AWS, *Reliability Pillar — AWS Well-Architected Framework*, living — quotas, network topology, failure isolation, backup, testing and DR planning. https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html — accessed 2026-12-08.
- AWS, *Disaster Recovery Options in the Cloud*, living whitepaper — backup and restore, pilot light, warm standby, multi-site active/active; control-plane versus data-plane failover. https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html — accessed 2026-12-08.
- AWS, *AWS Backup* documentation, living — centralized backup, cross-Region and cross-account copies, restore. https://docs.aws.amazon.com/aws-backup/ — accessed 2026-12-08.
- Microsoft, *What Are Azure Availability Zones?*, updated 2026-12-08 — zone-redundant versus zonal resources, logical-to-physical zone mapping. https://learn.microsoft.com/en-us/azure/reliability/availability-zones-overview — accessed 2026-12-08.
- Microsoft, *What is Azure Backup?*, updated 2026-09-16 — vaults, policy, soft delete, immutability and redundancy options. https://learn.microsoft.com/en-us/azure/backup/backup-overview — accessed 2026-12-08.
- Google Cloud, *Disaster recovery planning guide*, living — business impact analysis, RTO/RPO, cold/warm/hot patterns and DR testing. https://cloud.google.com/architecture/dr-scenarios-planning-guide — accessed 2026-12-08.
- Google Cloud, *Backup and DR overview*, living — backup vaults, plans, rules, immutability and CMEK. https://cloud.google.com/backup-disaster-recovery/docs/concepts/backup-dr — accessed 2026-12-08.
- Google Cloud, *Quotas overview*, living — allocation, rate and concurrent quotas; project, folder, organization and location scope. https://cloud.google.com/docs/quotas/overview — accessed 2026-12-08.
- NIST, *SP 800-34 Rev. 1, Contingency Planning Guide for Federal Information Systems*, 2010-11 — business impact analysis and contingency planning. https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final — accessed 2026-12-08.

Availability-zone counts, supported services, quota values and failover behavior differ by region and plan. Confirm the detected provider's current documentation; no restore, failover or quota change was executed for this revision.

## Reference map

| File | Load when |
|---|---|
| [Failure domains](references/failure-domains.md) | You are mapping zones, regions, shared fate and control-plane dependencies. |
| [Backup and DR](references/backup-and-dr.md) | You need backup design, restore evidence, RTO/RPO or a DR strategy decision. |
| [Scaling and quotas](references/scaling-and-quotas.md) | You are sizing capacity, testing autoscaling or checking quota headroom. |
| [Failure modes](references/failure-modes.md) | A restore, failover, quota or capacity problem is in front of you. |
| [Sources](references/sources.md) | You need the dated register or the provider and standard boundaries. |
