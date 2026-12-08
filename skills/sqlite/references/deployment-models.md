# Deployment models

## When to load this reference

Load when deciding whether SQLite fits a workload, or when the embedding shape (mobile, desktop, CLI, edge, test, single-node service) changes the concurrency, durability or file-lifecycle advice.

## The one question that decides most cases

Is the database file on the **same host** as every process that opens it, and are there **few enough concurrent writers** that they can take turns?

- Same host, writers queue in milliseconds: SQLite is usually the right engine.
- Data across a network from the code that issues SQL: prefer a client/server engine.
- Many concurrent writers that cannot queue: prefer a client/server engine.

This is the guidance in "Appropriate Uses For SQLite": SQLite competes with `fopen()`, not with a database server. It is excellent at local, read-heavy, single-writer work and poor at shared multi-host access.

## Embedding shapes

| Shape | Typical concurrency | Key constraints |
|---|---|---|
| Mobile app (iOS/Android) | One app process, background work | The OS may ship an older SQLite; app sandbox paths; background suspension can abort writes; file may be backed up by the OS. |
| Desktop app (Electron, Tauri, native) | UI process plus background jobs | Multiple processes may open the same file; app updates must not overwrite user data; the bundle is read-only. |
| CLI or local tool | Single process | Simple file lifecycle; still version the schema. |
| Edge / serverless function | Many short-lived instances | Ephemeral filesystem; a file-local database is not shared across instances. Use only with a single writer or per-instance data. |
| Test suite | Single process, high churn | In-memory or temporary file; unsafe durability settings are acceptable only here. |
| Small single-node service | One process, a thread pool | One writer actor or a bounded pool; WAL; real backups. |

## When SQLite is the wrong choice

- Several application servers must share one database over a network.
- The file lives on NFS, SMB or another network share. Locking is buggy in many implementations and corruption is possible; this is a filesystem problem SQLite cannot fix.
- Sustained write concurrency exceeds what one serialized writer can deliver and cannot be reshaped into a queue.
- The dataset must exceed a single file the filesystem can hold (SQLite's own limit is far larger than most filesystems).
- The organization needs server-side roles, network access control or centralized backup as a hard requirement.

State the threshold you measured, not a slogan. "One writer, writes under 5 ms, reads dominate" is evidence; "SQLite is fast" is not.

## File versus in-memory

- `:memory:` and `file::memory:?cache=shared` exist, but each connection gets its own private database unless shared cache is used. In-memory databases vanish on close and cannot use WAL.
- A temporary file is better when you need WAL, multiple connections or a large working set.
- For tests, prefer a fresh temporary file per test when the production path uses a file; in-memory hides WAL and locking behavior.

## Bundled versus user data

Two different files often live in one application:

- **Bundled reference data**: read-only, shipped inside the app, replaced on update. Open read-only or `immutable`.
- **User data**: writable, created on first run, never overwritten by an update. Copy the bundled seed once, then migrate.

Never ship a writable database inside the app bundle, and never let an update replace the user database. See `sqlite-operations` for the distribution procedure.

## Reporting

Record the shape, number of processes and threads, filesystem type, and whether the file leaves the device. If any answer is unknown, mark it as an assumption and give the check that would confirm it.
