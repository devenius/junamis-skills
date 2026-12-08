# Shared rules

## When to load this reference

Load for the pragma, WAL, foreign-key, versioning and file-lifecycle rules that every SQLite child must honor, or when two children seem to give different advice.

## Pragmas: file-scoped versus connection-scoped

Set these on **every** connection, before any transaction:

| Pragma | Typical value | Why |
|---|---|---|
| `foreign_keys` | `ON` | Off by default; per connection; a no-op inside a transaction. |
| `busy_timeout` | e.g. 5000 ms | Wait instead of failing immediately; size to the longest expected write. |
| `synchronous` | `FULL` or `NORMAL` | Durability choice; per connection. |
| `journal_mode` | `WAL` | Persistent in the file once set, but still set it at open for clarity. |
| `cache_size`, `mmap_size`, `temp_store` | workload-dependent | Per connection tuning. |

These live in the **file** and survive reconnect:

- `page_size` (before first table; cannot change while in WAL mode)
- `auto_vacuum` (before first table, or via `VACUUM`)
- `user_version`, `application_id`
- `journal_mode=WAL` (unlike other journal modes, which revert to `DELETE` on reopen)

Never assume a pragma from a previous connection. Drivers differ: some set `busy_timeout` or `foreign_keys` by default, most do not.

## WAL

- WAL lets readers and one writer proceed concurrently; it requires shared memory, so all processes must be on the same host.
- It creates `-wal` and `-shm` alongside the database. They are part of the database state, not disposable caches.
- Checkpoints copy WAL frames back into the main file. A long reader can starve a checkpoint and let the WAL grow without bound. Keep read transactions bounded and monitor WAL size.
- `PRAGMA journal_mode` returns the resulting mode; verify it actually became `wal`.

## Foreign keys

- Enforced only when `PRAGMA foreign_keys=ON` on that connection.
- The pragma is a no-op inside a multi-statement transaction.
- Index child-key columns; otherwise parent deletes scan the child table.
- Run `PRAGMA foreign_key_check;` on existing data before trusting the constraint.

## Versioning

- Discover with `sqlite_version()`, `sqlite_source_id()` and `PRAGMA compile_options`.
- Features are version-gated: `STRICT` tables need 3.37.0+; `DROP COLUMN` and `RETURNING` are newer still; FTS5 and JSON functions depend on compile options. A bundled mobile library may lag upstream by years.
- Track the file's own schema version with `PRAGMA user_version`, and identify the application with `PRAGMA application_id`.

## File lifecycle

- One migration runner, ordered and idempotent, applied inside a transaction where the operation allows it.
- Back up before any rebuild. A table rebuild recreates indexes, triggers and views; verify them.
- Distinguish bundled read-only data from writable user data. Copy once on first run; migrate thereafter.
- Treat a power loss as possible: choose `synchronous` deliberately, and keep the `-wal` with the database.

## Security

- The OS file permissions and app sandbox are the access boundary; there are no database users.
- Parameterize every statement; SQL injection applies exactly as in a server database.
- SQLite has no built-in encryption. Use an encrypted volume, SQLCipher or SEE, and encrypt backups too.

## What not to duplicate

General modeling, migration rollout, transaction isolation and security method belong to `database-modeling`, `database-migrations`, `database-transactions` and `database-security`. This family supplies the SQLite translation and the file-level facts those skills do not.
