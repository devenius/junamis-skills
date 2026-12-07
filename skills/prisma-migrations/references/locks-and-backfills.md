# Prisma locks and backfills

## When to load this reference

Load when a generated migration could block traffic or rewrite a large table, when an index must be built without stopping writes, or when existing rows must be backfilled. Load [expand-contract](expand-contract.md) for the release sequence and [drift-and-recovery](drift-and-recovery.md) when a blocked or failed migration must be repaired.

## Provider lock behavior

| Provider | DDL transaction | Main lock risk | Concurrent index build |
|---|---|---|---|
| PostgreSQL | Most DDL is transactional; `CREATE INDEX CONCURRENTLY` is not allowed in a transaction block | `ACCESS EXCLUSIVE` for many `ALTER TABLE` forms; `SHARE` for a plain `CREATE INDEX` | `CREATE INDEX CONCURRENTLY`, in its own non-transactional step |
| MySQL / MariaDB | DDL causes an implicit commit; no rollback of earlier statements | Metadata locks; online DDL still copies in some cases | Limited; use provider online-DDL options or external tools |
| SQLite | Transactional, but limited `ALTER TABLE` | Table rebuild for many changes; locks the database file | No concurrent build |
| SQL Server | Mostly transactional | Schema modification locks | Online index option, version/edition dependent |
| CockroachDB | Schema changes are online but asynchronous | Backfill jobs and schema-change finalization | Uses online schema changes rather than `CONCURRENTLY` |
| MongoDB | No SQL migrations | Collection/index build impact | Index build behavior is deployment-specific |

Always verify the installed engine and version. The table is a starting point, not proof for a given statement.

## PostgreSQL statement risks

| Statement | Lock / cost | Safer sequence |
|---|---|---|
| `ADD COLUMN ... NULL` | Brief `ACCESS EXCLUSIVE`, metadata only | Usually safe |
| `ADD COLUMN ... NOT NULL DEFAULT <constant>` | Metadata-only on modern versions; still a brief strong lock | Verify version; otherwise add nullable and backfill |
| `ADD COLUMN ... DEFAULT <volatile>` | Table rewrite | Add nullable, backfill, set default |
| `ALTER COLUMN TYPE` | Often rewrites the table under `ACCESS EXCLUSIVE` | New column, dual write, backfill, switch |
| `SET NOT NULL` | Full scan under strong lock | `CHECK ... NOT VALID`, validate, then set |
| `ADD FOREIGN KEY` | Validates every row; locks both sides | `NOT VALID`, validate, then rely on it |
| `CREATE INDEX` | `SHARE` lock; blocks writes for the build | `CREATE INDEX CONCURRENTLY` |
| `DROP COLUMN` | Fast metadata change, but breaks old readers | Stop all use first; then drop |
| `TRUNCATE`, `DROP TABLE` | `ACCESS EXCLUSIVE`, irreversible | Backup and explicit approval |

Prisma does not add `CONCURRENTLY` to generated indexes. Starting in the Prisma 7.4 line the engine handles concurrent index statements better, but the safe pattern remains: generate with `--create-only`, put the concurrent statement in its own migration, do not add `BEGIN`/`COMMIT`, and test the exact CLI version and provider. On 7.4+ PostgreSQL, migrations may also commit per statement, so a failed multi-statement file can leave partial DDL; plan repair and verification rather than relying on per-file atomic rollback.

```sql
-- prisma/migrations/20261207130000_add_order_tenant_index/migration.sql
SET lock_timeout = '5s';
SET statement_timeout = '30min';

CREATE INDEX CONCURRENTLY IF NOT EXISTS "Order_tenantId_idx"
  ON "Order" ("tenantId");
```

A failed concurrent build leaves an invalid index. Drop it before retrying:

```sql
DROP INDEX CONCURRENTLY IF EXISTS "Order_tenantId_idx";
```

`DROP INDEX CONCURRENTLY` and `REINDEX CONCURRENTLY` have the same outside-a-transaction rule. Unique concurrent builds can fail on duplicates; deduplicate first.

## Setting timeouts

Put timeouts at the top of the migration file when the runner does not set them:

```sql
SET lock_timeout = '5s';
SET statement_timeout = '15min';
SET idle_in_transaction_session_timeout = '60s';
```

A short `lock_timeout` makes the migration fail fast instead of queueing every later query behind a blocked `ALTER`. A long `statement_timeout` still bounds a runaway backfill. Choose values from the rehearsal, not from a template.

For a backfill session, set `application_name` so the job is visible:

```sql
SET application_name = 'backfill_order_tenant';
```

## Backfill design

A backfill is a data job, not schema DDL. Keep it out of the DDL migration transaction and out of a single unbounded `UPDATE`.

| Decision | Safe default |
|---|---|
| Unit | Primary-key range or a stable ordered key |
| Batch size | Bound by rows and by elapsed time; start smaller than you think |
| Checkpoint | Store the last processed key durably, not in memory |
| Idempotency | `WHERE new_col IS NULL` or a compared value, so a retry is a no-op |
| Throttle | Sleep between batches; watch replication lag and disk/WAL |
| Concurrency | One writer per range; do not run two jobs over the same keys |
| Verification | Count remaining, count mismatches, sample rows |
| Completion | Only then enforce `NOT NULL`, unique or foreign keys |

PostgreSQL keyset batch:

```sql
WITH batch AS (
  SELECT "id"
  FROM "Order"
  WHERE "tenantId" IS NULL
  ORDER BY "id"
  LIMIT 5000
  FOR UPDATE SKIP LOCKED
)
UPDATE "Order" o
SET "tenantId" = c."tenantId"
FROM batch b
JOIN "Order" target ON target."id" = b."id"
JOIN "Customer" c ON c."id" = target."customerId"
WHERE o."id" = b."id";
```

If the transformation can be expressed without a join, a simpler form is safer:

```sql
UPDATE "Order"
SET "status" = lower("status")
WHERE "id" > $last_id
  AND "id" <= $last_id + 5000
  AND "status" <> lower("status");
```

Record `$last_id` after each committed batch. Never hold one transaction open for the whole table: it retains snapshots, bloats storage and delays vacuum.

## Monitoring during the run

| Signal | Why it matters | Abort sign |
|---|---|---|
| Lock waits | A blocked DDL queues all later queries | Wait time exceeds the agreed threshold |
| Replication lag | Readers fall behind or serve stale rows | Lag above the budget |
| Disk and WAL growth | Backfills and index builds generate volume | Free space below the reserve |
| Transaction age | Long transactions delay vacuum | Oldest transaction keeps growing |
| Error rate and latency | Application impact | Any sustained increase |
| Rows remaining | Backfill progress | Rate near zero or mismatch count rising |

Define the abort threshold before starting. On abort, stop the job, release locks, leave the checkpoint intact and report the exact state.

## Rehearsal checklist

- Apply the exact SQL to a production-like copy with realistic row counts.
- Record duration, lock mode, blocked queries and table size before and after.
- Run the old and new application versions during the compatibility window.
- Run the backfill to completion, then the constraint validation.
- Measure replication lag and disk growth, not only wall-clock time.
- Keep the migration and backfill commands in the handoff, with abort conditions.

## Sources

- PostgreSQL 19, *Explicit Locking* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19, *ALTER TABLE* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19, *CREATE INDEX* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- Prisma, *Customizing migrations* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/customizing-migrations
- MySQL 8.4 Reference Manual, *Online DDL Operations*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html
- SQLite, *ALTER TABLE*, accessed 2026-12-07: https://www.sqlite.org/lang_altertable.html
