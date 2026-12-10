# Shared rules

## When to load this reference

Load when a decision must stay consistent across children: transactional DDL, MVCC and vacuum, `search_path`, roles and RLS, WAL durability, or connection pooling. Load before a cross-child plan, or when one child's advice appears to contradict another. These rules constrain every PostgreSQL child without replacing its detail.

## Transactional DDL and locks

PostgreSQL DDL is transactional: a failed `ALTER TABLE` can roll back atomically. That does **not** make it lock-free. Most forms take `ACCESS EXCLUSIVE` and wait for every preceding transaction on the table; new queries then queue behind the DDL. Set a lock budget before running anything:

```sql
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';
ALTER TABLE app.orders ADD COLUMN note text;
COMMIT;
```

Commands that cannot run inside a transaction block include `CREATE INDEX CONCURRENTLY`, `DROP INDEX CONCURRENTLY`, `REINDEX ... CONCURRENTLY`, `ALTER TABLE ... DETACH PARTITION ... CONCURRENTLY`, `VACUUM`, database-wide `REPACK`, `CREATE DATABASE`, `CREATE TABLESPACE` and `ALTER SYSTEM`. `ALTER TYPE ... ADD VALUE` may run inside a transaction, but the new value cannot be used until that transaction commits. `CREATE INDEX CONCURRENTLY` on a partitioned table is not supported directly; build per partition and attach.

## MVCC, vacuum and wraparound

Every `UPDATE` writes a new row version and marks the old one dead. A transaction sees a snapshot; dead versions remain until vacuum removes them. Long-running transactions, prepared transactions and replication slots retain an old `xmin` and prevent cleanup for every table, not only the one touched.

| Signal | Query | Action |
|---|---|---|
| Long transactions | `SELECT pid, state, xact_start, wait_event_type, wait_event FROM pg_stat_activity WHERE xact_start IS NOT NULL ORDER BY xact_start;` | Identify the owner; end abandoned sessions. |
| Old snapshots | `SELECT pid, backend_xmin, state FROM pg_stat_activity WHERE backend_xmin IS NOT NULL;` | Investigate reporting jobs and idle-in-transaction sessions. |
| Slot retention | `SELECT slot_name, active, age(xmin), age(catalog_xmin) FROM pg_replication_slots;` | Fix or drop unused slots; dropping a needed slot forces a rebuild. |
| Table age | `SELECT relname, age(relfrozenxid) AS xid_age FROM pg_class WHERE relkind = 'r' ORDER BY xid_age DESC LIMIT 10;` | Prioritise anti-wraparound vacuum. |

The hard limit is roughly two billion transactions. Autovacuum is invoked before that, even when disabled, once a table exceeds `autovacuum_freeze_max_age` (default 200 million); wraparound protection is an availability control. Plain `VACUUM` is online and reuses space; `VACUUM FULL`, `CLUSTER` and non-concurrent `REPACK` rewrite under `ACCESS EXCLUSIVE` and need free disk. PostgreSQL 19 adds `REPACK CONCURRENTLY`.

## search_path, schemas and extensions

- Keep application objects in a dedicated schema, not `public`; PostgreSQL 15 revoked `CREATE` on `public` for new databases, but older databases may still grant it.
- Set `search_path` explicitly per role or database, e.g. `ALTER ROLE app_rw IN DATABASE app SET search_path = app, pg_catalog;`. `pg_catalog` is searched implicitly before the path unless placed explicitly, and `pg_temp` is searched first for relations and functions.
- Install extensions in a dedicated schema and schema-qualify their functions where necessary; `shared_preload_libraries` changes usually need a restart and may be forbidden on managed platforms.
- A `SECURITY DEFINER` function must set a fixed `search_path` and be owned by a role with only the privileges it needs.

## Roles, ownership and RLS

- The application role is not the schema owner and not a superuser. Use a separate migration role for DDL and grant only the DML the application needs.
- Table owners bypass RLS unless `FORCE ROW LEVEL SECURITY` is set. Superusers and roles with `BYPASSRLS` bypass it always.
- Policies need both `USING` (which rows are visible) and `WITH CHECK` (which rows may be written) when writes are allowed.
- Set tenant context with `SET LOCAL` inside the transaction so it cannot leak across pooled sessions:

```sql
ALTER TABLE app.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.orders FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON app.orders
  USING (tenant_id = current_setting('app.tenant_id', true)::bigint)
  WITH CHECK (tenant_id = current_setting('app.tenant_id', true)::bigint);

BEGIN;
SET LOCAL app.tenant_id = '42';
SELECT count(*) FROM app.orders;
COMMIT;
```

`current_setting(..., true)` returns `NULL` when unset; comparing to `NULL` denies rows, the safe default. Test as the application role, not the owner, and add a negative test for another tenant.

## WAL, durability and backups

- WAL records every change. `synchronous_commit = on` (default) waits for local WAL flush; `remote_write` and `remote_apply` wait for replicas; `off` risks recent transactions after a crash. Never set `fsync = off` in production.
- `wal_level` must be `replica` for physical replication and `logical` for logical decoding. `minimal` reduces WAL but removes replication and PITR options.
- PITR needs a base backup plus the WAL archive. A backup is unproven until a restore has been rehearsed on a separate instance.
- Replication slots retain WAL until consumed. An inactive slot can fill the disk and stop the primary; monitor `pg_replication_slots` and `pg_wal_lsn_diff`.
- Managed platforms may expose automated backups and PITR instead of `archive_command`, and may restrict slots. Use the provider's documented restore path and test it.

```sql
SELECT application_name, state, sync_state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS replay_lag_bytes
FROM pg_stat_replication;
SELECT slot_name, active, restart_lsn,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained_wal
FROM pg_replication_slots;
```

## Connections and pooling

`max_connections` is a hard limit (default 100), with `superuser_reserved_connections` (default 3) aside. Every replica, migration job, monitoring agent and pooler consumes a slot; size from measured concurrency, leave failover headroom, and set `statement_timeout` and `idle_in_transaction_session_timeout`.

| Pool mode | Preserves | Breaks |
|---|---|---|
| Session | Session state for the checkout. | Holds a server connection per client. |
| Transaction | A server connection only for the transaction. | Session `SET`, `LISTEN/NOTIFY`, temporary tables, SQL `PREPARE`, session advisory locks; `SET LOCAL` still works. |
| Statement | Almost nothing across statements. | Multi-statement transactions; rarely appropriate. |

Use a direct connection for migrations, `pg_dump`, logical replication and tools that need a stable session. Verify whether the pooler supports protocol-level prepared statements; do not assume SQL `PREPARE` survives transaction pooling. Set `statement_timeout`, `idle_in_transaction_session_timeout` and `application_name` so pool and lock problems are diagnosable. For pooler configuration, authentication, TLS and sizing, use `pgbouncer`; this section keeps only the rules every child must assume.

## Planner and statistics

The planner is cost-based and depends on statistics. `ANALYZE` refreshes them; `default_statistics_target`, extended statistics and `CREATE STATISTICS` help correlated columns. `pg_stat_statements` (requires `shared_preload_libraries`) is the evidence source for query-level time and calls. Generic versus custom plans depend on the protocol and `plan_cache_mode`; a prepared statement can regress after the fifth execution.

An index is not used because it exists. Verify with `EXPLAIN (ANALYZE, BUFFERS)` on representative data and compare estimates with actual rows; never claim an improvement without a measured plan or timing.

## Cross-child checklist

- [ ] Version, provider and extension set recorded.
- [ ] Lock/statement timeouts set; long transactions and replication slots checked before a bulk change.
- [ ] `search_path` and schema ownership explicit; application role is not owner/superuser.
- [ ] RLS tested with `FORCE` as the application role; pooler mode and session-state assumptions recorded.
- [ ] Durability chosen deliberately with restore evidence; plan evidence captured before and after.
- [ ] Destructive step has approval, backup and a rollback or containment path.

## Sources

- PostgreSQL 19 concurrency control and MVCC; routine vacuuming and autovacuum, accessed 2026-12-07: https://www.postgresql.org/docs/19/mvcc.html and https://www.postgresql.org/docs/19/routine-vacuuming.html
- PostgreSQL 19 `ALTER TABLE` lock/rewrite notes; `CREATE INDEX` (`CONCURRENTLY`), accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html and https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 19 schemas and `search_path`; row security policies, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-schemas.html and https://www.postgresql.org/docs/19/ddl-rowsecurity.html
- PostgreSQL 19 WAL, connection settings and `pg_stat_statements`, accessed 2026-12-07: https://www.postgresql.org/docs/19/wal.html
- Neon connection pooling caveats, updated 2026-11-26, accessed 2026-12-07: https://neon.com/docs/connect/connection-pooling
