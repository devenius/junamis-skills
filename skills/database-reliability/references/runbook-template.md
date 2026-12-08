# Recovery runbook template

## When to load this reference

Load when writing or reviewing a restore, PITR or failover runbook, or when capturing evidence from a drill. Adapt the commands to the detected engine; never paste a command whose target you have not verified.

## Required sections

| Section | Content |
|---|---|
| Purpose and scope | Which dataset, environment and failure this runbook covers |
| Requirements | RPO, RTO, retention, residency and the owner who accepts the numbers |
| Preconditions | Access, credentials, network path, workspace, approvals |
| Triggers | The symptoms that justify running this procedure |
| Decision points | Restore, PITR, failover, do nothing; who decides |
| Procedure | Numbered commands with the expected output at each step |
| Verification | Queries and smoke tests that prove the recovered state |
| Abort conditions | What makes the operator stop and escalate |
| Communication | Channel, cadence, audience and who declares resolution |
| Rollback / containment | How to stop or reverse, and what is lost if reversed |
| Evidence capture | What to record, where, and for how long |
| Ownership and review | Author, reviewer, last drill date, next review date |

## Procedure skeleton

1. **Confirm the incident and the target.** State the failure, the target time or instance, and who authorized the action.
2. **Stop writes if required.** Fence the primary or put the application into maintenance; record when.
3. **Protect the current state.** Snapshot or copy the existing data directory and logs if space allows, for post-incident analysis.
4. **Select the artifact.** Record backup identifier, timestamp, engine version and location.
5. **Restore to a new target.** Use a fresh instance, directory or host. Never overwrite the primary.
6. **Replay to the target.** Apply logs with the exact target parameter chosen.
7. **Verify.** Run the verification list; do not proceed on exit code alone.
8. **Cut over.** Repoint clients through the discovery layer; watch error rate and lag.
9. **Rejoin or rebuild.** Return the old primary only after it is fenced and resynchronized.
10. **Record and communicate.** Capture times, commands, deviations and residual risk.

## Abort conditions

- The artifact is older than the RPO allows and the owner has not accepted the loss.
- The log chain is incomplete at the target.
- The target instance is not isolated, or its identity is uncertain.
- Verification fails on schema, counts or constraints.
- The old primary may still accept writes.
- A required credential or approval is missing.

On abort: stop, leave the target in place for diagnosis, communicate, and escalate. Do not improvise a wider permission or a second concurrent restore.

## Evidence record

```text
Incident / drill id:
Date and operator:
Engine, version, topology, provider:
Trigger and authorization:
Artifact id, timestamp, location:
Target instance and isolation:
Start time, serving time, elapsed:
Recovery target and method:
Verification queries and observed results:
Data loss observed (rows, time window):
Deviations from this runbook:
Follow-up actions and owners:
```

Store the record where the team can find it, excluding secrets and sensitive row values.

## Drill schedule

Choose a cadence from risk and change rate, then keep it:

- After any change to backup tooling, topology, engine major or provider.
- At least as often as the retention window would make an undetected failure unrecoverable.
- Before a launch or a peak season that raises impact.
- After an incident that exercised the path for real.

A drill counts only when it restored the actual artifact and verified data. Tabletop walkthroughs are useful for decision-making but are not restore evidence.

## Review checklist

- [ ] Every command has a verified target and an expected result.
- [ ] Access uses named accounts, not shared superuser credentials.
- [ ] Abort conditions are explicit and reachable.
- [ ] The verification step checks data, not only process start.
- [ ] The runbook states what is lost, and who accepts it.
- [ ] The last drill date and result are recorded.
- [ ] Monitoring and alerts match the procedure.

## Sources

- Google SRE Book, *Emergency Response* and *Managing Incidents*: https://sre.google/sre-book/managing-incidents/ (accessed 2026-12-08).
- NIST, *SP 800-34 Rev. 1*, contingency planning guide: https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final (accessed 2026-12-08).
- PostgreSQL 19, *Continuous Archiving and Point-in-Time Recovery*: https://www.postgresql.org/docs/19/continuous-archiving.html (accessed 2026-12-08).
- MySQL 8.4 Reference Manual, *Backup and Recovery*: https://dev.mysql.com/doc/refman/8.4/en/backup-and-recovery.html (accessed 2026-12-08).
