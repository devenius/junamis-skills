# Child routing

## When to load this reference

Load when selecting among `sqlite-design`, `sqlite-concurrency`, `sqlite-operations` and `libsql`, deciding which two of the four a task needs, or explaining why a child was rejected.

## Routing table

| Signal in the request | Primary child | Why |
|---|---|---|
| "Add a column", "change a type", "add NOT NULL", "should this be STRICT", "WITHOUT ROWID", "foreign keys are off", "orphan rows", "money stored as REAL", "migration failed" | `sqlite-design` | Schema, types, constraints, keys, indexes and migrations live there. |
| "`database is locked`", "WAL grows", "busy timeout", "BEGIN IMMEDIATE", "synchronous=NORMAL", "two processes contend", "connection per thread" | `sqlite-concurrency` | Locking, WAL, busy handling, durability and multi-process behavior live there. |
| "Back up while running", "restore", "integrity_check failed", "corrupt after crash", "file is huge, vacuum?", "ship a read-only database", "`-wal` in the bundle" | `sqlite-operations` | Backup, integrity, space, corruption and distribution live there. |
| "`libsql:` URL", "`@libsql/client`", "`sqld`", "embedded replica", "sync to Turso", "database auth token", "vector search", "Turso or Turso Database?" | `libsql` | libSQL deployment modes, remote access, replication, auth and vector search live there; it inherits SQLite semantics. |

## Pairings

Two children are commonly needed together:

- **Design + operations**: any migration that rebuilds a table must be preceded by a verified backup. The design child owns the migration; the operations child owns the backup and restore rehearsal.
- **Concurrency + operations**: WAL growth, checkpoint policy and backup consistency are coupled. The concurrency child chooses checkpoint policy; the operations child makes a consistent backup that accounts for the WAL.
- **Design + concurrency**: long write transactions during a migration block the application. The design child sequences the migration; the concurrency child bounds the lock hold.
- **libSQL + operations**: an embedded replica still has a local file with a WAL, backup and distribution needs. The libSQL child owns the deployment mode and sync; the operations child owns the file lifecycle and a consistent backup.

All four are needed mainly for a full embedded-app review that also spans a libSQL server or replica: schema and migrations, runtime locking, file lifecycle and the remote deployment model.

## Non-selection is a decision

Write it down explicitly:

- "No `sqlite-concurrency` because there is no measured contention and the workload is single-threaded."
- "No `sqlite-operations` because backup and distribution are owned by the platform team."
- "No `sqlite-design` because the schema is unchanged; this is a restore."
- "No `libsql` because the project opens a local file with the standard SQLite driver; there is no server, replica or remote URL."

A non-selection reason with evidence is a decision. Silence is an omission.

## Cross-family hand-offs

| Need | Skill |
|---|---|
| Portable SQL, joins, window functions | `sql` |
| Engine choice or persistence strategy | `database` |
| Logical modeling before SQLite translation | `database-modeling` |
| Rollout sequencing and expand/contract | `database-migrations` |
| Isolation and retry across engines | `database-transactions` |
| Encryption, key management, file permissions | `database-security` |
| RPO/RTO and restore drills | `database-reliability` |
| Platform paths and sandbox | `mobile`, `electron`, `tauri` |

Hand off the concern, not the whole task. Keep the SQLite-specific constraints here and in the chosen child.

## Ordering

Sequence by risk, not by the order in the request:

1. Data-loss and correctness: foreign-key enforcement, a verified backup, a rehearsed migration.
2. Concurrency and durability: journal mode, transaction shape, busy handling.
3. Performance and maintenance: indexes, checkpoint tuning, vacuum.
4. Distribution and observability: shipping the file, telemetry.

A later step must not be able to invalidate an earlier guarantee.
