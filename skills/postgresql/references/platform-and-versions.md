# Platform and versions

## When to load this reference

Load when the PostgreSQL major, provider or feature floor decides the advice: before recommending DDL, an extension, a backup method, a replication feature or a pooler. Load before a major upgrade, when a managed service is detected, or when the user says "PostgreSQL" without naming a version. The observed server and provider documentation outrank this table.

## Support status on 2026-12-07

| Major | Current minor | Status | First release | Final release |
|---|---|---|---|---|
| 19 | 19.0 | Current | 2026-11-19 | 2031-11-19 |
| 18 | 18.7 | Supported | 2025-09-25 | 2030-11-14 |
| 17 | 17.12 | Supported | 2024-09-26 | 2029-11-08 |
| 16 | 16.16 | Supported | 2023-09-14 | 2028-11-09 |
| 15 | 15.20 | Supported | 2022-10-13 | 2027-11-11 |
| 14 | 14.25 | **EOL 2026-11-12** | 2021-09-30 | 2026-11-12 |

PostgreSQL supports a major for five years. Minor upgrades are in-place; major upgrades need `pg_upgrade` or dump/reload (logical replication is another option). Managed providers often lag the community release and may skip minors, so "supported upstream" is not "available on this platform".

## Version floors that change advice

| Feature or behaviour | Floor | Consequence |
|---|---|---|
| `MERGE` | 15 | Do not use on 14 or older. |
| `UNIQUE NULLS NOT DISTINCT` | 15 | Null treatment differs from older unique constraints; primary keys reject it from 16. |
| `public` schema `CREATE` revoked for new databases | 15 | Older databases may still allow it; check `has_schema_privilege`. |
| `security_invoker` views | 15 | Earlier views run with owner privileges; do not assume invoker semantics. |
| Logical replication from a standby; `pg_stat_io` | 16 | Earlier versions need a different replica strategy and I/O evidence. |
| `MAINTAIN` privilege | 17 | `VACUUM`, `ANALYZE`, `REINDEX`, `CLUSTER`, `REFRESH MATERIALIZED VIEW` and `LOCK TABLE` can be delegated. |
| `MERGE ... RETURNING`, `JSON_TABLE` | 17 | Not available on 16 or older. |
| Identity columns and exclusion constraints on partitioned tables | 17 | Earlier partitioned designs need workarounds. |
| `ALTER TABLE ... SET EXPRESSION` | 17 | Changing a stored generation expression rewrites; virtual columns are later. |
| Incremental `pg_basebackup` | 17 | Earlier backup plans need full base backups. |
| `uuidv7()` | 18 | Earlier use application-generated time-ordered UUIDs or `gen_random_uuid()`. |
| Virtual generated columns (default kind) | 18 | Stored generation is the earlier behaviour; `STORED` must be explicit on 18+. |
| `WITHOUT OVERLAPS` temporal keys | 18 | Earlier overlap rules need `EXCLUDE` or triggers. |
| B-tree skip scan | 18 | Multicolumn index design may change; verify with `EXPLAIN`. |
| Async I/O; `NOT NULL` in `pg_constraint` and `NOT NULL NOT VALID` | 18 | Earlier catalogs and DDL paths differ; do not query `pg_constraint` for not-null on 17. |
| `REPACK` and `REPACK CONCURRENTLY` | 19 | `VACUUM FULL` and `CLUSTER` still exist; use the non-blocking form only on 19+. |
| `WAIT` for read-your-writes on a standby | 19 | Earlier designs need application-level read routing. |
| `CHECK` constraints `NOT ENFORCED` | 19 | Foreign keys had this earlier; do not assume for checks. |
| Default TOAST compression `lz4` | 19 | Earlier default is `pglz`; verify `default_toast_compression`. |
| Parallel autovacuum; JIT off by default | 19 | Earlier defaults differ; do not carry tuning across majors. |

The table is a routing aid, not a substitute for the target version's release notes. Verify the exact minor and extension version before relying on a feature.

## Discovery

Run on the endpoint that will actually serve the work, not on a neighbouring replica or an old bastion:

```sql
SELECT version(), current_setting('server_version_num')::int AS version_num;
SELECT current_database(), current_user, session_user, current_schema();
SELECT pg_is_in_recovery(), inet_server_addr(), inet_server_port();
SELECT extname, extversion, extnamespace::regnamespace FROM pg_extension ORDER BY 1;
SELECT name, default_version, installed_version
FROM pg_available_extensions WHERE installed_version IS NOT NULL ORDER BY 1;
SHOW max_connections;
SHOW wal_level;
SHOW synchronous_commit;
SHOW default_toast_compression;
```

`SHOW data_directory` and `SHOW hba_file` may fail for a managed role; that failure is evidence of a managed platform, not a reason to retry as superuser. Check the provider's version and extension page when the server is not self-hosted.

## Provider capability matrix

| Platform | What changes | Evidence to collect |
|---|---|---|
| Self-hosted | Full superuser, `pg_hba.conf`, filesystem, packaging, extensions and WAL access. You own patching, backups and failover. | `version()`, `pg_settings`, `pg_hba_file_rules`, `pg_replication_slots`, backup tool and last restore. |
| Amazon RDS / Aurora PostgreSQL | No superuser or shell; `rds_superuser` is the top role; parameter groups replace configuration files; extensions are allowlisted; backups/PITR and replicas are provider-managed. | Instance class, engine version, parameter group, `rds_superuser` membership, supported extension list, backup retention, replica topology. |
| Cloud SQL for PostgreSQL | `cloudsqlsuperuser` is required to create extensions; extensions are allowlisted; flags replace some settings; backups/PITR are managed. | Instance version, flags, `cloudsqlsuperuser` membership, extension allowlist, backup configuration, read replicas. |
| Azure Database for PostgreSQL flexible server | No OS access; extensions must be added to `azure.extensions`; the provider admin role is not a true superuser; backups/PITR and replicas are managed. | Server parameters, `azure.extensions`, admin role, backup retention, zone redundancy. |
| Supabase | Managed Postgres with dashboard/API surfaces; extensions are enabled per project; a shared pooler offers transaction and session modes, and direct connections are recommended for migrations and long sessions; the Data API expects RLS. | Project region, Postgres version, enabled extensions, pooler mode and connection string, RLS state, backup/PITR plan. |
| Neon | PgBouncer in transaction mode; use the pooled host for serverless and connection-per-request workloads, and a direct connection for migrations, `pg_dump`, logical replication and session state. | Postgres version, pooled versus direct host, extension set, branch/compute settings, restore window. |
| Other (AlloyDB, Crunchy, Timescale, managed Kubernetes) | Capabilities vary; do not infer from a neighbouring provider. | Canonical provider documentation for version, extensions, superuser, backups and replication. |

Supabase and Neon are not interchangeable: both pool connections, but session state, prepared statements and migration paths differ. Verify the mode on the connection string.

## Version-gated review checklist

- [ ] `server_version_num` recorded, with the minor.
- [ ] Provider, admin role and extension policy recorded.
- [ ] Every recommended feature checked against its floor.
- [ ] Extension availability checked on the platform, not only upstream.
- [ ] Backup/PITR and restore evidence recorded for the platform, not assumed from PostgreSQL documentation.
- [ ] Pooler mode and session-state assumptions recorded.
- [ ] Upgrade path (`pg_upgrade` or dump/reload) and application compatibility named.
- [ ] Advice that depends on an unverified provider fact labelled as an assumption.

## Sources

- PostgreSQL versioning policy and supported-major table, accessed 2026-12-07: https://www.postgresql.org/support/versioning/
- PostgreSQL 19 documentation and release notes, accessed 2026-12-07: https://www.postgresql.org/docs/19/ and https://www.postgresql.org/docs/19/release-19.html
- PostgreSQL 18, 17, 16 and 15 release notes, accessed 2026-12-07: https://www.postgresql.org/docs/18/release-18.html and the corresponding version pages.
- PostgreSQL 15 `CREATE VIEW` (`security_invoker`), accessed 2026-12-07: https://www.postgresql.org/docs/15/sql-createview.html
- PostgreSQL 17 `GRANT` (`MAINTAIN`), accessed 2026-12-07: https://www.postgresql.org/docs/17/sql-grant.html
- Amazon RDS for PostgreSQL common DBA tasks (`rds_superuser`, no superuser or shell), accessed 2026-12-07: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Appendix.PostgreSQL.CommonDBATasks.html
- Amazon RDS for PostgreSQL extension support, accessed 2026-12-07: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/PostgreSQL.Concepts.General.FeatureSupport.Extensions.html
- Cloud SQL for PostgreSQL extensions (`cloudsqlsuperuser`), accessed 2026-12-07: https://cloud.google.com/sql/docs/postgres/extensions
- Azure Database for PostgreSQL extension allowlist (`azure.extensions`), accessed 2026-12-07: https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/concepts-extensions
- Supabase connection guidance (direct, session and transaction pooler), accessed 2026-12-07: https://supabase.com/docs/guides/database/connecting-to-postgres
- Neon connection pooling (PgBouncer transaction mode), last updated 2026-11-26, accessed 2026-12-07: https://neon.com/docs/connect/connection-pooling
