# Rehearsal, rollback and verification

Use before any migration is handed to the user, and when writing the rollback note and completion evidence.

## Rehearsal environment

Rehearse on a copy that resembles production in the ways that affect the change:

- same engine, major and minor version;
- same schema and indexes;
- production-like row counts, cardinality and skew in the affected tables;
- comparable hardware or at least comparable IO and CPU limits;
- the same migration tool and version;
- a representative connection pool and concurrent read/write load if lock behavior matters.

An empty or tiny database proves syntax only. Say that explicitly if it is all you have.

Sanitize copied data when it contains personal or regulated information. Do not copy production secrets, credentials or unredacted PII into a rehearsal environment.

## Rehearsal sequence

Run and record, in order:

1. Capture the starting schema and row counts.
2. Apply expand. Record duration, locks held, concurrent errors and replication lag.
3. Run the backfill at the chosen batch size. Record throughput, lag, disk/WAL growth and pause events.
4. Run the old application version's read and write paths.
5. Run the new application version's read and write paths.
6. Run the migration's verification queries.
7. Apply contract if it is part of this change. Record the same signals.
8. Exercise the rollback path: down migration, forward repair, application rollback or restore, whichever the plan names.
9. Re-apply forward and confirm the final state is reachable.

Where both versions cannot run at once in the rehearsal environment, simulate the old version with direct queries that mirror its reads and writes. State that this is a simulation.

Record actual timings. Do not extrapolate a production duration from a smaller copy without labeling it as a projection.

## Rollback taxonomy

Be precise about what "rollback" means:

| Mechanism | Restores schema | Restores data | Limits |
|---|---|---|---|
| Down migration | Sometimes, if written and supported | No, unless it explicitly reverses the data change | Often incomplete; not a substitute for restore |
| Forward repair migration | Yes, by moving forward | Only what it computes | Safer than a down migration when partial state exists |
| Application rollback | No | No | Requires the schema to still support old code |
| Restore from backup | Yes, to backup time | Yes, to backup time | Loses everything written after the backup; slow |
| Replica promotion/failover | Current schema | Current data | Only for availability failure, not a bad migration |

A destructive change (drop, truncate, irreversible type conversion, in-place overwrite) has no true rollback without a backup. Write that sentence in the handoff.

## Deciding the rollback plan

Ask:

1. Can the application roll back while the new schema is in place? If yes, the schema must remain backward compatible for the rollback window.
2. Can the schema roll back without losing writes that happened after deploy? Usually no; say so.
3. Is a backup recent enough to meet RPO, and has a restore been proven?
4. Is a forward repair faster and safer than a down migration?
5. Who decides to abort, and at what signal?

Prefer forward repair for partially applied, non-transactional DDL. Prefer application rollback plus a compatible schema over a data-losing down migration.

## Pre-run gate

Before the user runs anything in a shared environment, confirm:

- the migration history is in sync and no failed migration is pending;
- a backup exists and, where claimed, a restore has been tested;
- the migration runs with a bounded lock/statement timeout;
- the abort threshold and the person who calls it are named;
- monitoring is live for locks, lag, errors, latency and disk;
- the ordered commands and environment names are explicit;
- destructive steps have explicit approval.

## Verification queries

Adapt names and syntax to the engine. Examples:

```sql
-- rows still missing the new value
SELECT count(*) FROM affected_table WHERE new_column IS NULL;

-- old and new disagree for transformed rows
SELECT count(*) FROM affected_table
WHERE old_column IS DISTINCT FROM new_column;

-- orphaned references before adding a foreign key
SELECT count(*) FROM child c
LEFT JOIN parent p ON p.id = c.parent_id
WHERE c.parent_id IS NOT NULL AND p.id IS NULL;

-- duplicate business keys before a unique constraint
SELECT business_key, count(*) FROM affected_table
GROUP BY business_key HAVING count(*) > 1;
```

Also inspect the query plan for the main read path after the change, run the application test suite against the migrated copy, and smoke-test both versions where the deploy model allows.

## Evidence pack

Attach or summarize:

- classification and compatibility matrix;
- migration files and the exact commands, in order;
- rehearsal timings, lock observations and lag;
- row counts before and after, plus parity results;
- rollback mechanism and the data-loss statement;
- monitoring signals and abort threshold;
- open risks and unverified assumptions.

## Reporting

Use `complete` only when the rehearsal and verification actually ran. Use `blocked` when the environment, data or access is missing, and name what is needed. Use `needs-decision` when a destructive step or irreversible loss needs the user's explicit choice. Never describe an unrun rehearsal as successful.
