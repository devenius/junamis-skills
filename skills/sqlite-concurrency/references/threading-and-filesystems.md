# Threading and filesystems

## When to load this reference

Load when designing the connection model, checking thread-safety compile options, or deciding whether a network filesystem or container overlay is safe.

## Thread-safety modes

SQLite is compiled with `SQLITE_THREADSAFE` set to one of:

| Value | Name | Meaning |
|---|---|---|
| 1 | Serialized | A single connection may be used by multiple threads; SQLite serializes access with mutexes. Default in many builds. |
| 2 | Multi-thread | Connections must not be shared across threads, but different connections may be used in different threads. |
| 0 | Single-thread | No mutexes; the application must not use the database from more than one thread. |

Check with `PRAGMA compile_options;` (look for `THREADSAFE=...`). Do not assume the default; language runtimes and mobile platforms build differently.

Even in serialized mode, sharing one connection across threads serializes them and can produce surprising transaction interleaving. Prefer:

- **One connection per thread** for readers, plus
- **A single writer** (an actor, queue or dedicated thread) that owns the write connection.

This keeps transactions unambiguous and write contention explicit.

## Connection pools

A pool is usually the wrong abstraction for an embedded database. There is no network latency to hide, and multiple write connections just contend for the same lock. A small reader pool plus one writer is simpler and easier to reason about. If a framework imposes a pool, bound it and verify the busy timeout and transaction mode of every pooled connection.

## Process model

Multiple processes can open the same file, coordinated by OS file locks. This works on a local filesystem. It does not work reliably when:

- The file is on NFS, SMB/CIFS or another network filesystem with broken or advisory locking.
- WAL is used, because `-shm` shared memory cannot span hosts (and some containers/mounts).
- The filesystem has caching semantics that violate POSIX locks.
- Two containers on different hosts mount the same volume.

In those cases, corruption is possible. Refuse, or document an explicitly unsupported setup with the user's informed decision.

## Filesystem checks

Before trusting a deployment:

1. Identify the mount and filesystem type (`findmnt`, `mount`, or the platform API).
2. Confirm it is local to the host.
3. Confirm POSIX advisory locking works (a small two-process lock test).
4. For WAL, confirm shared memory works by setting `journal_mode=WAL` and checking the return value.
5. Check free space and inode limits; SQLite needs room for the database, WAL and temporary files.

## Read-only and immutable

- A bundled database can be opened read-only (`mode=ro`) or with `immutable=1` when it truly never changes. `immutable` skips locking and is safe only if no one writes.
- A read-only WAL database needs the `-wal`/`-shm` files present, a writable directory, or `immutable` (since 3.22.0).
- Convert to `journal_mode=DELETE` before burning a database onto read-only media where possible.

## Platform notes

- **Mobile**: the app sandbox path, background suspension, and OS-level file protection matter. A transaction interrupted by suspension rolls back safely.
- **Desktop (Electron/Tauri)**: several processes (main, renderer, workers) may open the same file; centralize writes.
- **Containers**: an overlay filesystem may be fine for locking but is not shared across hosts; a bind-mounted volume is only safe if it is a local filesystem on one host.

## Checklist

- Thread-safety mode known.
- Connection ownership documented (per thread, single writer).
- Filesystem verified local, with a lock test.
- WAL verified to activate, not assumed.
- Read-only/immutable opens used only when truly read-only.
