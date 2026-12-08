# Backup and PITR

Load this when planning, sizing or rehearsing backup and point-in-time recovery.

## What "backup" must mean

A backup is a timestamped, restorable capture. It is unproven until restored and queried. Record:

- method (logical dump, filesystem snapshot, managed continuous backup);
- timestamp and consistency point;
- destination, encryption and access control;
- retention;
- last restore date and result, with the time it took.

## Methods

| Method | Consistency | Use | Caveats |
|---|---|---|---|
| `mongodump` / `mongorestore` | Not point-in-time unless `--oplog` | Small/medium logical backups, cross-version moves. | Slow at scale; `--oplog` captures a consistent replica-set view; `--gzip` saves space; indexes may be rebuilt. |
| Filesystem snapshot | Consistent if journal-consistent or under `fsyncLock` | Large self-hosted deployments. | `fsyncLock` blocks writes; must snapshot all data files and the journal; verify. |
| Oplog replay | Point-in-time after a base backup | PITR for self-hosted. | Needs the base plus a continuous oplog window that covers the target. |
| Atlas continuous backup / PITR | Managed | Atlas. | Window and limits depend on tier; verify in the console or docs. |

```bash
mongodump --uri="mongodb://host/?replicaSet=rs0" --oplog --gzip --archive=/backup/dump.gz
mongorestore --uri="mongodb://restore-host/" --gzip --archive=/backup/dump.gz --oplogReplay
```

`--oplog` on a replica set captures changes during the dump so the restore is point-in-time consistent. Without it, a live dump is not consistent.

## Oplog window

- The oplog is a capped collection. Its window is the time it covers, not a guarantee that a backup can replay forever.
- Size for the longest secondary outage and the PITR target. `oplogSizeMB` at creation; `replSetResizeOplog` to change.
- Monitor window and lag. If a secondary falls behind the window it must resync.
- If the target timestamp is older than the window, PITR is impossible; restore the base and disclose the loss.

## Rehearsal

1. Restore into an isolated deployment (never over production).
2. Replay the oplog to a chosen timestamp if PITR is in scope.
3. Run application queries and integrity checks.
4. Measure RTO from start of restore to serving.
5. Record version and topology conversions (standalone to replica set).
6. Keep the evidence; state what was not tested.

## Security

- Backups contain all data; encrypt at rest and in transit, restrict access, and treat dumps like the database.
- Restore targets can leak production data into lower environments; scrub or restrict.
- A restore is destructive to the target; verify the connection string (host, database, environment) first and get explicit approval.

## Common failures

| Failure | Consequence | Fix |
|---|---|---|
| Dump without `--oplog` on a live set | Inconsistent snapshot | Use `--oplog` or a consistent snapshot. |
| Oplog window shorter than retention | Cannot PITR to the desired time | Resize; disclose the gap. |
| Never restored | Silent corruption or wrong version | Rehearse regularly and time it. |
| Restoring to a different FCV/topology | Failure or subtle behavior change | Convert and verify versions. |
| Restore over production | Data loss | Check target, isolate, require approval. |
| Unencrypted dump | Data exposure | Encrypt and access-control. |
