# WAL

## When to load this reference

Load when enabling or disabling WAL, tuning checkpoints, diagnosing an unbounded `-wal` file, or explaining why readers and a writer can coexist.

## What WAL changes

In rollback-journal mode, a writer copies original pages to the journal and writes changes into the database; readers and the writer block each other during commit. In WAL mode, changes are appended to a separate `-wal` file and a commit is a record appended there. Readers keep reading the last consistent snapshot of the main file while the writer appends. The result:

- Readers do not block the writer and the writer does not block readers.
- There is still exactly one writer at a time.
- The `-wal` and `-shm` files are part of the database state while connections are open.

WAL is available since 3.7.0 (2010-07-21) and is persistent: once set, the file reopens in WAL mode. Other journal modes revert to `DELETE` on reopen.

## Enabling

```sql
PRAGMA journal_mode = WAL;   -- returns 'wal' on success, else the prior mode
PRAGMA synchronous = NORMAL; -- or FULL, see durability.md
```

Always check the returned value. If the VFS lacks shared memory (some network filesystems, some read-only setups), the pragma returns the old mode and WAL is not active.

## Checkpointing

A checkpoint copies committed frames from the WAL back into the main database. It can run while readers are active, but it must stop at the oldest active reader's snapshot. Until it reaches the end of the WAL, the WAL cannot be reset and keeps growing.

Modes:

| Mode | Behavior | Use |
|---|---|---|
| `PASSIVE` (default, autocheckpoint) | Does as much as possible without blocking anyone | Routine |
| `FULL` | Waits for readers and writers to finish, checkpoints everything | Maintenance window |
| `RESTART` | Like FULL and waits until the next writer can restart the WAL | Controlled reset |
| `TRUNCATE` | Like RESTART and truncates the file to zero | Reclaiming disk; can block readers |

```sql
PRAGMA wal_checkpoint;            -- report busy, log pages, checkpointed pages
PRAGMA wal_checkpoint(PASSIVE);
PRAGMA wal_checkpoint(TRUNCATE);
PRAGMA wal_autocheckpoint;        -- pages, default 1000
PRAGMA wal_autocheckpoint = 1000;
PRAGMA journal_size_limit;        -- cap retained WAL size after checkpoint
```

## Why the WAL grows

1. **Checkpoint starvation**: at least one reader always holds an old snapshot, so no checkpoint completes. Long-running reports, an unclosed cursor, or an ORM session that stays open are common causes.
2. **Autocheckpoint disabled** or set very high.
3. **A huge write transaction**: the WAL cannot be reset mid-transaction.
4. **Many overlapping readers** with no reader gap.

Fixes: bound read transactions (close cursors, commit or roll back promptly), schedule a `RESTART`/`TRUNCATE` checkpoint in a quiet period, reduce transaction size, and monitor `-wal` size as a metric.

## Costs and caveats

- Extra files complicate backup, distribution and file-format use. See `sqlite-operations`.
- Page size cannot change while in WAL mode; leave WAL, set `page_size`, then `VACUUM`.
- WAL does not work over network filesystems because shared memory cannot span hosts.
- The WAL-reset corruption bug (present 3.7.0 through 3.51.2) was fixed in 3.51.3 (2026-03-13); upgrade where possible.
- Queries can still return `SQLITE_BUSY` in rare cases (exclusive locking, close cleanup, crash recovery). Handle it.

## Diagnosis

```sql
PRAGMA journal_mode;
PRAGMA wal_checkpoint;
PRAGMA wal_autocheckpoint;
-- file sizes from the shell:
-- ls -l app.db app.db-wal app.db-shm
```

Record the mode, the WAL size, the oldest open read transaction, and the checkpoint result before changing settings.
