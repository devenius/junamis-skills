# Failure modes

## When to load this reference

Load when a restore, failover, scaling event, quota limit or capacity problem is already happening or has just been attempted. Use it to diagnose and recover; use the main skill for design and the other references for deeper procedure.

## Diagnosis table

| Failure | Symptom | Likely cause | Recovery |
|---|---|---|---|
| Backup green, restore fails | Job history is clean; restore errors or is never attempted | Corrupt backup, missing key, wrong engine version, insufficient quota | Restore into isolation, fix the cause, record measured RTO |
| Restore succeeds, application fails | Data is present but the service cannot start | Missing identity, secret, key, schema version or network path | Restore dependency order, not data alone |
| Replication copies corruption | Bad data appears in every region | Replication treated as backup | Recover from point-in-time or immutable backup; add one |
| Deleted backup | Recovery points are missing | Retention too short, admin deletion, no immutability | Restore what remains, add lock and separate account |
| Quota blocks scale-out | Capacity stops at a limit during peak or drill | Unchecked quota, new instance family, new region | Raise quota, reserve capacity, add monitoring |
| Autoscaling does not help | Latency stays high while desired capacity rises | Boot or warm-up longer than the spike, image pull, health-check delay | Warm pool, earlier trigger, smaller units |
| Zone loss takes the service down | Remaining zones cannot absorb load | Zonal placement, single-zone dependency, no headroom | Re-place resources, add zones, reserve capacity |
| Region failover too slow | RTO exceeded during a drill | Control-plane dependency, manual steps, DNS TTL, data promotion | Pre-provision, data-plane switch, rehearse |
| Split brain | Both sites accept writes | No write winner or fencing | Fence the loser, reconcile data, make promotion idempotent |
| Failback fails | Returning to the primary breaks or loses data | Schema or data moved, replication direction wrong | Plan reconciliation, rehearse failback |
| DR environment drift | Recovery site lacks current config or access | Separate manual configuration, stale secrets | Deploy from the same pipeline and artifacts |
| Capacity ceiling reached | Service degrades earlier than forecast | Maximum set below peak, shared dependency saturated | Raise ceiling, fix the bottleneck, test the ceiling behavior |
| Metric source unavailable | Autoscaler holds or drops capacity | Monitoring dependency failure | Define fallback capacity and test it |
| Unowned recovery | Nobody declares disaster or has access | Runbook and access not maintained | Name owner, publish out-of-band, test access |
| Unverified claim | "It will fail over" with no drill | Design assumed to work | Mark `not rehearsed`, schedule a drill |

## First response by failure type

**Restore or data-loss event**

1. Stop writes to the affected store where safe; preserve the current state for diagnosis.
2. Identify the last known-good point and the recovery point actually available.
3. Restore into isolation and validate before redirecting production.
4. Record the data gap against RPO and notify the data owner.
5. Add the missing control: immutability, point-in-time, cross-account copy or restore automation.

**Zone or region event**

1. Confirm the scope from the provider's status and your own probes, not from a single alert.
2. Shift traffic only if the target has capacity and current data.
3. Protect the write winner; fence the other site.
4. Watch for retry storms and queue backlog during recovery.
5. Decide failback separately, with a reconciliation plan.

**Quota or capacity event**

1. Identify the exact quota, its scope and current usage.
2. Free capacity by removing unused resources where safe, or fail over to a scope with headroom.
3. Request the increase with a business justification and record the approved value.
4. Add an alert at a threshold below the limit, not at the limit.

**Scaling failure**

1. Compare desired versus actual capacity and the time spent waiting.
2. Check quota, image availability, subnet IP space, instance availability and health-check timing.
3. Confirm the metric source is healthy.
4. Decide whether the ceiling behavior (queue, degrade, fail) is acceptable.

## Reporting a blocked review

State which backup, quota, region, drill or dependency could not be inspected; which claim is therefore `unverified`; the risk that remains; and the access or decision needed. Do not fill the gap with a plausible number. An invented RTO is worse than `unset` because it gets believed.

## Prevention rules

- Restore on a schedule and measure the clock.
- Keep one copy outside the region and account, with an independent key and immutability.
- Treat replication as availability, not as recovery.
- Inventory quotas by scope, including the recovery region.
- Reserve capacity for the critical tier instead of relying on autoscaling during an event.
- Prefer data-plane failover; pre-provision what the control plane would otherwise create.
- Rehearse failback and record the result.
- Give every recovery step an owner and every unexercised path a label.

## Sources

- AWS, *Reliability Pillar — AWS Well-Architected Framework*, living — failure management and testing — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html — accessed 2026-12-08.
- AWS, *Disaster Recovery Options in the Cloud*, living — strategy limits, control-plane dependency, DR-region quota — https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html — accessed 2026-12-08.
- Microsoft, *What is Azure Backup?*, updated 2026-09-16 — soft delete, immutability, vault isolation — https://learn.microsoft.com/en-us/azure/backup/backup-overview — accessed 2026-12-08.
- Google Cloud, *Backup and DR overview*, living — vault immutability and retention — https://cloud.google.com/backup-disaster-recovery/docs/concepts/backup-dr — accessed 2026-12-08.
- Google Cloud, *Quotas overview*, living — quota types, scope and exhaustion behavior — https://cloud.google.com/docs/quotas/overview — accessed 2026-12-08.
- NIST, *SP 800-34 Rev. 1*, 2010-11 — contingency planning and testing — https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final — accessed 2026-12-08.
