---
name: sqlite
description: "Use for SQLite work that crosses more than one concern: embedding a database in a mobile, desktop, CLI, edge or single-node service, deciding WAL versus rollback journal, handling multi-process access, planning migrations and backups that survive app upgrades, or judging whether SQLite fits at all. Discovers the library and driver version, compile options, journal mode, concurrency model and file lifecycle first, then selects the smallest useful set of the four children."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sqlite
  category: data-persistence
  kind: framework
---

# SQLite

## Purpose and activation

Produce a scoped, evidence-backed decision for SQLite work that spans concerns, then hand each concern to the capability that owns it. SQLite is an embedded library, not a server: its behavior is fixed by the application that links it, the compile options of that build, the pragmas set on each connection and the filesystem under the file. The family establishes those facts before anyone recommends a schema change, a durability setting or a backup procedure.

Activate when:

- the request is broad ("our desktop app uses SQLite; make sync, reads, migrations and backups reliable") and no single child owns it;
- several concerns interact: schema, locking, durability and file lifecycle;
- a new embedded deployment needs a baseline before schema or code is written;
- the version, driver, journal mode or process model must be discovered before routing;
- someone asks whether SQLite is the right engine for a workload.

Deactivate once the task resolves to one concern. A schema or migration question is `sqlite-design`; a lock, WAL or durability question is `sqlite-concurrency`; a backup, integrity or distribution question is `sqlite-operations`; a libSQL URL, `sqld`, embedded replica or auth-token question is `libsql`.

## When not to use

- **Portable SQL syntax or a single query**: use `sql`.
- **Engine choice in general, or persistence strategy**: use `database`; this family supplies SQLite-specific constraints only.
- **Schema, types, foreign keys, indexes or migrations**: use `sqlite-design`.
- **Lock contention, WAL, busy timeouts or durability**: use `sqlite-concurrency`.
- **Backup, restore, integrity checks, vacuum or shipping the file**: use `sqlite-operations`.
- **A libSQL URL, `sqld` server, embedded replica, auth token or vector search**: use `libsql`; this family supplies the SQLite semantics it inherits.
- **A shared database across many servers**: SQLite is usually the wrong engine; use `database` for the selection and a server database skill for the target.
- **Encryption with a managed key**: SQLite has no built-in encryption; use `database-security` plus the platform key store, then return here for the file-lifecycle decision.
- **A live corruption incident**: stabilize and restore first, then resume with `sqlite-operations`.

## Project discovery

Record evidence, not the version you last used. Complete this table before advising:

| Area | Evidence to collect |
|---|---|
| Library version | `sqlite_version()`, `SELECT sqlite_source_id()`, or `sqlite3 --version`. Compare with the version bundled by the OS, language runtime or mobile platform. |
| Compile options | `PRAGMA compile_options;` for `THREADSAFE`, `ENABLE_FTS5`, `ENABLE_JSON1`, `OMIT_*`, `DEFAULT_*` and extension flags. |
| Driver / ORM | Language driver and version, its default transaction mode, busy timeout, connection pool and pragma hooks. |
| Embedding | Mobile, desktop, CLI, edge, test suite or single-node service; how many processes and threads open the file. |
| File location | Absolute path, filesystem type (local disk, NFS/SMB, container overlay), app sandbox, bundled versus user-created. |
| Journal and durability | `PRAGMA journal_mode;`, `PRAGMA synchronous;`, `PRAGMA busy_timeout;`, `PRAGMA wal_autocheckpoint;`, WAL and SHM file sizes. |
| Schema state | `PRAGMA user_version;`, `PRAGMA application_id;`, `PRAGMA foreign_keys;`, DDL from `sqlite_master`, size and free pages. |
| Workload | Read/write ratio, writers per second, transaction duration, long readers, growth rate. |
| Change process | Migration tool, who applies migrations, how app updates reach the file, how many app versions coexist. |
| Durability need | What may be lost on power loss, RPO/RTO, whether backups leave the device. |
| Acceptance | The observable result: no user-visible lock error, restorable backup, migration preserves data, bounded WAL. |

```sql
SELECT sqlite_version(), sqlite_source_id();
PRAGMA compile_options;
PRAGMA journal_mode;
PRAGMA synchronous;
PRAGMA busy_timeout;
PRAGMA foreign_keys;
PRAGMA user_version;
```

Do not assume the newest release is installed. Mobile operating systems, language runtimes and application bundles routinely ship an older SQLite than the upstream release.

## Workflow

1. **Discover the embedding.** Fill the table above. Separate observed output from assumptions.
2. **Frame the outcome and acceptance check.** For example "background sync and UI reads coexist with no lock error surfaced to users, and an update cannot lose the user's data".
3. **Establish the requirement.** Number of writers, what may be lost on power loss, whether the file leaves the device, and whether multiple processes write.
4. **Select the minimum children.** Use the table below; name each rejected child and why.
5. **Baseline.** Journal mode, synchronous level, busy timeout, file and WAL size, integrity status, schema version and slow statements.
6. **Sequence by risk.** Data-loss and correctness first (foreign keys, migrations, backup), then concurrency, then performance.
7. **Delegate detail.** Keep only cross-child decisions here; each child owns its method and references.
8. **Verify end to end.** Run the app's tests plus a real file lifecycle: open, write, checkpoint, back up, restore, upgrade schema.
9. **Report.** Version, pragmas, selected children, evidence, rollback and open decisions.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `sqlite-design` | Schema, types, foreign keys, indexes, transactions or migrations. | The schema is fixed and the issue is locking or backup. |
| `sqlite-concurrency` | WAL, busy timeouts, single-writer contention, durability or multi-process access. | The issue is a schema change or a corrupt file. |
| `sqlite-operations` | Backup, restore, integrity checks, vacuum, distribution or file lifecycle. | The issue is query or schema design. |
| `libsql` | A `libsql:`, `http(s):` or `ws(s):` URL, `@libsql/client`, `sqld`, embedded replicas, database auth tokens, vector search, or evaluating libSQL against plain SQLite. | The deployment is plain embedded SQLite with no server, replica or remote URL, or the question is schema, locking or backup, which the other children own. |

Two children may be needed; all four rarely are. State why each selected child is needed and why the others are not.

### Composition examples

- **Desktop app with background sync**: `sqlite-concurrency` (WAL, busy timeout, one writer) and `sqlite-operations` (backup and update safety), with `sqlite-design` only if the schema or migration path changes.
- **"Should this service use SQLite?"**: this family alone, using the deployment model reference; recommend a server database when there are many concurrent writers or multiple hosts.
- **Mobile offline store**: `sqlite-design` (schema and migrations) plus `sqlite-operations` (file lifecycle and bundled data); add concurrency when background work shares the file.
- **Corrupt file after a crash**: `sqlite-operations` first; `sqlite-design` only to harden the schema afterward.
- **Edge or mobile app syncing to a remote primary**: `libsql` (deployment mode, replica freshness and auth token) plus `sqlite-operations` (file lifecycle and backup); add `sqlite-concurrency` when local writers contend.

## Correctness, security and operations

- **Single writer.** SQLite permits one writer per database file at a time; readers proceed concurrently only under WAL. Throughput is bounded by transaction duration and fsync, not CPU. Measure before claiming adequacy.
- **Pragmas are per connection unless documented otherwise.** `foreign_keys`, `synchronous`, `busy_timeout` and `cache_size` must be set on every connection; `journal_mode=WAL`, `page_size`, `auto_vacuum`, `user_version` and `application_id` live in the file.
- **Foreign keys are off by default.** Enable `PRAGMA foreign_keys=ON` on every connection before the transaction and test an orphan insert.
- **WAL is persistent and adds files.** The `-wal` and `-shm` files are part of the database state. Backups and distribution must account for them; never delete them after a crash.
- **No network filesystems.** Locking and shared memory are unreliable over NFS/SMB; corruption is possible. Refuse or document an unsupported deployment.
- **Schema is code.** Version it with `user_version` and a single migration runner; never edit the file by hand.
- **Security boundary is the OS.** There are no database users. File permissions, app sandboxing and OS accounts protect the data; SQL injection still applies, so parameterize.
- **Encryption is not built in.** Use an encrypted volume, SQLCipher or SEE, and treat backups as equally sensitive.
- **Durability is a choice.** `synchronous=NORMAL` under WAL can lose recent commits on power loss though it should not corrupt; state the guarantee in user terms.

Version-dependent: `STRICT` tables require SQLite 3.37.0 or later (2021-11-27); `DROP COLUMN` and `RETURNING` are newer features that older bundled libraries lack. Check `sqlite_version()` before relying on any of them.

## Failure modes and recovery

- **`database is locked` surfaced to users.** No busy timeout, a long write transaction or a deferred upgrade. Fix the transaction shape first; see `sqlite-concurrency`.
- **Foreign keys silently off.** Orphans accumulate. Enable per connection and test.
- **WAL files ignored or deleted.** Copying only the main file loses commits; deleting `-wal` after a crash loses data. Use the backup API or `VACUUM INTO`.
- **SQLite on a network share.** Locking is unreliable; stop and document the unsupported setup.
- **App update overwrites user data.** Distinguish a bundled read-only database from a writable user database and never replace the latter.
- **Durability surprise.** `synchronous=OFF` or `journal_mode=MEMORY` can corrupt on power loss. Reject for persistent data.
- **Schema changed without a migration.** No history and no rollback. Back up, rehearse on a copy, version with `user_version`.
- **Destructive operations without approval.** `DROP`, `DELETE` without `WHERE`, `VACUUM` on a large or corrupt file, or replacing the database file require a verified backup and explicit approval.
- **Fabricated evidence.** Never claim a lock test, restore or benchmark ran. Mark the work `blocked` and name the missing evidence.

Recovery: for corruption or data loss, stop writes, preserve the file and WAL, and restore from a verified backup. When a recommendation depends on an unverified fact, label it as an assumption and give the check that would confirm it.

## Verification and completion criteria

The family task is complete when:

- the library and driver version, platform, journal mode and pragmas are recorded from evidence;
- selected and rejected children are justified, and the smallest set was used;
- each proposed change has a verification method and an expected observation;
- a real file lifecycle test covered open, write, checkpoint, backup, restore and schema upgrade;
- foreign-key enforcement, migration safety and backup restorability are addressed where relevant;
- unsupported shapes (multi-node, network share) are called out rather than assumed to work;
- no check is reported as passed unless it was actually run.

If no database or device is available, set `status: blocked` and name the environment, data and access needed.

## Related first-party skills

Load on demand; none is mandatory. All four SQLite children are ready.

- `sqlite-design`: types and affinity, keys, indexes, foreign keys, transactions and `user_version` migrations.
- `sqlite-concurrency`: WAL, busy handling, single-writer queues, checkpoints and durability.
- `sqlite-operations`: backup and restore, integrity checks, vacuum, corruption recovery and distribution.
- `libsql`: libSQL deployment modes, `sqld`, embedded replicas, auth tokens, vector search and Turso naming boundaries.
- `database`: engine-neutral persistence method and engine selection.
- `sql`: SQLite's SQL dialect, query shape and parameterization.
- `database-modeling`, `database-migrations`, `database-transactions`, `database-security`, `database-reliability`: cross-engine method this family translates.
- `backend-data-access`: connection and transaction handling when SQLite is server-side.
- `mobile`, `electron`, `tauri`: platform file lifecycle and app sandbox.
- `observability`: app-level database health when there is no server.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to SQLite; the first-party children and the official SQLite documentation cover this family. If an external SQLite skill is later added, evaluate it against the installed library version and never bundle it.

## Sources

- SQLite home page, current release 3.55.0 (2026-12-07), checked 2026-12-08: https://sqlite.org/
- SQLite release history, checked 2026-12-08: https://sqlite.org/changes.html
- SQLite, "Appropriate Uses For SQLite" (updated 2025-05-31), checked 2026-12-08: https://sqlite.org/whentouse.html
- SQLite, "Write-Ahead Logging" (updated 2026-08-25), checked 2026-12-08: https://sqlite.org/wal.html
- SQLite, "STRICT Tables" (updated 2025-06-12), checked 2026-12-08: https://sqlite.org/stricttables.html
- SQLite, "Foreign Key Support" (updated 2026-12-05), checked 2026-12-08: https://sqlite.org/foreignkeys.html
- SQLite, "Transaction" (updated 2026-02-18), checked 2026-12-08: https://sqlite.org/lang_transaction.html
- SQLite, "VACUUM" (updated 2025-07-12), checked 2026-12-08: https://sqlite.org/lang_vacuum.html
- SQLite, "Backup API" (updated 2025-11-13), checked 2026-12-08: https://sqlite.org/backup.html

## Reference map

- [Deployment models](references/deployment-models.md): load when deciding whether SQLite fits, or which embedding shape applies.
- [Child routing](references/child-routing.md): load when selecting or sequencing children, or handing work to another skill.
- [Shared rules](references/shared-rules.md): load for pragmas, WAL, foreign keys, versioning and file lifecycle that all children honor.
- [Sources](references/sources.md): load when recording evidence, checking a version claim or writing a source list.
