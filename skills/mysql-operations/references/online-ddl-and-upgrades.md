# Online DDL tooling and upgrades

## When to load this reference

Load before altering a very large table under traffic, choosing between direct online DDL, `gh-ost` and `pt-online-schema-change`, or planning a major-version upgrade.

## Direct online DDL

```sql
SET SESSION lock_wait_timeout = 10;
ALTER TABLE orders ADD INDEX idx_tenant_created (tenant_id, created_at),
  ALGORITHM=INPLACE, LOCK=NONE;
```

- `ALGORITHM` and `LOCK` assert the expected profile; the statement fails if unsupported rather than silently copying.
- Even an online operation needs a metadata lock at start and end. A long-running transaction can block it, and a waiting `ALTER` blocks later queries behind it.
- Check `information_schema.INNODB_TRX` for long transactions first.
- The operation still copies index data, consumes disk and I/O, and can make replicas lag.

Read the exact operation's row in the version's Online DDL table. Do not assume from another version.

## gh-ost

- Copies rows to a ghost table, driven by the binary log (no triggers on the original).
- Throttles on replica lag and load; cutover via atomic rename.
- Requirements: binlog access (`ROW`), a replica or the primary, disk headroom, privileges.
- Caveats: foreign keys (historically limited), triggers on the original table, and the brief cutover lock.
- Test on production-sized data and keep the old table until verified.

## pt-online-schema-change

- Creates a shadow table, copies in chunks, and keeps it in sync with triggers on the original.
- Cutover via rename.
- Caveats: existing triggers conflict, foreign keys need care, and the triggers add write overhead. Chunk size and throttling must be tuned.

## Choosing

| Situation | Prefer |
|---|---|
| Small/medium table, supported online operation | Direct `ALTER` with `ALGORITHM`/`LOCK` |
| Very large table, replica capacity available, binlog access | `gh-ost` |
| No binlog access, triggers acceptable | `pt-online-schema-change` |
| Provider-managed with its own tooling | The provider's mechanism; do not assume direct access |

## Checklist for an online change

- [ ] Version, variant and row format recorded.
- [ ] Exact operation profile read for that version.
- [ ] Disk headroom (shadow table + indexes + binlogs).
- [ ] Replica capacity and lag threshold.
- [ ] Throttle settings.
- [ ] Cutover verification (row count, checksum).
- [ ] Abort and cleanup plan.
- [ ] Backup and approval.
- [ ] Old table retained until the application is verified.

## Major-version upgrades

### Before

```bash
mysqlsh -- util checkForServerUpgrade root@host:3306 --target-version=8.4
```

- Run the checker on a copy of the actual data and configuration.
- Read the target's release notes for removed and deprecated features, reserved words, changed defaults and optimizer changes.
- Check replication compatibility: a replica should not run a newer major than the source in the middle of an upgrade. Follow the documented upgrade path (for example 8.0 → 8.4, not skipping a series).
- Back up first, and verify the backup.

### During

- Test in staging with the real application and workload.
- Plan the maintenance window and the fallback.
- Upgrade replicas/servers in the documented order, then run the upgrade on the primary.
- Watch the error log and application errors.

### After

- Re-run `ANALYZE TABLE` where needed; optimizer behavior may change.
- Check removed plugins (for example authentication plugins), reserved words in queries, and changed defaults (`utf8mb4`, collation, `sql_mode`).
- Re-verify replication and backups.

### Downgrade limits

A downgrade after writes is generally unsafe; the supported fallback is restoring the pre-upgrade backup, which loses writes made after it. State that loss explicitly before upgrading.

### MariaDB

MariaDB upgrade paths and version numbers differ from MySQL. Do not apply MySQL upgrade steps to MariaDB; read MariaDB's documentation and run its own upgrade checks.

## Common failures

- Skipping the checker and hitting a removed feature in production.
- Upgrading without testing the driver/auth plugin combination.
- Assuming a managed platform offers the newest major (it often lags).
- Forgetting that an online DDL still needs a metadata lock at cutover.
- Running gh-ost without enough disk for the shadow table.
