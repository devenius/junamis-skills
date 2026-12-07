---
name: drizzle-migrations
description: "Use when a Drizzle schema change must become a reviewed, ordered database change: choosing between drizzle-kit generate, migrate, push and pull, reading the SQL plus journal and snapshot artifacts, handling drift or baselining an existing database, or sequencing an expand/contract rename, required column, concurrent index build and batched backfill across a rolling deploy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: drizzle
  category: data-persistence
  kind: capability
---

# Drizzle migrations

## Purpose and activation

Turn a TypeScript Drizzle schema edit into reviewed SQL, a consistent snapshot/journal and a safe apply. Drizzle generates real SQL, but the database still takes locks, rewrites tables and commits DDL on its own terms. Drizzle Kit does not make a migration transactional on every dialect, and it has no universal down migration.

Activate when:

- a Drizzle migration must be generated, reviewed, applied or reconciled;
- the TypeScript schema, the migration folder/journal and the live database disagree;
- an existing database must adopt Drizzle migrations without replaying history;
- a rename, type change, required column, index build, backfill or destructive drop needs a safe sequence;
- the team must decide between `push` for prototyping and reviewed `generate` + `migrate` for shared environments.

## When not to use

| Concern | Use instead |
|---|---|
| Column types, relations, indexes or dialect-specific schema design | `drizzle-schema`; this skill applies the result |
| Query shape, joins, transactions or N+1 | `drizzle-queries` |
| Engine lock modes, rewrites, index internals | `postgresql-schema`, `postgresql-concurrency` where the dialect is Postgres |
| Generic expand/contract, rehearsal and rollback method | `database-migrations`; this skill supplies Drizzle Kit specifics |
| Backup, PITR, replication or failover | `database`, `reliability` |
| Running the production change on the user's behalf | The user owns execution; this skill prepares and verifies |

## Project discovery

Record evidence before generating or applying anything.

| Area | Evidence to collect |
|---|---|
| Versions | `drizzle-orm` and `drizzle-kit` versions independently; Kit moves on its own line. |
| Dialect | `postgresql`, `mysql`, `sqlite`, `turso`, `singlestore`, `mssql` or `cockroach`; engine and server version. |
| Config | `drizzle.config.*`, `dialect`, `schema`, `out`, `dbCredentials`, migrations table/schema overrides. |
| Artifacts | Output folder layout, `.sql` file names, `meta/_journal.json`, snapshot files, whether they are committed. |
| Applied state | `__drizzle_migrations` rows (or the configured table), applied hashes and timestamps. |
| Apply path | `drizzle-kit migrate`, the `migrate()` runtime runner, an external tool, or startup migration. |
| Deploy model | Who applies, before or after app deploy, how many versions overlap, whether a lock exists. |
| Data | Row counts, write rate, replication lag budget, lock/statement timeouts. |
| Acceptance | Maximum lock time, zero failed requests, backfill parity, journal and schema consistent. |

```bash
node -p "require('drizzle-orm/package.json').version"
node -p "require('drizzle-kit/package.json').version"
pnpm drizzle-kit --help
find drizzle -maxdepth 3 -type f | sort
```

```sql
-- PostgreSQL default; table/schema are configurable
SELECT id, hash, created_at
FROM drizzle.__drizzle_migrations
ORDER BY created_at;
```

Version gates: `drizzle-orm` 0.45.4 was the latest published stable on 2026-12-07, and Drizzle Kit versions independently. The 0.x line uses flat numbered SQL files plus `meta/_journal.json` and per-migration snapshots. The v1.0 RC documentation shows a timestamped folder containing `migration.sql` and `snapshot.json`; verify the project's actual tree and `drizzle-kit --version` before describing file paths. Do not infer Kit behavior from the ORM version.

## Workflow

1. **Discover and classify.** Read the discovery table. Classify the change as additive, breaking, data-only or mixed, and estimate rows and write traffic.
2. **Design the sequence.** Use expand/contract for anything that must survive two live app versions. Split DDL from data movement. Decide whether an index needs a concurrent build outside the migration transaction.
3. **Generate, do not push.** Run `drizzle-kit generate --name <change>` and read every statement. Confirm the snapshot and journal changed and match the intent.
4. **Edit with a custom migration when needed.** Use `generate --custom --name <change>` for data movement, concurrent index DDL or objects Kit cannot express; keep SQL and metadata consistent.
5. **Rehearse on a production-like copy.** Apply the exact files with the project's runner, measure lock and duration, and run old and new application code against the result.
6. **Prepare operations.** Backup/restore point, one migration job or lock, timeouts, monitoring, abort threshold and forward-fix plan.
7. **Apply once.** `drizzle-kit migrate` or the runtime `migrate()` runner from a controlled job, not from every replica at boot. Confirm the journal and log table after the run.
8. **Backfill separately.** Batched, idempotent, resumable and throttled. Enforce constraints only after parity is proven.
9. **Verify and report.** Journal state, schema diff, row counts, application smoke tests and residual risk. State what was not tested at production scale.

### Command matrix

| Command | Environment | What it does | Safety rule |
|---|---|---|---|
| `generate` | Development/CI | Diffs schema against the latest snapshot and writes SQL plus metadata | Review the SQL; commit SQL and metadata together |
| `generate --custom` | Development | Writes an empty migration for hand-written SQL | Use for data, concurrent indexes and unsupported DDL |
| `generate --name` | Development | Sets a readable migration name | Prefer a name that states the change |
| `migrate` | Test/production | Applies unapplied SQL files and records them in the log table | One job; verify transaction behavior per dialect |
| `push` | Prototype/local | Diffs schema against the live database and applies directly | Never production; no reviewable history |
| `pull` | Adoption/introspection | Writes TypeScript schema from a live database | Review the output; it can overwrite manual modeling |
| `check` | CI | Checks migration consistency and collisions | Read-only; run on every change |
| `up` | Maintenance | Upgrades snapshot format for a newer Kit | Commit the result; verify on a copy |
| `export` | Integration | Prints SQL for the schema | Does not apply or record history |
| `studio` | Development | Opens the data browser | Not a migration tool |

`drizzle-kit migrate` reads the migration folder, fetches the applied log, selects unapplied files and runs them. It is not a drift detector: if the live schema was changed by hand, the journal can still look consistent.

## Correctness, security, performance and operability

### Correctness

- SQL and metadata move together. Editing a generated `.sql` without regenerating the snapshot makes the next diff wrong.
- Do not delete, rename or reorder migration files after they were applied anywhere. Add a new migration instead.
- `push` creates no history. A project that only used `push` cannot be deployed with `migrate` until the baseline is reconciled.
- A rename is generated as drop-and-add unless the prompt or a hand edit preserves data. Use expand/contract.
- A required column needs a default that does not rewrite the table, or a nullable add plus backfill and later enforcement.
- The journal table records what ran; the live catalog records what exists. Check both after a failure.
- Do not assume `migrate` wraps every dialect in a transaction. MySQL DDL commits implicitly; SQLite and Postgres have different limits.

### Security and safety

- Use a dedicated migration role with only the DDL/DML it needs.
- Keep `dbCredentials` out of committed config where possible; load them from environment or a secret manager.
- Destructive statements need explicit approval and a verified backup or a stated accepted loss.
- Restrict who can run migrations in shared environments and record what ran.
- Do not put personal data or tokens in migration SQL, logs or error output.

### Performance and operability

- Know the lock each statement takes. A plain `CREATE INDEX` blocks writes for the build on Postgres.
- Build large indexes concurrently in a custom migration, outside any transaction wrapper, and verify the runner's behavior.
- Set `lock_timeout` and `statement_timeout` for the migration session so a blocked change fails fast.
- Bound backfills by rows and time; commit per batch; watch replication lag, WAL/disk growth and pool saturation.
- Monitor migration duration, lock waits, error rate and backfill progress; define the abort threshold first.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| `push` used in production | No history, destructive diff applied | Stop; snapshot; baseline or generate reviewed migrations |
| Edited SQL without snapshot | Next diff is based on a schema that never existed | Regenerate metadata from the true schema; add a corrective migration; never hand-edit the journal |
| Deleted or reordered migration | Skipped or repeated apply | Restore the file/order from version control; reconcile the log table |
| Drift after manual DDL | Next migration is wrong | Capture the diff, baseline or forward-fix; do not push |
| Rename treated as drop/add | Data loss and broken old readers | Restore, then expand/contract |
| `NOT NULL` without backfill | Migration fails or fills an unintended default | Nullable add, backfill, validate, enforce |
| Concurrent index in a transaction | `CREATE INDEX CONCURRENTLY cannot run inside a transaction block` | Isolate the statement, remove the wrapper, apply outside a transaction |
| MySQL partial DDL | Earlier statements committed, later one failed | Repair forward with idempotent SQL; there is no rollback |
| SQLite table rebuild | Triggers/indexes lost or database locked | Rehearse; recreate dependent objects; avoid concurrent writers |
| Replica race at boot | Duplicate apply or failed starts | One migration job or external lock |
| Non-idempotent backfill | Retry double-applies a transform | Key-based guard and a durable checkpoint |

Recovery order: stop the job, preserve the log table and database logs, determine what committed, repair partial state, reconcile the journal, then re-apply or fix forward. Report `blocked` with the failing command and observed state rather than experimenting on a primary.

## Verification and completion criteria

- `drizzle-kit generate` produces no further diff after the change is committed.
- `drizzle-kit check` passes and the journal order matches the applied order.
- The full history applies cleanly to a disposable database and the log table matches the folder.
- The applied SQL was read line by line; lock and rewrite behavior matches the rehearsal record.
- Old and new application versions both pass read and write paths during the compatibility window.
- Backfill parity is proven: expected count, zero unexpected nulls, sampled rows equal.
- Constraints validate against the full data set.
- Rollback is forward-fix or documented as unavailable with the exact data loss.
- Evidence records versions, commands, timings, row counts and anything left `unverified`.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `drizzle` | Dialect, driver or version discovery is unclear | Family entry point |
| `drizzle-schema` | The model change itself is undecided | Schema design; this skill applies it |
| `drizzle-queries` | Query cost, transaction support or runtime effects dominate | Query behavior |
| `database-migrations` | Any breaking change needs the canonical sequencing method | Tool-neutral method |
| `postgresql-schema`, `postgresql-concurrency` | Postgres lock, rewrite or constraint detail dominates | Engine behavior |
| `devops-deployment` | Migration job ordering, rollout or rollback must change | Pipeline mechanics |
| `reliability-rollback` | A destructive step needs a rollback decision | Rollback policy |
| `testing` (planned) | Rehearsal or CI drift checks need a harness | Test implementation |

## External recommendations

None. This capability has no external recommendation. The parent `drizzle` family has an optional `supabase-postgres` entry, applicable only when Supabase is the selected Postgres platform and migration locking or pooling behavior is involved. It is disabled by default, never bundled, and is not a recommendation for this skill. Provider documentation takes precedence.

## Sources

- Drizzle, *Migrations fundamentals* (accessed 2026-12-07): https://orm.drizzle.team/docs/migrations
- Drizzle, *drizzle-kit generate* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-generate
- Drizzle, *drizzle-kit migrate* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-migrate
- Drizzle, *drizzle-kit push* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-push
- Drizzle, *drizzle-kit check* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-check
- Drizzle, *drizzle-kit up* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-kit-up
- Drizzle, *Custom migrations* (accessed 2026-12-07): https://orm.drizzle.team/docs/kit-custom-migrations
- Drizzle, *drizzle.config.ts* (accessed 2026-12-07): https://orm.drizzle.team/docs/drizzle-config-file
- Drizzle releases, accessed 2026-12-07: https://github.com/drizzle-team/drizzle-orm/releases

Version note: `drizzle-orm` 0.45.4 was the latest published stable on 2026-12-07; Drizzle Kit versions independently. The documentation also carries a v1.0 RC line with a different migration artifact layout. Do not present RC behavior as stable.

## Reference map

| File | Load when |
|---|---|
| [Kit commands](references/kit-commands.md) | Choosing a command, reading artifacts, journal/snapshot semantics or wiring CI |
| [Drift and baseline](references/drift-and-baseline.md) | Reconciling drift, adopting an existing database or recovering a partial apply |
| [Expand and contract](references/expand-contract.md) | Planning a rename, type change, required column, drop or multi-release rollout |
| [Locks and backfills](references/locks-and-backfills.md) | Estimating lock time, building an index concurrently or designing a batched backfill |
| [Sources](references/sources.md) | Confirming a command, artifact or version claim against official Drizzle and provider docs |
