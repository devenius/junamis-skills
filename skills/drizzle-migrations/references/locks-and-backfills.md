# Drizzle locks and backfills

## When to load this reference

Load when a generated migration could block traffic or rewrite a large table, when an index must be built without stopping writes, when a runner wraps statements in a transaction, or when existing rows must be backfilled. Load [expand-contract](expand-contract.md) for the release sequence and [drift-and-baseline](drift-and-baseline.md) when a blocked migration must be repaired.

## Dialect lock behavior

| Dialect | DDL transaction | Main lock risk | Concurrent index build |
|---|---|---|---|
| PostgreSQL | Most DDL transactional; concurrent index builds are not | `ACCESS EXCLUSIVE` for many `ALTER TABLE` forms; `SHARE` for a plain `CREATE INDEX` | `CREATE INDEX CONCURRENTLY` outside a transaction |
| MySQL / MariaDB | DDL implicitly commits; earlier statements cannot be rolled back | Metadata locks; some online DDL still copies | Limited; online-DDL options are version and operation specific |
| SQLite | Transactional, but limited `ALTER TABLE` | Table rebuild for many changes; file-level write lock | None |
| libSQL/Turso | SQLite semantics with remote edge behavior | Network and write coordination | None |
| SQL Server | Mostly transactional | Schema modification locks | Online index option, edition dependent |
| CockroachDB | Schema changes are online but asynchronous | Backfill and finalization jobs | Online schema change, not `CONCURRENTLY` |
| SingleStore | DDL behavior varies by engine | Metadata and table locks | Verify per version |

Verify the installed engine and version. The table is a starting point, not proof for a specific statement.

## PostgreSQL statement risks

| Statement | Lock / cost | Safer sequence |
|---|---|---|
| `ADD COLUMN ... NULL` | Brief `ACCESS EXCLUSIVE`, metadata only | Usually safe |
| `ADD COLUMN ... NOT NULL DEFAULT <constant>` | Metadata-only on modern versions; brief strong lock | Verify the version; otherwise nullable add and backfill |
| `ADD COLUMN ... DEFAULT <volatile>` | Table rewrite | Nullable add, backfill, set default |
| `ALTER COLUMN TYPE` | Often rewrites under `ACCESS EXCLUSIVE` | New column, dual write, backfill, switch |
| `SET NOT NULL` | Full scan under strong lock | `CHECK ... NOT VALID`, validate, then set |
| `ADD FOREIGN KEY` | Validates every row; locks both sides | `NOT VALID`, validate, then rely on it |
| `CREATE INDEX` | `SHARE` lock; blocks writes for the build | `CREATE INDEX CONCURRENTLY` |
| `DROP COLUMN` | Fast metadata change, but breaks old readers | Stop all use first |
| `TRUNCATE`, `DROP TABLE` | `ACCESS EXCLUSIVE`, irreversible | Backup and explicit approval |

Drizzle Kit does not add `CONCURRENTLY`. Write it in a custom migration:

```bash
pnpm drizzle-kit generate --name add_orders_tenant_index --custom
```

```sql
-- drizzle/0002_add_orders_tenant_index.sql
SET lock_timeout = '5s';
SET statement_timeout = '30min';

CREATE INDEX CONCURRENTLY IF NOT EXISTS "orders_tenant_id_idx"
  ON "orders" ("tenant_id");
```

Rules:

- Do not add `BEGIN`/`COMMIT`.
- Confirm the runner does not wrap the file in a transaction. `drizzle-kit migrate` and a runtime `migrate()` call may differ by dialect and version.
- A failed build leaves an invalid index; drop it before retrying.
- A unique concurrent build fails on duplicates; deduplicate first.
- `DROP INDEX CONCURRENTLY` and `REINDEX CONCURRENTLY` have the same outside-a-transaction rule.

## Setting timeouts

Put timeouts at the top of the migration file when the runner does not set them:

```sql
SET lock_timeout = '5s';
SET statement_timeout = '15min';
SET idle_in_transaction_session_timeout = '60s';
SET application_name = 'migration_orders_tenant';
```

A short `lock_timeout` makes the migration fail fast instead of queueing every later query behind a blocked `ALTER`. A long `statement_timeout` still bounds a runaway operation. Choose values from the rehearsal.

## Backfill design

A backfill is a data job, not schema DDL. Keep it out of the DDL transaction and out of a single unbounded `UPDATE`.

| Decision | Safe default |
|---|---|
| Unit | Primary-key range or another stable ordered key |
| Batch size | Bound by rows and elapsed time; start smaller than expected |
| Checkpoint | Persist the last processed key, not an in-memory variable |
| Idempotency | `WHERE new_col IS NULL` or a value comparison, so a retry is a no-op |
| Throttle | Sleep between batches; watch replication lag and WAL/disk |
| Concurrency | One writer per range; never two jobs over the same keys |
| Verification | Remaining count, mismatch count, sampled rows |
| Completion | Enforce `NOT NULL`, unique and foreign keys only after parity |

PostgreSQL keyset batch:

```sql
WITH batch AS (
  SELECT "id"
  FROM "orders"
  WHERE "tenant_id" IS NULL
  ORDER BY "id"
  LIMIT 5000
  FOR UPDATE SKIP LOCKED
)
UPDATE "orders" o
SET "tenant_id" = c."tenant_id"
FROM batch b
JOIN "orders" target ON target."id" = b."id"
JOIN "customers" c ON c."id" = target."customer_id"
WHERE o."id" = b."id";
```

A simpler transformation can use a range:

```sql
UPDATE "orders"
SET "status" = lower("status")
WHERE "id" > $last_id
  AND "id" <= $last_id + 5000
  AND "status" <> lower("status");
```

Commit each batch and record `$last_id`. A single transaction over a large table retains snapshots, bloats storage and delays vacuum.

## Runner transaction behavior

| Runner | What to verify |
|---|---|
| `drizzle-kit migrate` | Whether each file or the whole run is wrapped in a transaction for this dialect |
| `migrate()` runtime helper | Same question, plus whether it uses the application pool |
| External tool | Statement splitting, transaction mode and lock acquisition |
| Platform custom resource | Exactly-once execution per deploy |

Test with a deliberate failure in the middle of a file on a disposable database. Observe whether the earlier statements persisted. That observed behavior is the only reliable basis for recovery design.

## MySQL and SQLite specifics

**MySQL/MariaDB.** DDL implicitly commits. A file with three statements that fails on the third leaves the first two applied. Write repair SQL for the exact failure point. Online DDL may still copy the table or block writes depending on the operation and version; read the manual for the specific statement.

**SQLite.** Many `ALTER TABLE` forms are implemented as a table rebuild. That can drop or fail to preserve triggers and indexes, and it locks the database file. The official twelve-step procedure exists for a reason: create the new table, copy data, drop the old, rename, recreate indexes and triggers. Rehearse on a copy with the same schema objects.

## Monitoring during the run

| Signal | Why | Abort sign |
|---|---|---|
| Lock waits | A blocked DDL queues later queries | Wait exceeds the agreed threshold |
| Replication lag | Readers fall behind | Lag above budget |
| Disk and WAL growth | Backfills and index builds generate volume | Free space below reserve |
| Transaction age | Long transactions delay vacuum | Oldest transaction keeps growing |
| Error rate and latency | Application impact | Sustained increase |
| Rows remaining | Backfill progress | Rate near zero or mismatch rising |

Define the abort threshold before starting. On abort, stop the job, release locks, keep the checkpoint and report the exact state.

## Rehearsal checklist

- Apply the exact files to a production-like copy with realistic row counts.
- Record duration, lock mode, blocked queries and table size before and after.
- Run old and new application versions during the compatibility window.
- Run the backfill to completion, then constraint validation.
- Measure replication lag and disk growth.
- For MySQL or SQLite, deliberately fail mid-file and record what persisted.

## Sources

- PostgreSQL 19, *Explicit Locking* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/explicit-locking.html
- PostgreSQL 19, *ALTER TABLE* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19, *CREATE INDEX* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- MySQL 8.4 Reference Manual, *Online DDL Operations*, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-online-ddl-operations.html
- SQLite, *ALTER TABLE*, accessed 2026-12-07: https://www.sqlite.org/lang_altertable.html
- Drizzle, *Custom migrations* (accessed 2026-12-07): https://orm.drizzle.team/docs/kit-custom-migrations
