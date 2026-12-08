---
name: typeorm-migrations
description: "Use when generating, reviewing, running or reverting TypeORM migrations, replacing synchronize, baselining an existing database, diagnosing drift, or planning expand-contract and backfills. Treats generated SQL as a proposal, checks transaction mode and dialect locking, and defines a controlled deploy and forward-fix plan."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: typeorm
  category: data-persistence
  kind: capability
---

# TypeORM migrations

## Purpose and activation

Own TypeORM schema evolution: `migration:generate`, `migration:create`, `migration:run`, `migration:revert`, `migration:show`, `schema:log`, migration history, transaction mode, drift, baselining, expand-contract and backfills. The goal is to turn entity changes into safe, reviewed database changes and keep `synchronize` out of shared environments.

Activate when:

- generating, reviewing, running or reverting a TypeORM migration;
- investigating drift between entities, migration history and the live schema;
- replacing `synchronize: true` with migrations, or baselining an existing database;
- planning an expand-contract rollout, backfill, concurrent index or zero-downtime change;
- deciding deploy ordering between a migration job and application rollout.

Generation is a **diff** between entities and a database. If either side is wrong or drifted, the generated migration can be destructive or incomplete. Generated SQL is never an approved change.

## When not to use

| Concern | Use instead |
|---|---|
| An entity mapping decision | `typeorm-entities` |
| Query shape, N+1, transaction scope at runtime | `typeorm-queries` |
| Portable migration method and expand-contract theory | `database-migrations` |
| DDL locks, index types, dialect behavior | `database`, `postgresql`, `mysql`, `sqlite` |
| Migration job ordering and rollout | `devops-deployment` |
| Rollback decision and data-loss classification | `reliability-rollback` |
| Backup, replication or failover | `database-reliability` and the provider's operations skill |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `typeorm`, driver, database server, `@nestjs/typeorm`, Node.js. |
| Config | DataSource path, `entities`/`migrations` globs, `migrationsTableName`, `migrationsTransactionMode`, `migrationsRun`, `synchronize`. |
| History | Applied migrations in the migrations table, their timestamps/order, any hand edits. |
| Live schema | Actual catalog, `schema:log` output, manual DDL, drift. |
| Execution | CLI versus programmatic, `ts-node`/compiled JS, NestJS build output, who runs migrations in each environment. |
| Data | Table sizes, traffic, retention, backup/restore readiness. |
| Acceptance | Zero unexplained drift, migration applied once, no data loss, bounded locks, rollback or forward-fix defined. |

```bash
node -p "require('typeorm/package.json').version"
rg -n "migrations|migrationsRun|migrationsTransactionMode|synchronize" src --glob '*.{ts,js}'
pnpm exec typeorm migration:show -d src/data-source.ts
pnpm exec typeorm schema:log -d src/data-source.ts
```

Version anchors observed 2026-12-08: TypeORM **1.1.4** is current; **1.0.0** (2026-05-19) requires Node.js 20+. A legacy 0.3 line remains. TypeORM 1.x removed `ormconfig.env` and the global connection helpers: migrations run from a `DataSource` file passed with `-d`.

## Workflow

1. **Discover.** Record versions, DataSource config, transaction mode, migration history and any `synchronize` usage. If the schema owner or database is unknown, report `blocked`.
2. **Classify.** DDL-only, data movement, destructive or mixed; note table size and traffic.
3. **Design the sequence.** Expand-contract for rolling deploys, DDL separate from backfills, concurrent index builds outside a transaction where needed.
4. **Generate in development.** Run `migration:generate` against a disposable or representative database, then read every statement and both `up` and `down`.
5. **Test on a copy.** Apply to a production-like copy, measure locks/rewrites, and verify old and new app versions during the compatibility window.
6. **Prepare operations.** Backup/restore point, apply command, lock, monitoring, abort criteria and forward-fix plan.
7. **Apply once and verify.** Run through a controlled job; check history, constraints, row counts and application behavior.
8. **Backfill separately.** Batched, idempotent, resumable and observable; enforce constraints only after validation.
9. **Report.** State generated SQL, transaction mode, lock risk, data-loss window, rollback/forward-fix and untested scale.

## Correctness, security and operations

### Correctness

- `synchronize` and migrations must not both own the schema. Set `synchronize: false` outside local development.
- An applied migration is immutable. Never edit it; add a new one.
- Migration timestamps/names must be unique and ordered. Out-of-order application breaks future diffs.
- `migration:generate` compares entities to the database. Run it against a schema that matches production, or the diff encodes the wrong assumption.
- Renames are generated as drop+add. Detect and rewrite them.
- `migration:revert` runs the `down` method only; it does not restore data and may not reverse a type change losslessly.
- `migrationsRun: true` at startup races across replicas. Prefer one controlled migration job.

### Transaction behavior

`migrationsTransactionMode`:

| Value | Behavior |
|---|---|
| `all` (default) | All pending migrations in one transaction |
| `each` | One transaction per migration |
| `none` | No wrapping transaction |

A migration class can set `transaction = false` to opt out, but only in `each` or `none` mode. Statements that cannot run inside a transaction (for example PostgreSQL `CREATE INDEX CONCURRENTLY`) require `none` or a carefully split migration. MySQL DDL implicitly commits, and SQLite may rebuild tables, so the nominal transaction boundary does not guarantee atomicity. Verify the dialect.

### Security

- Use a separate migration role with DDL rights; the application role should not alter schema.
- Keep credentials in secret storage, never in the DataSource file or logs.
- Destructive changes need explicit approval and a restore plan.
- A migration can move or expose data (PII, tenant columns); treat backfills as production data access.

### Operations

- One migration job, with a lock, before or independent of app rollout; never every replica.
- CI should fail when entities changed without a migration.
- Monitor duration, lock waits and backfill progress.
- Long backfills inside a DDL migration hold locks and block deploys; split them.

## Failure modes and recovery

| Symptom | Cause | Recovery |
|---|---|---|
| Data/columns lost on deploy | `synchronize: true` | Stop, restore, disable, baseline migrations |
| Generated SQL drops a renamed column | Diff cannot infer rename | Rewrite as expand-contract; test on a copy |
| Migration based on wrong schema | Drift at generation time | Reconcile with `schema:log`, regenerate |
| New NOT NULL column fails on existing rows | No default or backfill | Add nullable, backfill, then enforce |
| Partial schema after failure | `none` mode, MySQL implicit commit, crash | Inspect actual catalog; write an idempotent repair migration |
| Concurrent index failed | `CONCURRENTLY` inside a transaction | Run with `none` mode or outside the migration |
| Duplicate migration applied | Multiple replicas or duplicate timestamps | Lock the job; audit history |
| Fresh environment has no tables | Only `synchronize` was ever used | Baseline and run the full history |

Report blocked work honestly: if the migration cannot be tested at production scale, say so and name the untested risk.

## Verification and completion criteria

```bash
pnpm exec typeorm migration:show -d src/data-source.ts
pnpm exec typeorm schema:log -d src/data-source.ts
pnpm exec typeorm migration:run -d src/data-source.ts
pnpm exec typeorm migration:revert -d src/data-source.ts   # only on a disposable copy
```

Completion requires: the reviewed SQL is recorded; `schema:log` is clean after apply; the app starts on both sides of the compatibility window; row counts and constraints are verified; and a forward-fix or rollback path exists.

## Related first-party skills

- `typeorm` — family context, versions and child routing.
- `typeorm-entities` — the mapping change being migrated.
- `typeorm-queries` — runtime effects and transaction constraints.
- `database` and `database-migrations` — DDL, locks, indexes, expand-contract method.
- `database-transactions` — isolation and retry semantics.
- `devops-deployment` and `reliability-rollback` — job ordering, rollout and rollback decisions.
- `testing`/`testing-integration` and `observability` — migration tests, duration and lock-wait visibility.
- `postgresql`, `mysql`, `sqlite` — dialect-specific DDL and locking.

Do not load all siblings. A routine migration needs this skill, `database-migrations` and `devops-deployment`; add `reliability-rollback` only for a destructive or high-risk change.

## External recommendations

None. No TypeORM entry exists in `catalog/external-skills.yaml`; use the official TypeORM migration documentation and the database provider's DDL/locking documentation. Never install, copy or bundle external skill content.

## Sources

Primary sources checked 2026-12-08: the TypeORM 1.x migrations and DataSource documentation at <https://typeorm.io/docs/>, the 1.0 upgrade guide, the releases/changelog, and the database engines' DDL documentation through their first-party skills. Exact pages and versions are in `references/sources.md`.

## Reference map

- `references/command-matrix.md` — generate/create/run/revert/show/schema-log, config and environment safety; load before running any CLI command.
- `references/sql-review.md` — destructive-diff patterns, rename detection, type/default/index changes; load when reviewing generated SQL.
- `references/expand-contract.md` — worked rename, required-column and type-change sequences; load for zero-downtime planning.
- `references/locks-and-backfills.md` — transaction modes, dialect lock behavior and batched backfills; load for large tables.
- `references/sources.md` — official pages, versions and the check date.
