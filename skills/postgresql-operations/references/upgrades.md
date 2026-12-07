# Major-version upgrades

## When to load this reference

Load when moving a cluster between PostgreSQL major versions, choosing between `pg_upgrade`, logical replication and dump/restore, or writing the rehearsal and rollback plan. Minor upgrades are ordinary patching and are not covered here.

## Choose the path

| Path | Downtime | Disk | Rollback after new writes | Use when |
|---|---|---|---|---|
| `pg_upgrade --link` | Minutes | Low; hard links | No once the new cluster starts; before that, a documented `.old` recovery may reopen the old cluster | Speed matters, a verified backup exists, and the old cluster may be discarded. |
| `pg_upgrade --copy` | Longer | 2× the cluster | Yes by restarting the old cluster, losing writes made on the new one | You need the old cluster intact as a fallback. |
| `pg_upgrade --clone` | Short where the filesystem supports cloning | Low until copy-on-write diverges | Yes by restarting the old cluster, losing new writes | Supported filesystem and target major; verify before relying on it. |
| Logical replication | Near-zero for the cutover | New cluster plus WAL | Possible until writes diverge on the new cluster | Very large databases, cross-version or cross-platform moves, minimal downtime. |
| Dump and restore | Long, proportional to size | New cluster | No; the old cluster is separate | Small databases, portability, or a schema cleanup. |
| Provider-managed upgrade | Provider-defined | Provider-defined | Provider-defined; often a snapshot restore | The platform exposes a tested major-version workflow. |

There is no in-place downgrade; after new writes, rollback means restoring the old cluster or a planned reverse subscription.

## Preflight

Record and check:

- **Source and target majors**: confirm target `pg_upgrade` support; it is not universal.
- **Extensions**: `SELECT extname, extversion FROM pg_extension ORDER BY 1;` and `SELECT name, default_version, installed_version FROM pg_available_extensions;`. Every extension, including `pgaudit`, `pg_stat_statements`, PostGIS and custom modules, must have a target-version build installed before the upgrade.
- **Shared preload and custom libraries**: `SHOW shared_preload_libraries;`, `SHOW archive_library;`, custom background workers.
- **Collations and locales**: `SELECT datname, datcollate, datctype, datlocprovider FROM pg_database;` (provider column is PostgreSQL 15+). A changed OS locale or ICU version can invalidate indexes; plan `REINDEX`.
- **Unsupported or fragile objects**: prepared transactions (`SELECT * FROM pg_prepared_xacts;`), logical replication slots, unlogged tables, large objects, foreign tables and event triggers. Decide each explicitly.
- **Capacity**: free disk for the new cluster and WAL, restore workspace, and enough time in the window for `ANALYZE` and verification.
- **Application compatibility**: driver versions, reserved keywords, removed features and changed defaults. Read the target release notes.
- **Backup**: a recent verified base backup and WAL archive, plus a tested restore path. `--link` is not a backup.

Run the check mode first:

```bash
pg_upgrade \
  --old-bindir /usr/pgsql-15/bin \
  --new-bindir /usr/pgsql-19/bin \
  --old-datadir /var/lib/pgsql/15/data \
  --new-datadir /var/lib/pgsql/19/data \
  --check
```

`--check` reports incompatible settings without changing the clusters; resolve every error and record each warning decision.

## pg_upgrade procedure

1. Install the target major binaries and initialize a new cluster with the same encoding and locale decisions. Port settings deliberately.
2. Install matching extension shared objects; do not `CREATE EXTENSION` beforehand.
3. Stop the old cluster cleanly (`pg_ctl stop -m fast`). Confirm no sessions remain and the backup is complete.
4. Run `pg_upgrade --check` with the final paths, users and socket directory.
5. Run `pg_upgrade` with `--link`, `--copy` or `--clone`. Keep the output; it lists failures and next steps.
6. Start the new cluster on a separate port first. Check the log for startup errors, then connect and verify `SHOW server_version;`.
7. Refresh statistics with the target's documented method: `vacuumdb --all --analyze-in-stages --missing-stats-only`, then `vacuumdb --all --analyze-only`. Stale statistics cause plan regressions that look like upgrade bugs.
8. Verify extensions, collations and indexes. `amcheck` (`bt_index_check` or `bt_index_parent_check`) can validate B-tree structure where the extension is installed; a full check costs I/O.
9. Run application smoke tests, replication and archiving checks, and a backup immediately after the upgrade.
10. Keep the old cluster or backup until the rollback window closes. With `--link`, the old data directory is not a usable fallback.

`pg_upgrade` does not reconfigure replication or prove application compatibility.

## Logical replication cutover

Use logical replication when the downtime budget is small or the clusters are on different platforms.

1. Set `wal_level = logical`, and enough `max_wal_senders` and `max_replication_slots` on the old cluster.
2. Create the schema on the new cluster with `pg_dump --schema-only` (or the migration tool). Logical replication does not replicate DDL.
3. Create a publication on the old cluster: `CREATE PUBLICATION mig FOR ALL TABLES;` (`FOR ALL TABLES` requires superuser; add tables explicitly otherwise).
4. Create a subscription on the new cluster with `copy_data = true`. Monitor initial synchronization through `pg_subscription_rel` and `pg_stat_subscription`.
5. Reconcile sequences. PostgreSQL 19+ can publish sequences (`ALL SEQUENCES` in the publication) and `REFRESH SEQUENCES` after initial synchronization; on older majors, or when sequences are not published, read `last_value` from `pg_sequences` on the old cluster and `setval` on the new one after quiescing writes.
6. Handle objects logical replication does not cover: large objects, unlogged tables, some DDL, and schema changes. Plan each or exclude it.
7. Cut over: stop writes, wait until the subscription's apply position reaches the old cluster's flush LSN, drop the subscription, set sequences, and point the application at the new cluster.
8. Keep the old cluster read-only and available until the rollback window closes. Reversing after new writes requires a deliberate reverse-subscription plan, not a guess.

Conflict handling, replica identity and two-phase commit need their own design; do not add them casually during a cutover.

## Rollback and failure

- **`--link` failure before the new cluster starts**: follow the `pg_upgrade` output. Link mode may be recoverable by removing the `.old` suffix from `global/pg_control`; once the new cluster has started, the shared files are unsafe and only a backup restore is safe.
- **Failure after the new cluster accepts writes**: the old cluster is behind. A rollback is a restart or restore plus loss of writes since cutover. State the loss window before starting.
- **Extension missing**: startup or `CREATE EXTENSION` fails. Install the matching package and retry on a copy; do not edit extension files by hand.
- **Collation change**: indexes built under the old collation may be corrupt or ordered differently. Reindex affected objects and verify with application queries.
- **Plan regression**: run `ANALYZE`, compare plans on the new version, and address statistics or configuration before changing queries. Defer query tuning to `postgresql-queries`.
- **Replication not configured**: the new primary has no standby. Rebuild replication and verify lag before declaring completion.

## Verification

```sql
SELECT version();
SELECT extname, extversion FROM pg_extension ORDER BY 1;
SELECT datname, datcollate, datctype FROM pg_database;
SELECT count(*) FROM pg_prepared_xacts;
SELECT slot_name, slot_type, active FROM pg_replication_slots;
```

Complete when the target version is recorded, `pg_upgrade --check` passed, extensions and collations are valid, statistics are refreshed, application and replication smoke tests pass, a post-upgrade backup exists, and the rollback limit (including any `--link` loss) is written down.

## Sources

- PostgreSQL 19, `pg_upgrade`: https://www.postgresql.org/docs/19/pgupgrade.html (referenced 2026-12-07).
- PostgreSQL 19, *Upgrading a PostgreSQL Cluster*: https://www.postgresql.org/docs/19/upgrading.html (referenced 2026-12-07).
- PostgreSQL 19, *Logical Replication*: https://www.postgresql.org/docs/19/logical-replication.html (referenced 2026-12-07).
- PostgreSQL 19, *Release Notes*: https://www.postgresql.org/docs/19/release.html (referenced 2026-12-07; read the notes for the specific target major).
- PostgreSQL 19, `amcheck`: https://www.postgresql.org/docs/19/amcheck.html (referenced 2026-12-07).
- Amazon RDS for PostgreSQL major-version upgrades: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_UpgradeDBInstance.PostgreSQL.html (referenced 2026-12-07; platform-conditional).
- Google Cloud SQL for PostgreSQL major-version upgrade: https://cloud.google.com/sql/docs/postgres/upgrade-major-db-version-inplace (referenced 2026-12-07; platform-conditional).
- OWASP, *Database Security Cheat Sheet* (privileged upgrade access): https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html (referenced 2026-12-07).
