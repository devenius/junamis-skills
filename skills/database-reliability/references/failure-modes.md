# Database reliability failure modes

## When to load this reference

Load when a backup, restore, replica or failover has failed or is suspect, or when deciding whether to restore, promote or rebuild during degraded operation.

## Decision tree

1. **Is the primary serving?** If yes and degradation is partial, protect data first: stop destructive jobs, snapshot the current state, and defer the restore.
2. **Is data missing or corrupt?** Determine the first bad time, then choose the recovery target before the corruption.
3. **Is the primary unreachable?** Check whether a replica is current enough for the RPO. If not, refuse automatic promotion and escalate.
4. **Is there a second writer?** Fence one node before any recovery or promotion. Split brain compounds every later step.
5. **Do you have a verified artifact and a log chain?** If either is missing, the recovery path changes; state the loss.

## Backup and artifact failures

| Failure | Detection | Recovery |
|---|---|---|
| Backup job silently stopped | Backup-age alert or missing artifact | Fix the schedule, take a fresh backup, verify it |
| Artifact truncated or corrupt | Restore fails or verification fails | Use an earlier artifact; investigate storage and transfer |
| Wrong version | Restore refuses or behaves unexpectedly | Match engine major; use a compatible artifact or upgrade path |
| Missing roles, extensions or config | Objects exist but cannot be used | Include them in the backup; recreate under change control |
| Encrypted artifact, lost key | Data unreadable | Key custody and separate backup; otherwise the data is lost |
| Backup copied only within one account | Loss of the account loses everything | Cross-account or cross-region copy, tested independently |

## Restore failures

| Symptom | Likely cause | Action |
|---|---|---|
| Recovery stops asking for a log file | Archive gap or retention too short | Check archive and retention; choose an earlier base or accept loss |
| Recovery reaches wrong time | Bad target, clock skew, wrong timeline | Re-run from base with a corrected target; do not patch data |
| Restore is far slower than RTO | Network, disk, replay volume, indexing | Measure the phase; optimize the path; re-baseline the RTO |
| Target is not isolated | Ambiguous host or credentials | Stop; create a named isolated target and retry |
| Application fails after restore | Missing config, roles, extensions, secrets | Complete the restore checklist; verify before cutover |
| Sequences behind | Restored values lower than current data | Reset sequences to max+1 and verify inserts |

## Replication failures

| Failure | Detection | Recovery |
|---|---|---|
| Lag growing | Replay position or time lag alert | Find the blocker (long query, I/O, network), remove it, verify catch-up |
| Replica cannot catch up | Required log no longer available | Rebuild from a base backup; do not guess |
| Disk full from retained logs | Log or slot size alert | Add space, fix or drop the consumer deliberately |
| Promotion loses writes | Asynchronous tail beyond last replicated position | Disclose the window; reconcile from application records if possible |
| Split brain | Two nodes accepting writes | Fence one, choose authority, rebuild, reconcile conflicting rows |
| Rejoin divergence | Former primary has extra writes | Rewind or rebuild; never let it rejoin with divergent state |

## Operational mistakes

- Rehearsing against the primary or a shared staging database.
- Treating a replica as a backup and never testing an independent copy.
- Promoting the most available replica rather than the most current one.
- Forgetting client reconnection, DNS or connection-pool refresh after failover.
- Not monitoring restore age, only backup age.
- Assuming managed PITR covers a longer window than it does.
- Copying SQLite files while the application is writing.
- Reporting a backup as proven when no restore has run.

## Post-recovery reconciliation

After any recovery that lost or duplicated writes:

1. Identify the affected time window from logs and application records.
2. List missing or conflicting business operations (orders, payments, messages).
3. Reconcile with the authoritative external system where one exists.
4. Record the reconciled items and the residual uncertainty.
5. Disclose to the owner and, where required, to customers or regulators.

A database restore is not the end of the incident; application-level consistency is.

## Reporting

State the mechanism, the artifact, the target, the measured duration, the verification output and the data-loss window. Mark every unexecuted step `unverified`. Never present an estimated recovery time or a successful failover that was not observed.

## Sources

- PostgreSQL 19, *Continuous Archiving and Point-in-Time Recovery* and *Failover*: https://www.postgresql.org/docs/19/continuous-archiving.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Replication Troubleshooting*: https://dev.mysql.com/doc/refman/8.4/en/replication-problems.html (accessed 2026-12-08).
- MongoDB documentation, *Replica Set Rollbacks*: https://www.mongodb.com/docs/manual/core/replica-set-rollbacks/ (accessed 2026-12-08).
- SQLite documentation, *Write-Ahead Logging*: https://sqlite.org/wal.html (accessed 2026-12-08).
- Google SRE Book, *Data Integrity*: https://sre.google/sre-book/data-integrity/ (accessed 2026-12-08).
