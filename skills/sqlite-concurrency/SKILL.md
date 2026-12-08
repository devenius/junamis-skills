---
name: sqlite-concurrency
description: "Use for SQLite concurrency, locking and durability problems: database-is-locked errors, choosing WAL versus rollback journal, busy timeouts, BEGIN IMMEDIATE versus DEFERRED, checkpoint starvation and unbounded WAL growth, synchronous levels and crash guarantees, connection-per-thread versus a single writer queue, and multi-process or mobile access. Measures the workload and filesystem before changing pragmas."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sqlite
  category: data-persistence
  kind: capability
---

# SQLite concurrency

## Purpose and activation

Own SQLite's concurrency and durability behavior: the single-writer model, WAL versus rollback journals, reader and writer snapshots, `SQLITE_BUSY` handling, busy timeouts, `BEGIN IMMEDIATE`, checkpointing, synchronous modes, and thread/process access. The outcome is an application where concurrent readers and a writer coexist without user-visible lock errors, with a stated durability guarantee.

Activate when:

- the app throws `database is locked` or `database table is locked` under load;
- deciding whether to use WAL and what `synchronous=NORMAL` actually guarantees;
- two processes open the same file and one starves the other;
- the `-wal` file grows without bound after a long read;
- choosing between a connection per thread, a single writer queue and a serialized mode;
- a mobile app's background work contends with the UI;
- a crash or power loss must lose at most a stated amount of data.

Do not activate for schema or migration design (`sqlite-design`), backup, integrity or distribution (`sqlite-operations`), or general cross-engine transaction isolation (`database-transactions`).

## When not to use

| Concern | Use instead |
|---|---|
| Adding a column, changing a type, foreign keys | `sqlite-design` |
| Backup, restore, integrity check, vacuum, shipping the file | `sqlite-operations` |
| Isolation anomalies and retry across engines | `database-transactions` |
| Query cost and index choice | `database-performance` |
| HTTP retries, circuit breakers | `backend-resilience` |
| More writers than one host can serialize | `database` for engine selection |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Library and driver | `sqlite_version()`, driver version, `PRAGMA compile_options` (look for `THREADSAFE`), driver defaults for transactions and busy timeout. |
| Current pragmas | `journal_mode`, `synchronous`, `busy_timeout`, `wal_autocheckpoint`, `page_size`, `cache_size`, `locking_mode`. |
| Process/thread model | How many processes and threads open the file; connection pooling; whether a connection is shared. |
| Filesystem | Local disk, NFS/SMB, container overlay, read-only media, mobile sandbox. |
| Workload | Writes per second, write transaction duration, read concurrency, long-running reports, batch jobs. |
| WAL state | `-wal` and `-shm` sizes; checkpoint frequency; whether any reader holds a long snapshot. |
| Errors | Exact error codes (`SQLITE_BUSY`, `SQLITE_BUSY_SNAPSHOT`, `SQLITE_LOCKED`), stack traces, timing. |
| Durability need | What may be lost on power loss, in user terms. |
| Acceptance | No user-visible lock error under the expected load; bounded WAL; the durability claim tested. |

```sql
PRAGMA journal_mode;
PRAGMA synchronous;
PRAGMA busy_timeout;
PRAGMA wal_autocheckpoint;
PRAGMA locking_mode;
PRAGMA wal_checkpoint;
```

## Workflow

1. **Discover the model.** Version, pragmas, connections, processes, filesystem and thread-safety compile option.
2. **Measure the workload.** Writers per second, transaction duration, read concurrency, WAL growth and checkpoint frequency. Identify long readers and long writers.
3. **Choose journal and durability.** WAL for concurrent readers; `synchronous=FULL` or `NORMAL` matched to the data-loss requirement. State the guarantee in user terms.
4. **Choose the connection model.** One connection per thread, a single writer queue/actor, or a serialized connection. Avoid sharing a connection across threads.
5. **Set busy handling.** `busy_timeout` sized to the longest expected write; `BEGIN IMMEDIATE` for write transactions; bounded retries only for transient `SQLITE_BUSY`.
6. **Control checkpoints.** Set `wal_autocheckpoint` and a checkpoint policy; ensure no reader holds a snapshot indefinitely; monitor WAL size.
7. **Verify.** Run a concurrent harness with the real driver and file. Assert no lock errors, bounded WAL and correct final state. Simulate a crash for the durability claim.
8. **Report.** Pragmas, connection model, measured limits, durability guarantee, checkpoint policy and residual risk.

## Correctness, security and operations

### The single-writer model

SQLite allows one writer per database file at a time. Under WAL, readers proceed against a snapshot while the writer appends. Write throughput is bounded by fsync and transaction duration, not CPU. Writers queue; a long write transaction blocks all other writers and, with a rollback journal, blocks readers too.

### Journal modes

- `DELETE` (default), `TRUNCATE`, `PERSIST`: rollback journal; readers and the writer block each other during commit.
- `MEMORY`, `OFF`: no crash safety; reject for persistent data.
- `WAL`: concurrent readers with one writer, `-wal` and `-shm` files, requires shared memory. WAL mode is persistent in the file.

### WAL mechanics

- Commits append frames to the WAL; a checkpoint copies frames back into the main database.
- Default autocheckpoint runs at about 1000 pages.
- `PRAGMA wal_checkpoint(PASSIVE|FULL|RESTART|TRUNCATE)`: PASSIVE never blocks; FULL waits for readers/writers; RESTART also waits to reset the log; TRUNCATE also truncates the file.
- A long read transaction keeps an old snapshot and blocks a checkpoint from completing, so the WAL grows. Bound read transactions and monitor WAL size.
- `journal_size_limit` caps the WAL file's retained size after a checkpoint.

### Busy handling and transactions

- `busy_timeout` makes a blocked operation wait up to the timeout instead of returning immediately. It is not a retry policy and not a fix for long transactions.
- `BEGIN DEFERRED` (the default) starts a read and upgrades on first write; the upgrade can fail with `SQLITE_BUSY` even with a timeout if another writer committed in between. Use `BEGIN IMMEDIATE` for write transactions so the lock is taken up front.
- `SQLITE_BUSY_SNAPSHOT` occurs in WAL when a read transaction tries to upgrade after the snapshot is stale; retrying the whole transaction is the fix.
- Keep write transactions short. Do no network, UI or file I/O inside. Never hold a transaction across user think-time.
- SQLite transactions are serializable in effect because there is one writer; under WAL a reader sees a consistent snapshot. `PRAGMA read_uncommitted` is rarely appropriate.
- Use `SAVEPOINT` for nested work; `BEGIN` does not nest.

### Durability

- `synchronous=FULL`: fsync at commit; a committed transaction survives power loss (assuming the OS and hardware honor fsync).
- `synchronous=NORMAL` under WAL: the WAL is synced at checkpoint, not every commit. A power loss can lose recent committed transactions but should not corrupt the database. On macOS, `fullfsync` changes the sync behavior.
- `synchronous=OFF`: no guarantee; power loss can corrupt.
- Match the mode to the data-loss requirement and say what can be lost.

### Threads, processes and filesystems

- `SQLITE_THREADSAFE=1` (serialized, default in many builds), `2` (multi-thread, no shared connection), `0` (single-thread). Check `PRAGMA compile_options`.
- One connection per thread, or a single writer actor. Sharing one connection across threads is only safe in serialized mode and even then can serialize unexpectedly.
- Connection pools add little for an embedded database; a single writer plus per-thread readers is simpler.
- WAL requires shared memory: all processes must be on the same host. Network filesystems break locking and shared memory; corruption is possible. Refuse or document.
- Read-only media and `immutable` databases have special open rules; see `sqlite-operations`.

Version-dependent: WAL exists since 3.7.0; a WAL-reset corruption bug was fixed in 3.51.3 (2026-03-13); read-only WAL opened since 3.22.0. Check the installed version.

## Failure modes and recovery

- **`database is locked` surfaced to users.** No busy timeout, long write transaction, or deferred upgrade. Fix the transaction shape and timeout; do not retry forever.
- **Deferred upgrade fails.** `BEGIN` then read then write returns `SQLITE_BUSY`. Use `BEGIN IMMEDIATE`.
- **Long reader blocks checkpoint.** WAL grows to disk pressure. Bound read transactions, checkpoint deliberately.
- **WAL on a network filesystem.** Shared-memory and locking assumptions break. Refuse or document.
- **`synchronous=OFF` or `journal_mode=MEMORY`.** Power loss can corrupt. Reject for persistent data.
- **Connection shared across threads.** Corruption or undefined behavior unless serialized mode is compiled and used correctly.
- **Unbounded retry loop.** Masks contention and can spin. Cap and back off; surface persistent failure.
- **Checkpoint on every write.** Excess fsync and latency. Let autocheckpoint work and tune.
- **Destructive commands.** `wal_checkpoint(TRUNCATE)` and changing `journal_mode` can block; require a backup and approval on user data.

Recovery: capture the error code, the transaction that was open, and the WAL size before changing anything. If corruption is suspected, move to `sqlite-operations`.

## Verification and completion criteria

The concurrency design is complete when:

- journal mode, synchronous level, busy timeout and connection model are recorded;
- a concurrent reader/writer harness passes with no user-visible lock error;
- WAL growth is bounded by a checkpoint policy and read-transaction bounds;
- the durability guarantee is stated in user terms and tested with a simulated crash where possible;
- any residual `SQLITE_BUSY` path or unsupported filesystem is called out;
- no test is reported as run unless it was.

## Related first-party skills

- `sqlite`: family entry point and shared pragma/file rules.
- `sqlite-design`: transaction boundaries, schema and migrations.
- `sqlite-operations`: backup, integrity and WAL file handling.
- `database-transactions`: cross-engine isolation, retry and idempotency.
- `database-performance`: measurement and index-cost method.
- `backend-resilience`: bounded retries and timeouts at the application layer.
- `mobile`, `electron`, `tauri`: platform lifecycle, background execution and filesystem.
- `observability`: app-level lock and latency telemetry.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to SQLite concurrency; the official SQLite documentation and `database-transactions` cover it.

## Sources

- SQLite home page, current release 3.55.0 (2026-12-07), checked 2026-12-08: https://sqlite.org/
- SQLite, "Write-Ahead Logging" (updated 2026-08-25), checked 2026-12-08: https://sqlite.org/wal.html
- SQLite, "Transaction" (updated 2026-02-18), checked 2026-12-08: https://sqlite.org/lang_transaction.html
- SQLite, "Appropriate Uses For SQLite" (updated 2025-05-31), checked 2026-12-08: https://sqlite.org/whentouse.html
- SQLite release history, checked 2026-12-08: https://sqlite.org/changes.html

## Reference map

- [WAL](references/wal.md): load when enabling WAL, tuning checkpoints, or diagnosing WAL growth.
- [Busy and transactions](references/busy-and-transactions.md): load for `SQLITE_BUSY`, timeouts, `BEGIN IMMEDIATE` and retry bounds.
- [Durability](references/durability.md): load when choosing `synchronous` or stating crash guarantees.
- [Threading and filesystems](references/threading-and-filesystems.md): load for connection models, thread-safety options and network-share limits.
- [Sources](references/sources.md): load when recording evidence or checking a version claim.
