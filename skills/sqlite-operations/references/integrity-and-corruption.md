# Integrity and corruption

## When to load this reference

Load when an integrity check fails, the application reports `SQLITE_CORRUPT` or "database disk image is malformed", a crash or power loss is suspected, or you are designing a scheduled check.

## Diagnostic commands

```sql
PRAGMA quick_check;        -- faster, catches most structural damage
PRAGMA integrity_check;    -- thorough, can be slow on large files
PRAGMA foreign_key_check;  -- referential integrity, separate from physical
PRAGMA cell_size_check = ON;
```

- `integrity_check` returns `ok` when healthy, otherwise one or more error rows describing the problem.
- `quick_check` skips some of the more expensive verification (for example, deep index/content cross-checks differ); use it at startup and `integrity_check` on a schedule or after an incident.
- `foreign_key_check` is unrelated to page integrity: it reports child rows with no parent, and must be run with the constraints defined in the schema.
- On a large file, bound the runtime: run in a maintenance window or a background process, not on launch.

Record the exact output. "It seemed fine" is not evidence.

## Causes of corruption

| Cause | Prevention |
|---|---|
| Power loss with `synchronous=OFF` or a memory journal | Use WAL with `NORMAL`/`FULL`; never `OFF` for user data |
| Copying a live database file | Use the backup API or `VACUUM INTO` |
| Deleting `-wal`/`-shm` after a crash | Let SQLite recover; restore from backup if needed |
| Network filesystem or broken locking | Keep the file on a local filesystem |
| Two processes on a shared connection or unsupported setup | One connection per thread; one writer |
| Hardware, bad sectors, failing storage | Check `dmesg`/SMART; keep off-device backups |
| Editing the file or `sqlite_master` by hand | Use supported DDL and the rebuild procedure |
| A WAL-reset race in SQLite before 3.51.3 | Upgrade |

## Decision tree after a failed check

1. **Stop writing.** Preserve the database, `-wal` and `-shm` exactly as they are; do not run `VACUUM`.
2. **Identify the scope.** `quick_check` versus `integrity_check` output; which tables/indexes are named.
3. **Try a clean recovery open.** Let SQLite perform WAL recovery by opening and closing normally, then re-check.
4. **Restore from a verified backup** if one exists and its age is acceptable. This is usually the best outcome.
5. **Otherwise run `.recover`** (CLI) into a new database:
   ```
   sqlite3 broken.db ".recover" | sqlite3 new.db
   ```
   It salvages as much as possible; some rows or objects may be lost.
6. **Validate the recovered file**: `integrity_check`, `foreign_key_check`, schema diff, row counts versus expectation.
7. **Disclose** exactly what was lost and what could not be verified.

Never treat `VACUUM` as a repair tool: on a corrupt file it can fail or make things worse. Never overwrite the only copy.

## Scheduled checking

- Run `quick_check` at startup only if the expected runtime is small; otherwise schedule it.
- Run `integrity_check` after a crash, after an OS or storage error, and on a periodic schedule.
- Log the result with the file size, `user_version`, and timestamp; alert on anything other than `ok`.
- Verify a backup by checking it, not by checking the primary.

## Checklist

- The exact check output is recorded.
- Writes are stopped and the original preserved before recovery.
- A verified backup was considered first.
- `.recover` output was validated before use.
- Data loss is disclosed, not hidden.
