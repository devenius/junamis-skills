# RPO, RTO and restore

## Definitions that matter

- **RPO (recovery point objective)** — the maximum age of the data you may have to recover, measured backwards from the failure. It is a data-loss budget, not a backup schedule.
- **RTO (recovery time objective)** — the maximum time from the start of the disruption to the critical journey working again. Define the start point explicitly: detection, declaration or first customer impact. The honest start is first customer impact.
- **MTTR** — measured mean time to recover; an observation, not a target.
- **MTD / MTPD** — maximum tolerable downtime before the impact is unacceptable. RTO must be less than MTD, with margin.
- **Recovery point** — the timestamp of the data actually restored in a drill.

RPO and RTO are per data class and per journey. A payments ledger, a search index, a cache and an analytics warehouse do not deserve the same tier.

## Tiering

| Tier | Typical data | RPO | RTO | Strategy |
|---|---|---|---|---|
| 0 | System of record, safety or money | Near zero | Minutes | Synchronous or near-sync replication, hot standby, tested promotion |
| 1 | Core product state | Minutes | Under an hour | Async replication, warm standby, automated restore |
| 2 | Supporting state | Hours | Hours | Backups plus restore, pilot light |
| 3 | Derived, cache, index | Rebuildable | Rebuild time | Rebuild from source, no backup required |

The tier is a business decision. Your job is to make the cost and consequence of each option legible, not to pick the number for the owner.

## Backup versus replication versus snapshot

- **Backup** is an independent copy intended for restore. It protects against deletion, corruption, ransomware and operator error.
- **Replication** is a live copy for availability. It also copies mistakes unless delayed, immutable or versioned.
- **Snapshot** is point-in-time but often dependent on the same account, key or control plane.

A mature plan has at least one copy that is immutable, stored separately from the primary credentials, and tested for restore. The old "3-2-1" heuristic (three copies, two media, one off-site) is a starting point, not a compliance claim.

## Restore verification

A restore drill must produce usable data and a measured time.

1. **Select the artifact.** Record its identity, timestamp and size. Do not let the tool pick "latest" silently.
2. **Restore to isolation.** A separate account, network and identity domain. Restored data is production data.
3. **Measure wall-clock time.** From the decision to restore to the application serving the critical journey against restored data. Include DNS, secrets, configuration and dependency bring-up.
4. **Verify completeness.** Row counts against the source at the same timestamp, checksums for key tables, file counts.
5. **Verify integrity.** Foreign keys, uniqueness, application invariants and a sample of known business transactions.
6. **Verify usability.** Run the application's own read path and a smoke test. A database that starts is not a service that works.
7. **Record the gap.** `restore point` versus the target RPO; `restore duration` versus the target RTO.
8. **Destroy or retain per policy.** Wipe the isolated environment or keep it under the same controls as production.

A restore that takes six hours when the RTO is one is a finding, not a failure of the drill. The drill succeeded; the plan did not.

## Tool-neutral backup checks

These checks apply to every backup tool and repository, not only the one used in the drill. A tool can report success while any of them is false.

| Check | What to prove | Evidence to record |
|---|---|---|
| Restore verification | The artifact restores into isolation and the application reads it | Date, target, elapsed time, checksum and smoke test |
| 3-2-1 or better | Three copies, two media or systems, one off-host | Copy inventory with location, owner and age |
| Immutability / append-only | A compromised host cannot delete or encrypt the backups | Object lock or append-only credentials, retention window |
| Key custody | The key or passphrase survives the disaster being planned for | Offline escrow location and a decrypt test |
| RPO check | The restore point matches the stated RPO at failure time | Artifact timestamp versus target |
| RTO check | Decision-to-usable-service time is within target | Phase timings: detect, decide, restore, verify, shift |

Notes:

- A green backup job is not a restore. Verify with the tool's own check plus an application-level read.
- Immutability belongs to the destination and the credentials, not to the backup tool. A repository writable by the same account that runs production is not ransomware-resistant.
- The retention or object-lock window must outlast the time to detect a compromise, not just the next backup.
- 3-2-1 is a minimum heuristic. For tier 0, add an offline or air-gapped copy and geographic separation.
- Measure the restore point; do not infer it from the schedule. Measure RTO from first customer impact, including detection and decision.

Tool examples, only when the detected tool matches (confirm flags against the installed version):

| Tool | Integrity check | Restore to isolation |
|---|---|---|
| restic 0.20.0 (2026-11-19) | `restic check --read-data` | `restic restore <snapshot> --target <staging>` |
| Borg 1.4.5 (2026-07-18) | `borg check <repo>` | `borg extract <repo>::<archive> --target <staging>` |
| rclone 1.76.0 (2026-11-06) | `rclone check` or `rclone cryptcheck` | `rclone copy <remote>:<path> <staging>` |

The versions are the newest releases seen on 2026-12-09; the installed tool may differ.

## Choosing restore versus rebuild

- Restore the system of record: the exact data cannot be recreated.
- Rebuild derived data when a source of truth exists and rebuild is faster and safer than a restore.
- Rebuild caches always; do not spend a recovery window restoring them.
- Decide per data class and write the decision down. A mixed strategy is normal.

## Common measurement errors

- Reporting backup job duration as RTO.
- Reporting the replication lag at a quiet moment as RPO.
- Excluding the time to detect and decide.
- Restoring into the primary environment, which hides the capacity and identity problems of a real disaster.
- Counting a file-level copy as an application-level restore.
- Testing only the database and not the service that depends on it.

## Drill record template

```
Tier:
Data:
Target:            RPO <= __   RTO <= __
Owner:
Artifact:          id / timestamp / size
Environment:       isolated account / network
Started (decision): 
Service usable:     
Measured RTO:       
Restore point:      
Measured RPO:       
Integrity checks:   pass / fail / not run
Deviations:
Actions:            owner / date
Verdict:            verified / partially verified / unverified
```
