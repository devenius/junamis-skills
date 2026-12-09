---
name: libsql
description: "Use libSQL, the MIT-licensed SQLite fork, in embedded, server (sqld) or embedded-replica mode. Covers choosing a deployment mode, the HTTP/WebSocket server, auth tokens, replication consistency, vector search, migrations and the Turso-versus-Turso-Database naming trap. Use when a project runs sqld, syncs a local SQLite file to a remote primary, opens a libSQL URL, or evaluates libSQL against plain SQLite."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sqlite
  category: data-persistence
  kind: capability
---

# libSQL

libSQL is a fork of SQLite maintained by Turso. It keeps SQLite's file format, API and semantics, and adds a server mode (`sqld`), remote access over HTTP/WebSocket, embedded replicas and a native vector type. The hard part is not the SQL: it is knowing which process owns the file, whether a read is local or remote, how stale a replica may be, and who holds the auth token.

## Purpose and activation

Outcome: a correct deployment-mode decision and a safe configuration for a libSQL database, whether embedded, server or replica.

Activate when:

- A project opens a `libsql:`, `http(s):` or `ws(s):` URL, or uses `@libsql/client`.
- A local SQLite file is synced to a remote primary (embedded replica).
- `sqld` is deployed or self-hosted.
- Auth tokens, TLS or multi-tenant access to a database are involved.
- Vector search is requested on libSQL.
- Someone asks whether libSQL replaces SQLite, or confuses Turso the company with Turso Database.

## When not to use

- **Plain embedded SQLite with no server.** Use `sqlite`.
- **Lock contention, WAL and busy timeouts on one file.** Use `sqlite-concurrency`.
- **Backup, integrity checks, vacuum and file distribution.** Use `sqlite-operations`.
- **Schema, types, foreign keys and migrations in general.** Use `sqlite-design`, or `database-migrations` for cross-engine method.
- **A Drizzle client pointed at libSQL.** Use `drizzle` / `drizzle-migrations` for the ORM layer; this skill covers the database.
- **Engine selection between SQLite and a server database.** Use `database`.
- **The Turso cloud product's billing or dashboard.** That is vendor documentation, not this skill.

## Project discovery

Record evidence before advising.

| Area | Evidence to collect |
|---|---|
| Library | `@libsql/client` (JS), the Rust `libsql` crate, Python/Go bindings, and the exact version |
| Server | `sqld` version (`libsql-server-v*` tags differ from library tags), image tag, host |
| Mode | Embedded file, remote-only, embedded replica, or server plus clients |
| URL scheme | `file:`, `libsql:`, `http(s):`, `ws(s):` |
| Auth | Token presence, scopes, tenant/database name, expiry, how it is stored |
| Replication | `syncUrl`, sync interval, manual `sync()`, read consistency expectations |
| File | Path, size, WAL state, disk encryption, who else opens it |
| Workload | Read/write ratio, writers, transaction length, growth |
| Schema | Migration tool, `user_version`, how migrations reach replicas |
| Vector | Column type, index, distance metric, dimension, query path |
| Acceptance | Observable: writes land on the primary, replica lag bounded, auth enforced, restore proven |

```sql
SELECT sqlite_version(), sqlite_source_id();
PRAGMA journal_mode;
PRAGMA foreign_keys;
PRAGMA user_version;
```

The reported SQLite version is the fork's baseline, not proof that a newer upstream SQLite feature exists. Check the libSQL release notes.

## Workflow

1. **Classify the deployment.** Decide whether this is one embedded file, one server with many clients, or replicas of a primary. Mixed assumptions are the main source of bugs.
2. **State the consistency requirement.** Embedded replicas serve reads locally from a copy; writes go to the primary and come back asynchronously. Say what a stale read costs the application.
3. **Choose the mode** with the table below and record the rejected options.
4. **Pin versions.** Client, server and any ORM are independent; a client newer than the server may use unsupported features.
5. **Design the schema and migrations.** Apply migrations on the primary, then let replicas sync; do not migrate a replica independently.
6. **Design access.** TLS, short-lived scoped tokens, one tenant per database where isolation matters, and no admin token in a client.
7. **Design replication and recovery.** Sync cadence, stale-read tolerance, how a replica is rebuilt, and where the backup lives.
8. **Add vector search only if it beats the alternatives** for the dataset size and filters you have.
9. **Verify end to end.** Write on one client, read on another, kill the network, restart, and confirm the expected behavior and error.
10. **Report.** Mode, versions, consistency statement, security model, backup, and open risks.

### Mode selection

| Mode | Use when | Trade-off |
|---|---|---|
| Embedded local (`file:`) | Single process or well-controlled local access | No server features; SQLite constraints apply |
| Remote server (`http(s)`, `ws(s)`, `libsql:`) | Many clients, central ownership, multi-tenant | Network latency and a server to operate; every query needs the server |
| Embedded replica (local file + remote primary) | Read-heavy edge/mobile/desktop, low-latency reads | Stale reads; local copy holds data; sync conflicts follow the primary's single-writer model |
| `sqld` self-hosted | You need the server but not the hosted platform | You own TLS, tokens, backups and upgrades |

## Correctness, security and operations

**Correctness**

- libSQL inherits SQLite's single-writer model. Replication does not add concurrent writers; writes ultimately serialize on the primary.
- An embedded replica is a cache, not an independent database. Treat its file as a copy of sensitive data.
- Foreign keys are per connection and off by default, exactly as in SQLite.
- WAL files are part of the state; do not copy only the main file.
- Vector indexes are approximate. Filtering plus ANN can change recall; measure on real queries.

**Security**

- Always use TLS for remote URLs; never send a token over plaintext HTTP/WS.
- Tokens are bearer credentials. Scope them to one database and operation set, expire them, and store them in a secret manager.
- The server is a database: do not expose an unauthenticated endpoint, and keep the admin surface on a private network.
- Encrypt the replica's local file at rest (disk or volume encryption) because it contains the data.
- Back up the primary and test restore; a replica is not a backup.

**Operations**

- Monitor replica lag, sync errors, disk growth and server errors.
- Upgrades: read the release notes, back up, upgrade the server before or alongside clients as documented, and keep a rollback.
- The libSQL project is maintained, but Turso is steering new work to the separate Turso Database rewrite. Pin versions and plan for the possibility of reduced future change.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Replica assumed current | Read returns old data after a write | Define staleness tolerance; call `sync()` before critical reads; read from the primary when needed |
| Token expired or mis-scoped | 401/403 on some operations | Reissue a scoped token; check tenant and database |
| Plaintext remote URL | Token and data exposed | Force TLS; rotate credentials |
| Client/server version skew | Unknown feature or protocol error | Pin compatible versions; upgrade in order |
| Two writers on a file | `database is locked`, or corruption on shared storage | One owner per file; never put SQLite/libSQL on a network filesystem |
| Migration applied to a replica | Divergent schema | Rebuild the replica from the primary; migrate only the primary |
| Vector index ignored | Slow scan or wrong recall | Explain the query; check index usage and filters |
| Replica disk lost | Local data gone but primary healthy | Recreate the replica and resync; do not treat it as data loss |
| Primary lost | All writes stop | Restore the primary from backup; rebuild replicas |
| Fabricated verification | Claimed sync or restore that did not run | Mark `blocked`; name the missing test and environment |

Recovery order: stop writes, preserve the primary and replica files, restore the primary from a verified backup if needed, then rebuild replicas. Never point a fresh replica at an empty directory and assume it resynced; check the error and the row count.

## Verification and completion criteria

- The mode and its consistency semantics are written down and match the observed behavior.
- Client, server and ORM versions are recorded.
- A write from one client is visible from another after the documented sync path; a stale read is demonstrated and bounded.
- Auth: an unauthenticated request, an expired token and a wrong-database token all fail; a valid scoped token succeeds.
- TLS is enforced; no token appears in logs or repository files.
- A migration applied on the primary reaches replicas without a manual replica-side change.
- A primary backup was restored and checked; replicas were rebuilt.
- Vector queries were measured for recall and latency if used.
- Unrun checks are marked unverified.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `sqlite` | The base engine semantics matter | Family entry |
| `sqlite-concurrency` | Writers contend or WAL/durability decisions arise | Locking |
| `sqlite-operations` | Backup, integrity, distribution | File lifecycle |
| `sqlite-design` | Schema, types, indexes, migrations | Schema |
| `drizzle` | A JS/TS ORM drives libSQL | ORM layer |
| `database-migrations` | Cross-engine migration method | Migrations |
| `database-security` | Encryption, access and auditing | Security |
| `backend-data-access` | Connection and transaction handling in a service | Backend |
| `docker-compose` | Running `sqld` locally | Packaging |

## External recommendations

None. `catalog/external-skills.yaml` has no verified external skill for libSQL; the project documentation and the first-party SQLite family cover it. Never bundle external skill content.

## Sources

Checked 2026-12-09.

- libSQL documentation, maintained by Turso; libSQL is a production-ready SQLite fork with vector search, and Turso Database is a separate rewrite: https://docs.turso.tech/libsql
- libSQL repository (MIT): https://github.com/tursodatabase/libsql
- libSQL tags, `libsql-0.10.0` released 2026-10-13; server tags such as `libsql-server-v0.24.33` are separate: https://github.com/tursodatabase/libsql/tags
- SQLite documentation for inherited semantics: https://sqlite.org/

## Reference map

| File | Load when |
|---|---|
| [Modes and replication](references/modes-and-replication.md) | Choosing embedded, server or replica, and reasoning about staleness. |
| [Server and auth](references/server-and-auth.md) | Deploying `sqld`, issuing tokens and securing the endpoint. |
| [Vector search](references/vector-search.md) | Adding or tuning libSQL vector queries. |
| [SQLite compatibility](references/sqlite-compatibility.md) | Porting SQLite code and expectations to libSQL. |
| [Sources](references/sources.md) | Checking a version, licence or naming claim. |
