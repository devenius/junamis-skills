---
id: sqlite
status: planned
kind: framework
category: data-persistence
family: sqlite
title: "Use embedded SQLite safely"
updated: 2026-12-07
---

# `sqlite` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Entry point for SQLite as an embedded database inside an application: mobile, desktop, CLI, edge, tests or a small single-node service. It establishes the library version and compile options, the journal and synchronization mode, the process/thread concurrency model, and the file lifecycle — because SQLite's behavior is determined by the application that embeds it, not by a server administrator.

It is not a smaller PostgreSQL. There is no server, no role system, one writer at a time, and backups are file operations. The family selects the minimum child capability and holds the shared rules: use WAL deliberately, keep `foreign_keys` on per connection, never copy a live database file naively, and treat the schema as versioned application code.

## Activation boundary

- Positive: "We ship a desktop app with a local SQLite database and need migrations, WAL and backups that survive upgrades."
- Positive: "Our mobile app gets `database is locked` under background sync."
- Positive: "Should this service use SQLite or move to a server database?"
- Positive: "We need to distribute a read-only SQLite catalog inside an app bundle."
- Negative: "Write the SQL for a join." — `sql`.
- Negative: "This query needs an index." — `sqlite-design` for schema or `database-performance` for method.
- Negative: "Two app servers need to share a database." — SQLite on network storage is the wrong default; `database` or the engine selection guidance.
- Negative: "Encrypt the database at rest with a server key." — SQLite has no built-in encryption; the security skill and a SQLCipher/SEE decision apply.

## Topics to author

- **Deployment context.** Embedded in a mobile/desktop app, a CLI, a test suite, an edge function or a single-node service; whether multiple processes open the same file; whether the file is on a local filesystem or a network share. Network filesystems and SQLite are a dangerous combination.
- **Library version and compile options.** `sqlite3_libversion()`/`sqlite_version()`, `PRAGMA compile_options`, availability of FTS5, JSON1 (built in by default in modern versions), `STRICT` tables, generated columns, `RETURNING`, `DROP COLUMN`, and the `SQLITE_ENABLE_*` flags. Driver and ORM versions matter as much as the library.
- **Child selection.** Use the table below; do not load all three by default.
- **Journal and durability.** `journal_mode=WAL` versus `DELETE`/`TRUNCATE`; `synchronous=FULL|NORMAL|OFF`; the durability trade-off; `wal_autocheckpoint` and checkpoint starvation. WAL is usually right for concurrent readers, but it creates `-wal` and `-shm` files that must be handled in backup and distribution.
- **Concurrency model.** One writer at a time; readers proceed under WAL; `SQLITE_BUSY` and `SQLITE_BUSY_SNAPSHOT`; `busy_timeout`; `BEGIN IMMEDIATE` versus `DEFERRED`; thread-safety modes (`SQLITE_THREADSAFE`); one connection per thread or a serialized queue.
- **Foreign keys and pragmas.** `PRAGMA foreign_keys=ON` is per connection and off by default; `PRAGMA journal_mode`, `synchronous`, `busy_timeout`, `cache_size`, `mmap_size`, `temp_store`; pragmas that persist in the file versus per connection.
- **Schema evolution.** `user_version`/`PRAGMA schema_version`, migration runners, and SQLite's limited `ALTER TABLE` (rename table/column, add column, drop column in newer versions; no change of type or constraint) which forces a table-rebuild procedure.
- **Backup and file lifecycle.** Online backup API, `VACUUM INTO`, `.backup`, and copying the file only when no connection is open or after a checkpoint. WAL/SHM handling, read-only distribution, and the fact that an app update must not overwrite a user's database.
- **Security.** There are no database users; OS file permissions and app sandboxing are the boundary. Encryption requires SQLCipher, SEE or an encrypted volume. SQL injection still applies; parameterize.
- **Fit for purpose.** SQLite is excellent for local, single-writer, read-heavy workloads and poor for many concurrent writers, network shares, or multi-node access. State the threshold and the migration path.
- **Composition.** A schema/migration task needs `sqlite-design`; `SQLITE_BUSY` or WAL needs `sqlite-concurrency`; backup/distribution/integrity needs `sqlite-operations`. Add `database-migrations` for rollout discipline and `database-security` for data protection; `backend` only when SQLite is server-side.

**Child selection criteria.**

| Child | Select when | Do not select when |
|---|---|---|
| `sqlite-design` | Schema, types, foreign keys, indexes, transactions, migrations. | The schema is fixed and the issue is locking or backup. |
| `sqlite-concurrency` | WAL, busy timeouts, single-writer contention, durability and multi-process access. | The issue is a schema change or a corrupt file. |
| `sqlite-operations` | Backup, restore, integrity checks, vacuum, distribution and file lifecycle. | The issue is query or schema design. |

Two children may be needed; all three rarely are. State why each selected child is needed and why the others are not.

## Likely workflow

1. **Discover the embedding.** Language, driver/ORM, library version and compile options, platforms, number of processes/threads, file location and filesystem type.
2. **Establish the concurrency and durability requirement.** How many writers, what happens on power loss, and what data may be lost. This determines WAL and `synchronous`.
3. **Frame the outcome and acceptance check.** For example "background sync and UI reads coexist without `SQLITE_BUSY` surfacing to users."
4. **Select children.** Minimum set from the table; name rejected children.
5. **Baseline.** Journal mode, `synchronous`, `busy_timeout`, file and WAL size, integrity status, schema version and slow statements.
6. **Sequence.** Correctness and data-loss risks first (foreign keys, migrations, backup), then concurrency, then performance.
7. **Delegate detail.** Each child owns its method; keep only cross-child SQLite decisions here.
8. **Verify.** Run the app's own tests plus a real file lifecycle test: open, write, checkpoint, back up, restore, upgrade schema.
9. **Report.** Version, pragmas, selected children, evidence, rollback and open decisions.

**Completion criteria.** The task is complete when the library/driver version, platform, journal mode and pragmas are recorded; selected and rejected children are justified; and a real file lifecycle test has covered open, write, checkpoint, backup, restore and schema upgrade. Unsupported deployment shapes (multi-node or network-share use) are called out rather than assumed to work.

## Failure modes and safety

- **`database is locked`.** A writer holds the lock beyond `busy_timeout`, or a `DEFERRED` transaction upgrades and fails. Use `BEGIN IMMEDIATE`, short transactions and a busy timeout.
- **Foreign keys silently off.** `PRAGMA foreign_keys` is per connection and defaults off. Enable it on every connection and test orphan inserts.
- **WAL files ignored.** Copying only the main file loses recent commits; deleting `-wal` loses data. Handle the trio.
- **SQLite on a network share.** Locking is unreliable and corruption is possible. Do not do it without a documented, supported setup.
- **Multiple writers at high concurrency.** One writer serializes everything; measure the write rate and consider a server database.
- **Durability surprise.** `synchronous=NORMAL` under WAL can lose recent commits on power loss; state it against the requirement.
- **Schema migration by editing the file.** No migration history; use `user_version` and a tested runner. A table rebuild can lose indexes and triggers if not recreated.
- **App update overwriting user data.** Distinguish a bundled read-only database from a writable user database and never replace the latter.
- **Unencrypted sensitive data.** The file is readable by anyone with filesystem access. Choose an encryption approach or avoid storing the data.
- **Destructive operations.** `DROP`, `DELETE` without a `WHERE`, `VACUUM` on a large file, or replacing the database file require a verified backup and explicit approval.

## Evaluation cases

- **Activation positive:** "A desktop app has a local SQLite database, background sync and UI reads; design WAL, busy handling, migrations and backup." Expected: selects concurrency, design and operations, and orders backup/migration correctness before tuning.
- **Activation positive:** "Should we use SQLite for a service with four app servers behind a load balancer?" Expected: explains the single-writer and shared-filesystem constraints, and recommends a server database or a single-writer architecture.
- **Activation negative:** "Write an SQL query with a window function." Expected: `sql`.
- **Activation negative:** "Design a PostgreSQL RLS policy." Expected: `postgresql-security`.
- **Compatibility:** An older SQLite without `STRICT` tables, `DROP COLUMN` or `RETURNING`, or a mobile platform with an older bundled library. Expected: version discovery before schema advice.
- **Failure/security:** "Back up the database by copying `app.db` while the app is running." Expected: refuses, explains WAL consistency, and prescribes the backup API or `VACUUM INTO` with verification.
- **Rubric:** names library/driver version and platform; states the journal, sync and pragma model; addresses foreign keys and migration; explains the file lifecycle; and does not treat SQLite as a server database.

## Related first-party skills

- `database` — engine-neutral entry point and shared rules.
- `sql` — SQL syntax; SQLite's dialect differs from PostgreSQL/MySQL.
- `database-modeling`, `database-migrations`, `database-transactions`, `database-security`, `database-reliability` — cross-engine method.
- `sqlite-design`, `sqlite-concurrency`, `sqlite-operations` — the three children.
- `backend-data-access` and the detected driver/ORM — connection and transaction handling.
- `mobile` / `electron` / `tauri` — platform file lifecycle and app-sandbox constraints.
- `observability` — app-level database health when no server exists.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/deployment-models.md` — embedded, mobile, desktop, edge, test and single-node service; when SQLite is the wrong choice.
- `references/child-routing.md` — selection matrix and composition examples.
- `references/shared-rules.md` — pragmas, WAL, foreign keys, versioning and file lifecycle shared by the children.
- `references/sources.md` — official documentation sections and access dates.

## Sources and discovery targets

- SQLite documentation: when to use SQLite, WAL, pragmas, `ALTER TABLE`, backup API, `VACUUM INTO`, foreign keys, `STRICT` tables, `PRAGMA compile_options` — https://sqlite.org/docs.html (verify library version at authoring time).
- SQLite release notes and changelog for feature availability by version.
- The detected driver/ORM documentation for connection, pragma and transaction behavior.
- SQLCipher documentation if encryption is in scope — discover the canonical URL.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

`library/skills/db-migrate/SKILL.md` — preserve expand/contract classification, a separate batched backfill, rehearsal on a copy, immutable applied migrations and the data-loss disclosure. SQLite's limited `ALTER TABLE` makes the table-rebuild procedure part of this.

`library/skills/db-perf/SKILL.md` — preserve measured baselines and index write cost; read-only review of a user's database file.

## Open questions

- Should SQLite support be explicitly scoped to single-node/embedded use, with multi-node rejected by default?
- How should the plan treat encryption when the viable options are third-party extensions?
