# Backup and disaster recovery

## When to load this reference

Load when you are designing backup policy, choosing a DR strategy, setting or validating RTO and RPO, proving a restore, or deciding whether replication is sufficient protection. Load when someone says "we have backups" and cannot show a restore.

## Definitions that prevent confusion

| Term | Meaning | Not the same as |
|---|---|---|
| RTO | Maximum acceptable time to restore service | Vendor SLA, or time to detect |
| RPO | Maximum acceptable data loss measured in time | Replication lag alone |
| Backup | A recoverable copy at a point in time | Replication of current state |
| Replication | Continuous copy of the latest state | Protection from corruption or deletion |
| Point-in-time recovery | Restore to a chosen moment | Snapshot taken on a schedule |
| Failover | Moving service to a recovery site | Failback, which returns it |
| Restore drill | A measured recovery exercise | A green backup job |

RTO and RPO are business decisions. If no approved value exists, record `unset` and name the decision owner; do not infer a target from the provider's SLA.

## Backup design table

| Question | Decision to record | Consequence if skipped |
|---|---|---|
| What is protected? | Every store, including caches that hold durable state, queues, search indexes and analytics copies | A "stateless" service turns out to hold the only copy |
| How often? | Frequency that satisfies RPO, including during peak change | RPO cannot be met even when restores work |
| How long retained? | Operational, legal and investigation windows, with tiering | Evidence or recovery points expire early |
| Where? | Separate region and preferably separate account | A regional or account event takes the backups too |
| Immutable? | Object lock, vault retention or equivalent | Ransomware or an administrator deletes the backups |
| Encrypted with which key? | Key that survives the loss of the primary region and account | Backups exist but cannot be decrypted |
| Who can restore? | Named role, break-glass path and approval | Nobody can restore during the event |
| How verified? | Restore drill cadence, scope and acceptance | The first restore is the real incident |

## Strategy comparison

| Strategy | Data | Infrastructure | RTO profile | Main dependency |
|---|---|---|---|---|
| Backup and restore | Backed up and copied | Recreated from code | Longest | Infrastructure reproducibility, restore speed, quota |
| Pilot light | Replicated | Core present, scaled down or off | Medium | Scale-out capacity and time |
| Warm standby | Replicated | Scaled-down but serving | Short | Reduced-capacity behavior and data lag |
| Multi-site active/active | Replicated, conflict strategy defined | Full in more than one region | Near-continuous | Data consistency, cost, correlated change risk |

Choose the least complex strategy that meets the approved objective. A strategy that meets RTO on paper but depends on an untested control plane does not meet it.

## Restore drill protocol

1. **Define scope.** One store, one application or one full tier. Write the expected recovery point and maximum time.
2. **Isolate.** Restore into a separate account, project or network so the drill cannot damage production or reuse production trust.
3. **Record the clock.** Start when the decision to restore is made, not when the restore API returns.
4. **Restore in dependency order.** Identity and access, network, keys and secrets, data, then compute and application.
5. **Validate data.** Row counts, checksums, referential integrity, recent-write presence, and the expected gap against RPO.
6. **Start the application.** Point a test instance at the restored data and exercise a critical read and write.
7. **Measure and compare.** Record elapsed time, data loss and every manual step against the runbook.
8. **Fix and repeat.** Update the runbook and automation; schedule the next drill.

A restore that only proves the file exists is not a drill.

## Failover and failback

- Name the trigger, the decision owner and the communication channel before the event.
- Prefer a data-plane traffic switch over creating infrastructure through a control plane.
- Define the write winner and fence the loser to avoid split brain.
- Make promotion idempotent; a retried failover must not create a second primary.
- Check that the recovery environment has the same IAM, network, key and audit controls as production.
- Plan failback with a data reconciliation step, not a simple DNS switch back.
- Record what was intentionally not failed over.

## Common false assurances

| Claim | Why it is insufficient |
|---|---|
| "Backups are enabled" | No restore, no measured RTO, unknown key |
| "We replicate to another region" | Copies corruption and deletion; no point-in-time recovery |
| "The provider guarantees durability" | Durability is not backup, and not protection from operator error |
| "The DR runbook exists" | Never executed, possibly stale, access unverified |
| "We tested last year" | Configuration and dependencies changed since |
| "RTO is one hour" | No measured restore, no capacity reservation, no quota check |

## Verification checklist

- Backup policy covers every durable store and names exclusions with a reason.
- At least one copy is outside the primary region and account, with an independent key.
- A restore produced usable data and the application started; date and duration are recorded.
- RTO and RPO are compared with the approved values, and the gap is explained.
- Failover and failback were exercised or marked `not rehearsed` with the risk stated.
- Restore access is tested by the people who would need it, not only by the backup administrator.
- Quota and capacity exist for the recovery environment.

## Sources

- AWS, *Disaster Recovery Options in the Cloud*, living whitepaper — strategies, replication versus backup, testing — https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html — accessed 2026-12-08.
- AWS, *Reliability Pillar — AWS Well-Architected Framework*, living — back up data and plan for DR — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html — accessed 2026-12-08.
- Microsoft, *What is Azure Backup?*, updated 2026-09-16 — vaults, policy, soft delete, immutability, redundancy — https://learn.microsoft.com/en-us/azure/backup/backup-overview — accessed 2026-12-08.
- Google Cloud, *Backup and DR overview*, living — backup vaults, plans, immutability, CMEK — https://cloud.google.com/backup-disaster-recovery/docs/concepts/backup-dr — accessed 2026-12-08.
- Google Cloud, *Disaster recovery planning guide*, living — RTO/RPO, cold/warm/hot patterns, testing — https://cloud.google.com/architecture/dr-scenarios-planning-guide — accessed 2026-12-08.
- NIST, *SP 800-34 Rev. 1*, 2010-11 — business impact analysis and contingency planning — https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final — accessed 2026-12-08.
