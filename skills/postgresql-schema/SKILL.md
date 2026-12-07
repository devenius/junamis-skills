---
name: postgresql-schema
description: "Use when designing or changing PostgreSQL physical and logical DDL: choosing types and identifiers, keys and tenancy, constraint forms, index types and operator classes, partitioning, storage parameters, or a live schema change whose locks and rewrites must be understood. Produces DDL that enforces its invariants, supports the measured queries, and can be applied without an unbounded lock."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: postgresql
  category: data-persistence
  kind: capability
---

# PostgreSQL schema

## Purpose and activation

Own the PostgreSQL schema artifact: the types, identifiers, keys, relationships, constraints, indexes, partitions and storage choices that make a table correct and operable. The outcome is DDL that rejects invalid data, serves the real access patterns, and has a documented lock profile, rollout and rollback.

Activate when:

- a new table or schema needs PostgreSQL types, keys, constraints or indexes;
- an existing table needs a column, constraint, index, partition or storage change;
- the question is `uuid` versus `bigint identity`, `jsonb` versus normalized tables, `text` versus `varchar(n)`, or `timestamptz` versus `timestamp`;
- a large table needs an index or constraint without blocking writes;
- a retention or pruning requirement suggests partitioning;
- a DDL statement needs its lock level, rewrite risk or safe alternative explained.

This skill translates invariants into PostgreSQL. It does not decide the logical model, run the multi-release rollout, or tune a query plan.

## When not to use

- **Logical entities, relationships or normalization**: use `database-modeling` (planned); this skill implements the decision.
- **The expand/contract sequence, backfills or deploy ordering**: use `database-migrations`; this skill supplies safe DDL primitives.
- **Why a specific query is slow or which plan node is wrong**: use `postgresql-queries`; schema owns index design, queries owns plan evidence.
- **Isolation, deadlocks, lock waits or queue design**: use `postgresql-concurrency`.
- **Roles, grants, RLS policy design, TLS or auditing**: use `postgresql-security`; schema owns object ownership and `FORCE RLS` mechanics only.
- **Autovacuum tuning, bloat response, backup or failover**: use `postgresql-operations`.
- **A single SQL expression or dialect question**: use `sql` (planned).
- **ORM mapping or migration-tool mechanics**: use the detected ORM/framework skill; the database schema still owns the constraint.

## Project discovery

Read the catalog, not the ORM model. Record the server version and provider first: available types, index methods, partitioning features and DDL behaviour change by major and managed platform. Complete this table, then run queries such as:

| Area | Evidence to collect |
|---|---|
| Version and platform | `server_version_num`, provider, extension allowlist, superuser availability, storage and tablespace restrictions. |
| Existing objects | `pg_class`, `pg_attribute`, `pg_constraint`, `pg_index`, `pg_type`, `pg_depend`; actual DDL via `pg_get_constraintdef()` and `pg_get_indexdef()`. |
| Size and shape | Row estimate, table and index sizes, TOAST size, growth rate, hottest tables, retention. |
| Access patterns | Top queries and their predicates, ordering, joins and selectivity; measured plans, not guesses. |
| Indexes | Existing indexes, duplicates, unused indexes, invalid indexes, index-only scan coverage. |
| Constraints | Validated versus `NOT VALID`, deferrable constraints, exclusion constraints, foreign keys without supporting indexes. |
| Write profile | Insert/update/delete rate, hot rows, batch jobs, replication lag sensitivity, maintenance windows. |
| Conventions | Naming, identifier strategy, timestamp policy, tenancy columns, soft delete, audit columns, schema layout. |
| Acceptance | The invariant that must fail on bad data, the query that must use the index, the lock budget and the rollback. |

```sql
SELECT c.oid::regclass AS relation, c.relkind, c.reltuples,
       pg_size_pretty(pg_total_relation_size(c.oid)) AS total_size
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'app' AND c.relkind IN ('r','p') ORDER BY pg_total_relation_size(c.oid) DESC;
SELECT conname, contype, convalidated, pg_get_constraintdef(oid)
FROM pg_constraint WHERE conrelid = 'app.orders'::regclass;
SELECT indexrelid::regclass AS index_name, indisunique, indisvalid, indisready,
       pg_get_indexdef(indexrelid) AS definition
FROM pg_index WHERE indrelid = 'app.orders'::regclass;
SELECT attname, format_type(atttypid, atttypmod) AS type, attnotnull, attidentity, attgenerated
FROM pg_attribute WHERE attrelid = 'app.orders'::regclass AND attnum > 0 AND NOT attisdropped;
```

If the catalog and the migration history disagree, stop and resolve the drift before designing more DDL.

## Workflow

1. **Discover.** Get the version, provider, current DDL, sizes, row estimates, index set and the measured access patterns. Note platform restrictions on extensions and storage.
2. **Translate invariants.** Map each logical rule to a PostgreSQL mechanism: type, `NOT NULL`, `CHECK`, `UNIQUE`, `PRIMARY KEY`, `FOREIGN KEY`, `EXCLUDE`, domain or trigger. Say which need validation and which cannot be expressed declaratively.
3. **Choose types and keys deliberately.** Justify identifier, time, money, text, JSON and enum choices. Pick the primary key, add indexes on referencing columns, and include tenant keys in composite keys and unique constraints where isolation requires it.
4. **Add constraints before indexes where they enforce the invariant.** Prefer a constraint that the planner can also use; a unique constraint creates its own index.
5. **Derive indexes from queries.** For each top access path, choose the index type, column order, direction, operator class and optional `INCLUDE`/predicate. Name write, WAL and storage cost.
6. **Partition only with evidence.** Require a retention, pruning or maintenance benefit at realistic volume; state the constraint and operational cost.
7. **Choose a safe DDL path.** Prefer metadata-only operations; use `NOT VALID` plus `VALIDATE CONSTRAINT` and `CREATE INDEX CONCURRENTLY`; set `lock_timeout`; hand the multi-release sequencing to `database-migrations`.
8. **Verify on a copy and report.** Inspect the catalog, insert adversarial rows, run representative `EXPLAIN`, measure index size and write impact, then report DDL, lock profile, rollout and rollback.

### Type defaults to justify

| Need | Default choice | Avoid or qualify |
|---|---|---|
| Surrogate key | `bigint GENERATED ALWAYS AS IDENTITY` | `serial`/`integer` on growing tables; random UUIDs when insert locality matters. |
| External identifier | `uuid` generated in the application, or `uuidv7()` on PostgreSQL 18+ | Random v4 UUID as a clustered primary key on insert-heavy tables. |
| Timestamp | `timestamptz`, stored and displayed with an explicit zone policy | `timestamp without time zone` unless the value is genuinely local wall time. |
| Money | `numeric(p,s)` for exact decimal, or `bigint` minor units | Floating point; locale-dependent `money`. |
| Text and binary | `text` plus `CHECK` when a length is real; `bytea` with a size limit | `varchar(n)` as a performance myth; `char(n)` padding; large objects unless streaming is required. |
| Variable payload | `jsonb` with deliberate GIN indexing and constraints on hot fields | `jsonb` as an escape hatch from modeling; `json` unless text fidelity matters. |
| Small closed set | Lookup table with a foreign key | Enum when values are removed or reordered often; `ALTER TYPE ... ADD VALUE` has transaction caveats. |

### Index selection

| Access pattern | Index | Notes |
|---|---|---|
| Equality/range on ordered scalars, joins, `ORDER BY` | B-tree | Default; column order follows equality then range then sort. Hash is rarely worth it. |
| JSONB containment, array membership, full-text | GIN | Larger and slower to write; choose the operator class for the operators used. |
| Ranges, geometry, nearest-neighbour | GiST or SP-GiST | Exclusion constraints use GiST/SP-GiST; scalar equality in a GiST exclusion needs `btree_gist`. |
| Very large, naturally ordered table with range predicates | BRIN | Tiny index, useful only when physical order correlates with the predicate. |
| Covering a hot query | B-tree `INCLUDE` | Non-key columns enable index-only scans but duplicate data and bloat the index. |
| A hot subset | Partial index | Predicate must match the query; statistics and maintenance still apply. |
| Case-insensitive or computed predicate | Expression index | The query must use the same expression and collation. |

## Correctness, security, performance and operability

### Correctness

- PostgreSQL does not index the referencing side of a foreign key. Add the index when deletes, updates or joins on the parent would scan the child.
- A primary key has its own unique B-tree. PostgreSQL secondary indexes store their indexed columns plus the heap TID, not the primary key, so a wide key inflates the primary-key index and any index that repeats those columns; random insert order still hurts locality.
- A unique constraint creates a unique B-tree index. A unique partial index enforces uniqueness only for matching rows.
- On a partitioned table, a primary key or unique constraint must include all partition key columns; PostgreSQL cannot enforce a global unique key that excludes them.
- `CHECK` is satisfied by `NULL`; combine it with `NOT NULL` when null must not pass. Validate existing data before trusting any constraint: add it `NOT VALID`, correct violations, then `VALIDATE CONSTRAINT`.
- Exclusion constraints enforce overlap rules that unique constraints cannot; test boundary rows. A generated column expression must be immutable and cannot reference another generated column or a partition key.

### Security

- The schema owner is not the application role. Keep DDL ownership with a migration role and grant only the DML the application needs.
- Put application objects in a dedicated schema; do not let application roles create in `public`. Control `search_path` explicitly, qualify objects in security-sensitive code, and keep extensions in their own schema. `SECURITY DEFINER` functions need a fixed `search_path` and reviewed ownership.
- RLS is bypassed for the table owner unless `FORCE ROW LEVEL SECURITY` is set; policy design belongs to `postgresql-security`, but the table definition must not silently defeat it.
- Destructive DDL (`DROP`, narrowing a type, changing collation, rewriting a table) needs a verified backup and explicit approval. A down migration cannot restore dropped data.

### Performance and storage

- Every index costs write amplification, WAL, cache and disk. Propose one only for a measured access pattern, state the cost, and prove it with `EXPLAIN (ANALYZE, BUFFERS)`; an index that exists is not one that is chosen.
- Index-only scans depend on the visibility map; recent writes and insufficient vacuum reduce their benefit. Lower `fillfactor` can preserve HOT updates when indexed columns are unchanged, at a space cost; `autovacuum_*` per-table settings can prioritise hot tables.
- Large values move out of line to TOAST; compression and `toast_tuple_target` trade CPU for I/O. On PostgreSQL 19 the default TOAST compression is lz4; verify the setting on older majors.
- `UNLOGGED` tables are faster but truncated after a crash and are not replicated; never use them for data that must survive. Remove duplicate and unused indexes deliberately; `pg_stat_user_indexes` can be reset, may miss standby-only queries, and does not count constraint enforcement.

### Operability

- Know the lock and rewrite profile before running DDL. Set `lock_timeout` and `statement_timeout` so a blocked `ALTER TABLE` fails fast instead of queueing traffic.
- `CREATE INDEX CONCURRENTLY` cannot run in a transaction block, takes two scans, and leaves an invalid index on failure; drop and rebuild, and never ignore `indisvalid = false`. On a partitioned table it is not supported directly: build indexes on each partition concurrently and attach them to the parent index.
- `ATTACH PARTITION` takes `SHARE UPDATE EXCLUSIVE` on the parent but `ACCESS EXCLUSIVE` on the attached table; a matching `CHECK` avoids the validation scan. `DETACH PARTITION CONCURRENTLY` (14+) reduces the parent lock but cannot run in a transaction block and is not allowed with a default partition.
- PostgreSQL 19 adds `REPACK` and `REPACK CONCURRENTLY`; `VACUUM FULL` and `CLUSTER` still exist and take `ACCESS EXCLUSIVE`. On older majors use `pg_repack` only with approval. `REPACK CONCURRENTLY` is unavailable on partitioned and `UNLOGGED` tables, tables without a primary key or index-based replica identity, system catalogs, and non-heap access methods; it takes `ACCESS EXCLUSIVE` at the final swap, is not MVCC-safe for earlier snapshots, and can fail after heavy concurrent change. A rewrite needs up to double the disk space; schedule it.

Version-dependent advice: `NULLS NOT DISTINCT` (15+), identity and exclusion constraints on partitioned tables (17+), virtual generated columns, `uuidv7()`, temporal `WITHOUT OVERLAPS` and `NOT NULL NOT VALID` (18+), and `REPACK CONCURRENTLY`/`CHECK ... NOT ENFORCED` (19+) must be gated on the target server.

## Failure modes and recovery

- **Poor identifier choices.** A 32-bit key on a growing table is a future migration emergency, and a random UUID primary key causes index bloat and write amplification on insert-heavy tables; use `bigint` identity or time-ordered UUIDs where locality matters.
- **Type cargo cults.** `timestamp without time zone` creates ambiguous instants and DST bugs, and `varchar(255)` truncates arbitrarily with no storage benefit; use `timestamptz` with an explicit zone policy and `text` plus a check when a real limit exists.
- **Unindexed foreign key.** Parent deletes and updates scan the child. Add the index unless a measured case proves it unnecessary.
- **Confusing rewrite with validation.** A volatile default (`clock_timestamp()`), stored generated column or identity column rewrites the table under `ACCESS EXCLUSIVE`. A non-volatile default (`now()`, a constant) is metadata-only on PostgreSQL 11+, even with `NOT NULL`; `ALTER COLUMN ... SET NOT NULL` is the form that scans unless a valid `CHECK` proves it. Distinguish the two before choosing the path.
- **`CREATE INDEX` without `CONCURRENTLY`.** Blocks writes for the build; on a large live table use the concurrent form outside a transaction. A failed concurrent build leaves an invalid index that consumes overhead and is ignored by queries, so find it with `indisvalid = false` and rebuild.
- **Partition key omissions.** A primary key or unique constraint on a partitioned table must include the partition key, or PostgreSQL rejects it; a default partition also blocks `DETACH CONCURRENTLY` and is scanned on `ATTACH`. Redesign the key or enforce per partition, and avoid a default partition unless its cost is accepted.
- **Enum evolution.** A value added by `ALTER TYPE ... ADD VALUE` cannot be used until the transaction commits; removing or reordering values needs a new type and column rewrite.
- **`jsonb` as a schema escape hatch.** Loses column constraints and statistics; use it for genuinely variable payloads and index deliberately.
- **Destructive DDL.** `DROP COLUMN`, `DROP TABLE`, narrowing a type or changing a collation can lose data or rewrite the table. Require a verified backup and explicit approval; prefer expand/contract.

Recovery: stop before running a rewrite without a window. If a concurrent build fails, drop the invalid index and retry; if a constraint cannot validate, keep it `NOT VALID`, repair data in batches, then validate. Never hand-edit system catalogs. When a claim depends on data you cannot see, report `blocked` and name the missing catalog or size evidence.

## Verification and completion criteria

The schema change is ready when:

- the version, provider and extension availability are recorded, and every feature claim is gated;
- the DDL applies cleanly to a production-like copy and the lock, rewrite and disk cost are measured;
- the catalog shows the intended definition, `convalidated = true` for enforced constraints and `indisvalid = true` for indexes;
- adversarial inserts fail for every invariant the constraints claim to enforce;
- representative `EXPLAIN` output uses the intended access path, or the exception is explained;
- index and storage cost is stated, and duplicate or unused indexes are removed or justified;
- the rollout and rollback are documented; destructive or rewriting steps have a window and a backup;
- no check is reported as passed unless it was actually run.

Useful verification queries:

```sql
SELECT conname, contype, convalidated FROM pg_constraint
WHERE conrelid = 'app.orders'::regclass;

SELECT indexrelid::regclass, indisvalid, indisready, indisunique
FROM pg_index WHERE indrelid = 'app.orders'::regclass;

SELECT indexrelname, idx_scan, idx_tup_read,
       pg_size_pretty(pg_relation_size(indexrelid)) AS size
FROM pg_stat_user_indexes WHERE relname = 'orders' ORDER BY idx_scan;

SELECT pg_size_pretty(pg_total_relation_size('app.orders')) AS total,
       pg_size_pretty(pg_relation_size('app.orders')) AS heap,
       pg_size_pretty(pg_total_relation_size('app.orders') - pg_relation_size('app.orders')) AS indexes_and_toast;

EXPLAIN (ANALYZE, BUFFERS) SELECT ...;
```

Test with rows that must violate each constraint, and test the application role's `INSERT`/`UPDATE`/`DELETE` path, not only a superuser session. If no database copy is available, mark the work `blocked` and name the environment and data needed.

## Related first-party skills

Load on demand; none is mandatory. All five PostgreSQL children are available in this repository; cross-domain IDs marked `(planned)` are not yet implemented, so apply this skill's method and record the gap rather than inventing their guidance.

- `postgresql`: version/provider discovery, child selection and shared rules.
- `postgresql-queries`: measured plan evidence that justifies an index, ordering or partitioning choice.
- `postgresql-concurrency`: lock behaviour, vacuum interaction and concurrent workload effects of storage choices.
- `postgresql-operations`: bloat, autovacuum, maintenance and the operational cost of the resulting schema.
- `postgresql-security`: role and RLS design around the objects this skill creates.
- `database-modeling` (planned): logical invariants and relationships before DDL.
- `database-migrations`: expand/contract sequencing, backfills, rehearsal and rollback limits.
- `database`: engine-neutral persistence rules; `sql` (planned): PostgreSQL syntax and query constructs.
- `prisma-schema`, `drizzle-schema`, `nestjs-persistence`: mapping and integration; the database constraint remains authoritative.

## External recommendations

None. Schema design is covered by the official PostgreSQL documentation and the first-party PostgreSQL skills. A mapper or ORM recommendation does not replace catalog verification, and no external skill is bundled or required.

## Sources

- PostgreSQL 19 documentation, current release (19.0, released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/
- PostgreSQL 19 data types, accessed 2026-12-07: https://www.postgresql.org/docs/19/datatype.html
- PostgreSQL 19 constraints and generated columns, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-constraints.html
- PostgreSQL 19 indexes and index types, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes.html
- PostgreSQL 19 table partitioning, accessed 2026-12-07: https://www.postgresql.org/docs/19/ddl-partitioning.html
- PostgreSQL 19 `ALTER TABLE`, including lock, rewrite and `ATTACH`/`DETACH` notes, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-altertable.html
- PostgreSQL 19 `CREATE INDEX`, including `CONCURRENTLY`, `INCLUDE` and storage parameters, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createindex.html
- PostgreSQL 19 release notes and 18/17/16/15 release notes for feature floors, accessed 2026-12-07: https://www.postgresql.org/docs/19/release-19.html
- Amazon RDS for PostgreSQL extension support, accessed 2026-12-07: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.FeatureSupport.Extensions.html
- Cloud SQL for PostgreSQL extensions, accessed 2026-12-07: https://cloud.google.com/sql/docs/postgres/extensions
- Azure Database for PostgreSQL extension allowlist, accessed 2026-12-07: https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-extensions

## Reference map

- [Types and keys](references/types-and-keys.md): load for identifier strategy, type decisions, keys, tenancy and relationship patterns.
- [Constraints](references/constraints.md): load when choosing or validating a constraint form, including exclusion and deferrable constraints.
- [Indexes](references/indexes.md): load for index type, ordering, covering, partial, expression, cost and redundancy decisions.
- [Partitioning](references/partitioning.md): load for range/list/hash selection, constraints, retention, attach/detach and pruning.
- [DDL locks](references/ddl-locks.md): load before any `ALTER TABLE`, index build, rewrite or maintenance operation on a live table.
- [Failure modes](references/failure-modes.md): load when diagnosing bloat, invalid indexes, enum or partition problems, or planning recovery.
