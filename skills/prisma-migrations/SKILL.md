---
name: prisma-migrations
description: "Use when a Prisma schema change must become a reviewed database change: choosing between migrate dev, deploy, push, resolve and diff, reviewing generated SQL, baselining an existing database, recovering from drift or a failed migration, or sequencing an expand/contract rename, type change, non-null addition, concurrent index build and batched backfill across a rolling deploy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: prisma
  category: data-persistence
  kind: capability
---

# Prisma migrations

## Purpose and activation

Turn a `schema.prisma` edit into an ordered, reviewed database change that survives a rolling deploy and a failed apply. Prisma records intent in SQL migration files, but the database still takes locks, rewrites tables, validates constraints and holds transactions. Prisma does not make a migration online, transactional on every provider, or reversible.

Activate when:

- a Prisma migration must be created, reviewed, applied or rolled back in development, CI or production;
- `schema.prisma`, `_prisma_migrations` and the live database disagree (drift);
- an existing database must adopt Prisma Migrate without replaying history (baselining);
- a rename, type change, required column, index build, backfill or destructive drop needs a safe sequence;
- a failed migration, edited migration file or concurrent migration job must be recovered.

## When not to use

| Concern | Use instead |
|---|---|
| Choosing models, relations, IDs, indexes or relation mode | `prisma-schema`; this skill applies the resulting DDL |
| Query shape, N+1, transactions or raw SQL performance | `prisma-queries` |
| Pool sizing, serverless lifecycle, engine/adapter upgrades | `prisma-operations` |
| Engine-level lock modes, `ALTER TABLE` rewrites, index internals | `postgresql-schema`, `postgresql-concurrency` (engine-specific) |
| Generic expand/contract theory, rehearsal and rollback method | `database-migrations`; this skill supplies Prisma commands and artifacts |
| Provider backup, PITR, replication or failover | `database`, `reliability` |
| Running the production change on the user's behalf | The user owns execution; this skill prepares and verifies |

## Project discovery

Record evidence before generating or applying anything.

| Area | Evidence to collect |
|---|---|
| Versions | `prisma` CLI and `@prisma/client` majors; Prisma 8 is an RC line, so never assume it. |
| Provider | `datasource.provider` and server version; PostgreSQL, MySQL/MariaDB, SQLite, SQL Server, CockroachDB or MongoDB. |
| Config | `prisma.config.ts` (or `prisma7.config.ts`) versus URL in `schema.prisma`; Prisma 7 moved CLI URLs into config. |
| History | `prisma/migrations/` contents, latest migration name, whether `migrate dev --create-only` is used, whether `db push` ever ran. |
| Applied state | `_prisma_migrations` rows, failed rows (`finished_at IS NULL`), rolled-back rows, checksums. |
| Deploy model | Who runs migrations, before or after app deploy, how many app versions overlap, whether a lock exists. |
| Data | Row counts, write rate, replication lag budget, disk headroom, lock/statement timeouts. |
| Acceptance | Maximum lock time, zero failed requests, backfill parity, migration status clean. |

```bash
node -p "require('prisma/package.json').version"
node -p "require('@prisma/client/package.json').version"
pnpm prisma -v
pnpm prisma migrate status
ls prisma/migrations
```

```sql
SELECT migration_name, checksum, started_at, finished_at,
       rolled_back_at, applied_steps_count
FROM _prisma_migrations
ORDER BY started_at;
```

Version gates: Prisma 6 keeps the datasource URL in `schema.prisma` and uses the Rust query engine by default; Prisma 7 moved CLI connection settings to `prisma.config.ts` and defaults relational clients to driver adapters; Prisma 8 (RC as of 2026-12-07) stores migrations as TypeScript/JSON operation folders instead of `migration.sql`. Confirm the installed major before naming a flag, path or transaction behavior.

## Workflow

1. **Discover and classify.** Read the discovery table. Classify the change as additive, breaking, data-only or mixed, and estimate rows and write traffic.
2. **Design the sequence before touching the schema.** For anything that must survive two live app versions, use expand/contract. Split DDL from data movement. Decide whether an index needs a concurrent build outside the migration transaction.
3. **Change the schema, then generate without applying.** Run `prisma migrate dev --create-only --name <change>` in a development database. This requires a shadow database and may still compare against history.
4. **Review every SQL line.** Check lock mode, rewrite risk, constraint validation, default behavior, index build method, ordering and whether destructive statements appear. Edit the SQL before applying when Prisma's default is unsafe.
5. **Rehearse on a production-like copy.** Apply the exact SQL with realistic row counts, measure lock and duration, and run old and new application code against the result.
6. **Prepare operations.** Backup/restore point, one migration job, lock or advisory lock, timeouts, monitoring, abort threshold and forward-fix plan.
7. **Apply once.** `prisma migrate deploy` from the controlled job, not from every replica. It applies pending migrations, warns on modified applied files, does not detect drift, does not reset and does not generate the client.
8. **Backfill separately.** Batched, idempotent, resumable and throttled. Enforce `NOT NULL`, unique or foreign-key constraints only after parity is proven.
9. **Verify and report.** `prisma migrate status`, catalog checks, row counts, application smoke tests, and the residual risk. State what was not tested at production scale.

### Command matrix

| Command | Environment | What it does | Safety rule |
|---|---|---|---|
| `migrate dev` | Development only | Detects drift via shadow DB, generates and applies migrations, may prompt to reset | Never point it at shared or production data |
| `migrate dev --create-only` | Development | Writes `migration.sql` without applying | Preferred entry point for review and hand edits |
| `migrate deploy` | Test/production | Applies committed pending migrations | One job; no reset, no drift detection, no client generation |
| `migrate status` | Any | Reports applied, pending and failed migrations | Read-only; use before and after deploy |
| `migrate resolve --applied` | Recovery/baseline | Marks a migration as applied without running it | Only after verifying the schema truly matches |
| `migrate resolve --rolled-back` | Recovery | Marks a failed migration as rolled back so it can re-run | Fix the SQL first; this is bookkeeping, not a data restore |
| `migrate diff` | Any | Emits SQL or a summary between empty, schema, migrations or a live database | Use for baselining, review and drift diagnosis |
| `migrate reset` | Development only | Drops and recreates, then re-applies all migrations | Never production; it destroys data |
| `db push` | Prototype/local | Syncs schema without history | Never production; no reviewable history |
| `db pull` | Introspection | Rewrites the schema from the database | Overwrites manual schema edits; commit first |
| `db execute` | Scripted fix | Runs a SQL file without touching history | Does not record a migration; reconcile history after |
| `db seed` | Development/test | Runs the configured seed command | Not a migration mechanism |

## Correctness, security, performance and operability

### Correctness

- An applied migration is immutable. Editing it changes its checksum and makes history unreliable; fix forward with a new migration.
- `_prisma_migrations` is the source of truth for what ran, not the folder listing. A missing applied file and an unrecorded manual change are different failures.
- Prisma generates a drop-and-add for a rename unless you intervene. Use `--create-only` and write the expand/contract SQL deliberately.
- Required columns need either a safe default that does not rewrite the table or a nullable add, backfill and later validation.
- `migrate deploy` does not detect drift. A hotfix applied by hand stays invisible until someone runs `migrate diff` or `migrate status` against the database.
- Schema changes, code changes and data changes are separate steps when old and new code coexist.

### Security and safety

- Use a dedicated migration role with only the DDL/DML it needs; do not reuse an application superuser.
- Keep credentials out of migration files, logs and error messages. Prisma 7 requires explicit `.env` loading in `prisma.config.ts`.
- Destructive statements (`DROP COLUMN`, `DROP TABLE`, narrowing type changes, `TRUNCATE`) need explicit approval and a verified backup or a stated accepted loss.
- Restrict who can run migrations where multiple environments share a database server, and record who ran what.
- Do not disable the advisory lock unless an external lock with the same scope exists. The built-in lock times out after 10 seconds and is not configurable.

### Performance and operability

- Know the lock each statement takes and how long it holds it. A blocked `ALTER TABLE` queues every later query behind it.
- Set `lock_timeout` and `statement_timeout` in the migration session so a blocked change fails instead of causing an outage.
- Build large indexes with `CREATE INDEX CONCURRENTLY` where the provider supports it. Keep it in its own migration, do not add `BEGIN`/`COMMIT`, and verify the installed Prisma version's handling; Prisma added native support in the 7.4 line but behavior differs by provider. In the 7.4+ PostgreSQL path migrations may be applied statement-by-statement with each statement committing, so a failed multi-statement migration can leave partial DDL; rehearse on the installed CLI and prepare a reconciliation step instead of assuming per-file rollback.
- Bound backfills by rows and elapsed time; commit per batch; watch replication lag, WAL/disk growth and pool saturation.
- Monitor duration, lock waits, error rate and replication lag. Define the abort threshold before starting.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| `db push` used on production | No history, destructive diff applied silently | Stop; snapshot; baseline or generate reviewed migrations; never repeat |
| `migrate dev` on shared data | Prompt to reset, or an unintended reset | Refuse; restore from backup if it ran; move generation to a disposable database |
| Edited applied migration | Checksum warning or P3008/P3018-class failure | Do not edit again; reconcile with `migrate resolve` only after verifying state, then fix forward |
| Drift after manual DDL | Next migration is generated against a schema that never existed | Capture the live schema, choose baseline or forward-fix; never reset production |
| Failed migration | `_prisma_migrations` row with `finished_at` null, P3018 | Read the database error, fix the SQL, `migrate resolve --rolled-back`, re-apply; repair partial DDL first |
| Rename treated as drop/add | Data loss and broken old readers | Restore, then expand/contract with dual write and backfill |
| `NOT NULL` without backfill | Migration fails or fills an unintended default | Add nullable, backfill, validate, then enforce |
| Concurrent index in a transaction | SQLSTATE 25001 or P3006 | Isolate the statement, confirm runner behavior, apply outside a transaction |
| Replica race at boot | One instance applies while others fail or duplicate DDL | Single migration job or external lock; deploy before traffic |
| Shadow database unavailable | Generation or validation skipped; drift unnoticed | Supply `shadowDatabaseUrl` or a disposable database; do not silently skip CI |

Recovery order: stop the job, preserve `_prisma_migrations` and database logs, determine whether DDL committed, repair partial state, reconcile history, then re-apply or fix forward. Report `blocked` with the failing command, observed state and smallest safe next step rather than improvising on a primary.

## Verification and completion criteria

- `prisma migrate status` reports no pending and no failed migrations after the run.
- The applied SQL was read line by line and its lock/rewrite behavior matches the rehearsal record.
- Old and new application versions both pass read and write paths during the compatibility window.
- Backfill parity is proven: expected count, zero unexpected nulls, sampled rows equal.
- Constraints validate against the full data set, not a sample.
- Drift check (`migrate diff` or equivalent) shows no unexplained difference.
- Rollback is either rehearsed or documented as forward-fix only, with the exact data loss.
- Evidence records versions, commands, timings, row counts and anything left `unverified`.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `prisma` | Prisma version, architecture or child selection is unclear | Family entry point |
| `prisma-schema` | The model change itself is undecided | Schema design; this skill applies it |
| `prisma-operations` | The migration job, client generation or pool is the issue | Runtime and release mechanics |
| `prisma-queries` | A query or transaction blocks or follows the migration | Query behavior |
| `database-migrations` | Any breaking change needs the canonical sequencing method | Tool-neutral method |
| `postgresql-schema`, `postgresql-concurrency` | Postgres lock, rewrite or constraint detail dominates | Engine behavior |
| `devops-deployment` | Migration job ordering, rollout or rollback must change | Pipeline mechanics |
| `reliability-rollback` | A destructive step needs a rollback decision | Incident and rollback policy |
| `testing` (planned) | Rehearsal or CI drift checks need a harness | Test implementation |

Load only what the change needs. A routine additive migration needs this skill and `database-migrations`; add provider skills only when the lock analysis depends on them.

## External recommendations

None. This capability has no external recommendation. The parent `prisma` family has an optional `supabase-postgres` entry from `supabase/agent-skills`, applicable only when Supabase is the selected Postgres platform; it is disabled by default, never bundled, and is not a recommendation for this skill. Provider documentation takes precedence for connection limits, DDL and pooler behavior.

## Sources

- Prisma, *Development and production* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production
- Prisma, *Baselining a database* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/baselining
- Prisma, *Customizing migrations* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/customizing-migrations
- Prisma, *Patching and hotfixing* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/patching-and-hotfixing
- Prisma, *Shadow database* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/shadow-database
- Prisma, *Migration histories* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate/understanding-prisma-migrate/migration-histories
- Prisma, *Prisma Config reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- Prisma releases, accessed 2026-12-07: https://github.com/prisma/prisma/releases
- PostgreSQL 19, *ALTER TABLE*, *CREATE INDEX*, *Explicit Locking* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/

Version note: npm dist-tags observed on 2026-12-07 were `latest: 8.0.0-rc.40` and `prev: 7.10.1`. Prisma 8 is a release candidate; every command path and artifact claim here describes the 6/7 lines until the installed major proves otherwise.

## Reference map

| File | Load when |
|---|---|
| [Command matrix](references/command-matrix.md) | Choosing a command, reading artifacts, setting up a shadow database or baselining |
| [Expand and contract](references/expand-contract.md) | Planning a rename, type change, required column, drop or multi-release rollout |
| [Locks and backfills](references/locks-and-backfills.md) | Estimating lock time, building an index concurrently or designing a batched backfill |
| [Drift and recovery](references/drift-and-recovery.md) | Reconciling drift, a failed migration, a hotfix or an edited migration file |
| [Sources](references/sources.md) | Confirming a command, artifact or version claim against official Prisma and provider docs |
