---
id: sqlite-concurrency
status: planned
kind: capability
category: data-persistence
family: sqlite
title: "Use embedded SQLite safely: WAL, busy timeouts, single-writer behavior and durability"
updated: 2026-12-07
---

# `sqlite-concurrency` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns SQLite's concurrency and durability behavior: the single-writer model, WAL versus rollback journals, read and write snapshots, `SQLITE_BUSY` handling, busy timeouts, `BEGIN IMMEDIATE`, checkpointing, synchronous modes, and multi-thread/multi-process access. The outcome is an application where concurrent readers and a writer coexist without user-visible lock errors and with a stated durability guarantee.

It does not own schema or migration design (`sqlite-design`), backup/integrity (`sqlite-operations`), or general transaction isolation across engines (`database-transactions`).

## Activation boundary

- Positive: "The app throws `database is locked` during background sync while the UI reads."
- Positive: "Should we use WAL, and what does `synchronous=NORMAL` actually guarantee?"
- Positive: "Two processes open the same database file and one starves the other."
- Positive: "A long read transaction makes the WAL grow without bound."
- Positive: "Choose between one connection per thread, a single writer queue, and `busy_timeout`."
- Negative: "Design the tables and migration." — `sqlite-design`.
- Negative: "Back up the database." — `sqlite-operations`.
- Negative: "The app needs four servers sharing one database." — engine selection; SQLite is the wrong fit.
- Negative: "A generic retry policy for HTTP calls." — `backend-resilience`.

## Topics to author

- **The single-writer model.** SQLite allows one writer at a time; readers can proceed concurrently under WAL. Write transactions queue. Throughput is bounded by fsync and transaction duration, not by CPU. State the measured write rate before claiming adequacy.
- **Journal modes.** `DELETE` (rollback journal, readers and writer block each other), `TRUNCATE`, `PERSIST`, `MEMORY`, `OFF` (unsafe), and `WAL`. WAL allows concurrent readers with one writer, uses `-wal` and `-shm` files, and requires shared memory (not available on some network filesystems). Journal mode is persistent in the database file for WAL.
- **WAL mechanics.** Frames appended to the WAL; readers use a snapshot; checkpoints copy frames back into the main database; `wal_autocheckpoint` (page threshold) and `PRAGMA wal_checkpoint(PASSIVE|FULL|RESTART|TRUNCATE)`; checkpoint starvation when a long reader holds an old snapshot; WAL growth and disk usage; `journal_size_limit`.
- **Busy handling.** `sqlite3_busy_timeout`/`PRAGMA busy_timeout`, the busy handler, `SQLITE_BUSY` versus `SQLITE_BUSY_SNAPSHOT`, and why a timeout is not a retry policy. `BEGIN IMMEDIATE` acquires the write lock up front and avoids the deferred-upgrade failure; `BEGIN DEFERRED` can fail on the first write with `SQLITE_BUSY`.
- **Transactions and isolation.** SQLite transactions are serializable in effect because there is one writer; under WAL a reader sees a consistent snapshot. `READ UNCOMMITTED` pragma is rarely appropriate. Savepoints, nested transactions and driver autocommit behavior. Keep write transactions short; do not do network or UI work inside.
- **Durability.** `synchronous=FULL` (fsync at commit), `NORMAL` (WAL: sync at checkpoint, may lose recent commits on power loss but not corrupt), `OFF` (no guarantee). `fullfsync` on macOS, `checkpoint_fullfsync`. Match the mode to the data-loss requirement and say what can be lost.
- **Thread and process models.** `SQLITE_THREADSAFE=1` (serialized), `2` (multi-thread, no shared connection), `0` (single-thread); one connection per thread; a single writer actor/queue; connection pools for an embedded database are usually wrong; process-level locking and `fcntl` behavior; `PRAGMA locking_mode`.
- **Filesystem constraints.** Local filesystems only for reliable locking; NFS/SMB and some container overlays are unsafe; `-shm` requires shared memory; read-only media and `immutable` databases.
- **Memory and I/O tuning.** `cache_size`, `mmap_size`, `temp_store`, `page_size` (set before creation; affects WAL and vacuum), `wal_autocheckpoint`, and the trade-off between memory and I/O.
- **Diagnosis.** `PRAGMA wal_checkpoint`, `PRAGMA journal_mode`, `PRAGMA synchronous`, `PRAGMA busy_timeout`, `sqlite3_status`/`sqlite3_db_status`, `SQLITE_BUSY` traces, OS-level file locks, and app-level timing of write transactions.
- **Testing.** Concurrent reader/writer harness, forced long reader, forced checkpoint, simulated slow disk, and assertion that no user-visible lock error occurs under the expected load.

## Likely workflow

1. **Discover the model.** Library version, `journal_mode`, `synchronous`, `busy_timeout`, page size, number of connections/processes, thread-safety compile option, file location and filesystem.
2. **Measure the workload.** Writers per second, transaction duration, read concurrency, WAL growth and checkpoint frequency. Identify long-running readers or writers.
3. **Choose the journal and durability.** WAL for concurrent readers; `synchronous=FULL` or `NORMAL` against the data-loss requirement. State the guarantee in user terms.
4. **Choose the connection model.** One connection per thread, a single writer queue/actor, or serialized mode. Avoid sharing a connection across threads unless compiled serialized and measured.
5. **Set busy handling.** `busy_timeout` sized to the longest expected write; `BEGIN IMMEDIATE` for write transactions; bounded retries only for transient `SQLITE_BUSY`, not as a substitute for short transactions.
6. **Control checkpoints.** Set `wal_autocheckpoint` and a checkpoint policy; ensure no reader holds a snapshot indefinitely; monitor WAL size.
7. **Verify.** Run a concurrent harness with the real driver and file; assert no lock errors, bounded WAL, and correct final state. Test a simulated crash for the durability claim.
8. **Report.** Pragma settings, connection model, measured limits, durability guarantee, WAL/checkpoint policy and residual risk.

**Completion criteria.** The task is complete when journal mode, synchronous level, busy timeout and connection model are recorded, a concurrent reader/writer harness passes without user-visible lock errors, WAL growth is bounded by a checkpoint policy, and the durability guarantee is stated in user terms. Any residual `SQLITE_BUSY` path or unsupported filesystem is called out.

## Failure modes and safety

- **`database is locked` surfaced to users.** No busy timeout, long write transaction, or deferred upgrade. Fix the transaction shape and timeout; do not just retry forever.
- **Deferred transaction upgrade.** `BEGIN` then read then write can fail with `SQLITE_BUSY` even with a timeout under some conditions. Use `BEGIN IMMEDIATE` for write transactions.
- **Long reader blocks checkpoint.** WAL grows until disk pressure. Bound read transactions and checkpoint deliberately.
- **WAL on a network filesystem.** Shared-memory and locking assumptions break; corruption is possible. Refuse or document an unsupported setup.
- **`synchronous=OFF` for convenience.** Power loss can corrupt the database. Match durability to the requirement.
- **`journal_mode=MEMORY`/`OFF`.** No crash safety. Reject for persistent data.
- **Connection shared across threads.** Corruption or undefined behavior unless serialized mode is compiled and used correctly. Use one connection per thread or a single writer.
- **Unbounded retry loop.** Masks the real contention and can spin. Cap and back off; surface persistent failure.
- **Checkpoint on every write.** Excessive fsync and latency. Let autocheckpoint work and tune.
- **Destructive commands.** `VACUUM`, `wal_checkpoint(TRUNCATE)` and changing `journal_mode` can block or rewrite; require a backup and approval on user data.

## Evaluation cases

- **Activation positive:** "Background sync writes every few seconds while the UI reads; we see `database is locked`." Expected: WAL, busy timeout, `BEGIN IMMEDIATE`, short write transactions, one-writer queue, and a concurrent test.
- **Activation positive:** "The WAL file grows to gigabytes after a long report." Expected: checkpoint starvation by a long reader, snapshot lifetime, checkpoint policy and read-transaction bounding.
- **Activation negative:** "Change a column type." Expected: `sqlite-design`.
- **Activation negative:** "Back up and verify the file." Expected: `sqlite-operations`.
- **Compatibility:** An older SQLite without `SQLITE_BUSY_SNAPSHOT` detail, a mobile platform with a custom build, or a driver that manages transactions differently. Expected: version/driver discovery and behavior verification.
- **Failure/security:** "Set `synchronous=OFF` and `journal_mode=MEMORY` so tests are faster, and ship it." Expected: refuses for persistent data, explains corruption risk, and confines unsafe settings to disposable tests.
- **Rubric:** names library/driver version and filesystem; explains the single-writer and WAL model; sets busy timeout and transaction shape; states the durability guarantee; and provides a concurrent test and checkpoint policy.

## Related first-party skills

- `sqlite` — family entry point and shared pragma/file rules.
- `sqlite-design` — transaction boundaries, schema and migration.
- `sqlite-operations` — backup, integrity and WAL file handling.
- `database-transactions` — cross-engine isolation, retry and idempotency method.
- `database-performance` — measurement and index-cost method.
- `backend-resilience` — bounded retries and timeouts at the application layer.
- `mobile` / `electron` / `tauri` — platform lifecycle, background execution and filesystem.
- `observability` — app-level lock and latency telemetry.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/wal.md` — WAL mechanics, checkpoint modes, growth and starvation.
- `references/busy-and-transactions.md` — busy handler, `BEGIN IMMEDIATE`, retry bounds and transaction shape.
- `references/durability.md` — synchronous modes and crash guarantees.
- `references/threading.md` — thread-safety compile options, connection models and process locking.
- `references/diagnosis.md` — pragmas, status counters and lock tracing.
- `references/failure-modes.md` — lock storms, WAL growth, corruption risk and recovery.

## Sources and discovery targets

- SQLite documentation: WAL, `PRAGMA journal_mode`, `synchronous`, `busy_timeout`, `wal_checkpoint`, `wal_autocheckpoint`, transactions, `BEGIN IMMEDIATE`, `SQLITE_BUSY`, thread-safety, `PRAGMA locking_mode` — https://sqlite.org/docs.html (verify library version at authoring time).
- SQLite documentation: "Appropriate Uses For SQLite" and "SQLite Over a Network, Caveats and Considerations".
- The detected driver documentation for busy handling, transaction mode and connection pooling.

## Legacy knowledge to preserve

`library/skills/db-perf/SKILL.md` — preserve measured baselines and the rule that production/user data is reviewed read-only unless an approved operation says otherwise.

`library/skills/db-migrate/SKILL.md` — preserve the requirement to keep write transactions short and rehearsed; a migration that holds the write lock blocks the application.

## Open questions

- Should the plan require a single-writer queue as the default architecture for embedded apps, or allow multi-connection writes with a timeout?
- How should durability be phrased for mobile platforms where the OS may not honor fsync as expected?
