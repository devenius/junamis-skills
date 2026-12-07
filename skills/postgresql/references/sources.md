# PostgreSQL sources

## When to load this reference

Load when recording review evidence, checking whether a claim is documented or assumed, writing the source section of a PostgreSQL report, or resolving a version/provider disagreement. The observed server output and the provider's current page outrank every entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [PostgreSQL 19 documentation](https://www.postgresql.org/docs/19/) | Current SQL, DDL, types, indexes, partitioning, roles, WAL, catalogs | 19.0, released 2026-11-19 | 2026-12-07 |
| [Versioning policy](https://www.postgresql.org/support/versioning/) | Major support window, 15–19 supported, 14 EOL, minor versus major upgrade | Live page | 2026-12-07 |
| [PostgreSQL 19 release notes](https://www.postgresql.org/docs/19/release-19.html) | `REPACK`, `WAIT`, CHECK `NOT ENFORCED`, lz4 TOAST default, JIT default, lock defaults | 19.0 | 2026-12-07 |
| [PostgreSQL 18 release notes](https://www.postgresql.org/docs/18/release-18.html) | `uuidv7()`, virtual generated columns, `WITHOUT OVERLAPS`, skip scan, `NOT NULL` catalogs | 18.7 | 2026-12-07 |
| [PostgreSQL 17 release notes](https://www.postgresql.org/docs/17/release-17.html) | `MERGE ... RETURNING`, `JSON_TABLE`, `MAINTAIN`, partitioned identity/exclusion, incremental base backup | 17.12 | 2026-12-07 |
| [PostgreSQL 16 release notes](https://www.postgresql.org/docs/16/release-16.html) | Logical replication from standby, `pg_stat_io`, parallel hash joins | 16.16 | 2026-12-07 |
| [PostgreSQL 15 release notes](https://www.postgresql.org/docs/15/release-15.html) | `MERGE`, `NULLS NOT DISTINCT`, `public` schema change, `pg_backup_start` rename | 15.20 | 2026-12-07 |
| [Constraints](https://www.postgresql.org/docs/19/ddl-constraints.html) | Check, not-null, unique, primary key, foreign key, exclusion | 19 | 2026-12-07 |
| [Indexes](https://www.postgresql.org/docs/19/indexes.html) | Index types, multicolumn, partial, expression, covering, index-only scans | 19 | 2026-12-07 |
| [Partitioning](https://www.postgresql.org/docs/19/ddl-partitioning.html) | Range/list/hash, pruning, constraints, attach/detach | 19 | 2026-12-07 |
| [`ALTER TABLE`](https://www.postgresql.org/docs/19/sql-altertable.html) | Lock levels, rewrites, `NOT VALID`, `ATTACH`/`DETACH`, `USING INDEX` | 19 | 2026-12-07 |
| [`CREATE INDEX`](https://www.postgresql.org/docs/19/sql-createindex.html) | `CONCURRENTLY`, `INCLUDE`, operator classes, invalid-index recovery | 19 | 2026-12-07 |
| [Concurrency control](https://www.postgresql.org/docs/19/mvcc.html) | MVCC, snapshots, isolation, serialization failures | 19 | 2026-12-07 |
| [Routine vacuuming](https://www.postgresql.org/docs/19/routine-vacuuming.html) | Dead tuples, autovacuum, freezing, wraparound, slots | 19 | 2026-12-07 |
| [WAL and reliability](https://www.postgresql.org/docs/19/wal.html) | WAL, `synchronous_commit`, archiving, PITR, replication | 19 | 2026-12-07 |
| [Row security](https://www.postgresql.org/docs/19/ddl-rowsecurity.html) | RLS, `FORCE`, policies, owner and superuser bypass | 19 | 2026-12-07 |
| [Roles and privileges](https://www.postgresql.org/docs/19/user-manag.html) | Role attributes, membership, ownership, default privileges | 19 | 2026-12-07 |
| [RDS for PostgreSQL DBA tasks](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Appendix.PostgreSQL.CommonDBATasks.html) | No superuser or shell, `rds_superuser`, parameter groups, logs | Live AWS docs | 2026-12-07 |
| [RDS PostgreSQL extensions](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.FeatureSupport.Extensions.html) | Extension allowlist and installation | Live AWS docs | 2026-12-07 |
| [Cloud SQL extensions](https://cloud.google.com/sql/docs/postgres/extensions) | `cloudsqlsuperuser`, extension allowlist, upgrade | Live Google Cloud docs | 2026-12-07 |
| [Azure PostgreSQL extensions](https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-extensions) | `azure.extensions` allowlist and restrictions | Live Microsoft docs | 2026-12-07 |
| [Supabase connections](https://supabase.com/docs/guides/database/connecting-to-postgres) | Direct, session and transaction pooler; migrations and RLS | Live Supabase docs | 2026-12-07 |
| [Neon pooling](https://neon.com/docs/connect/connection-pooling) | PgBouncer transaction mode, pooled versus direct, session-state caveats | Updated 2026-11-26 | 2026-12-07 |
| [`supabase/agent-skills`](https://github.com/supabase/agent-skills) | Optional external `supabase-postgres` recommendation, MIT | Repository, main branch | 2026-12-07 |

## Version statements used in this skill

- **As of 2026-12-07, 19.0 is the current major (released 2026-11-19); 15–19 are supported; 14 reached EOL on 2026-11-12.** Supported upstream does not mean available on a managed platform.
- **PostgreSQL 15 changed the default `public` schema privileges and added `MERGE` and `NULLS NOT DISTINCT`.** A 14 database can differ on all three.
- **PostgreSQL 17 added `MAINTAIN`, partitioned identity/exclusion constraints and `MERGE ... RETURNING`.** Do not apply those to 16.
- **PostgreSQL 18 made virtual generated columns the default, added `uuidv7()` and `WITHOUT OVERLAPS`, and moved `NOT NULL` into `pg_constraint`.** `NOT NULL NOT VALID` is an 18+ DDL path.
- **PostgreSQL 19 added `REPACK`/`REPACK CONCURRENTLY`, `WAIT`, CHECK `NOT ENFORCED`, parallel autovacuum and lz4 as the default TOAST compression.** `VACUUM FULL` and `CLUSTER` still exist.
- **`CREATE INDEX CONCURRENTLY` cannot run in a transaction block and is not supported directly on a partitioned table in 19.** Build per partition and attach.
- **`DETACH PARTITION CONCURRENTLY` is available from 14 and cannot run with a default partition.**
- **RLS is bypassed by the table owner unless `FORCE ROW LEVEL SECURITY` is set; superusers and `BYPASSRLS` roles bypass it.**
- **Managed platforms differ on superuser, extensions, configuration files, WAL access, slots and backup.** The provider page decides, not the community docs.

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "The server is version X" | `server_version_num` from the target endpoint |
| "The extension is available" | `pg_available_extensions` or the provider allowlist |
| "The backup is restorable" | A completed restore test with date and scope |
| "The index will be used" | `EXPLAIN (ANALYZE, BUFFERS)` on representative data |
| "Autovacuum is keeping up" | `pg_stat_user_tables`, `age(relfrozenxid)`, slot age |
| "The pooler supports prepared statements" | Provider/pooler documentation and a test through the pooler |
| "The migration is online" | Measured lock duration on a production-like copy |

## How to use sources

1. Name the exact version and page, not "the PostgreSQL docs".
2. Record the access date; provider pages change without a PostgreSQL release.
3. Separate "documented", "observed" and "assumed" in the report.
4. Prefer the target version's page over the current one when the server is older.
5. Never cite a benchmark, row count or timing that was not measured.
6. When a source conflicts with the live server, the live server wins; investigate why before advising.

## Sources

- All pages in the register were opened on 2026-12-07; the versioning table and release dates were read from the official PostgreSQL site, and provider restrictions from each provider's page. The external recommendation is optional, disabled by default and not bundled.
