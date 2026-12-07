---
id: typeorm-migrations
status: planned
kind: capability
category: data-persistence
family: typeorm
title: "Use TypeORM in Node and Nest applications: generation, SQL review and production apply"
updated: 2026-12-07
---

# `typeorm-migrations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own TypeORM schema evolution: `migration:generate`, `migration:create`, `migration:run`, `migration:revert`, `schema:log`, migration table/history, transaction mode, drift, baselining, expand-contract and backfills. This capability turns entity changes into safe database changes and keeps `synchronize` out of production.

The distinctive TypeORM risk is that migration generation is a **diff** between entities and the database. If the entity model drifts, or a previous manual change is invisible, the generated migration can be destructive or incomplete. Generated SQL is a proposal, never an approved change.

## Activation boundary

- Positive: generate, review, run or revert a TypeORM migration.
- Positive: investigate drift between entities, migration history and the live schema.
- Positive: replace `synchronize: true` with migrations, or baseline an existing database.
- Positive: plan an expand-contract rollout, backfill, concurrent index or zero-downtime change.
- Negative: an entity mapping decision — `typeorm-entities`.
- Negative: a query/transaction issue — `typeorm-queries`.
- Negative: provider backup/replication/failover — `database`/`reliability`, with this capability supplying migration constraints.

## Topics to author

- **Configuration:** DataSource/ormconfig, entity/migration globs, CLI versus programmatic invocation, `migrationsTableName`, `migrationsTransactionMode` (`all`/`each`/`none`), compiled versus `ts-node` execution and NestJS build paths.
- **Commands:** `migration:generate`, `migration:create`, `migration:run`, `migration:revert`, `migration:show`, `schema:log`, `schema:sync` (dangerous) and their environment safety.
- **Generated SQL review:** reading every statement, detecting rename-as-drop-add, implicit type changes, default/nullability changes, index/FK churn and table rewrites.
- **`synchronize`:** why it is a development convenience, how it can drop/alter data, and the migration-based replacement.
- **Drift:** causes (manual DDL, `synchronize`, out-of-order migrations, entity edits without migrations), detection via `schema:log` and reconciliation.
- **Baselining:** adopting an existing database, inserting/marking a baseline migration and verifying without replaying history.
- **Expand-contract:** add nullable/defaulted column → dual write/backfill → switch reads → enforce → drop; compatibility across rolling deploys.
- **Backfills:** batched, idempotent, resumable, throttled and separate from DDL.
- **Dialect and transaction behavior:** Postgres transactional DDL and concurrent indexes; MySQL implicit commits/online DDL; SQLite table rebuild and limited `ALTER`; what `migrationsTransactionMode` actually wraps.
- **Destructive changes:** drop/rename/type narrowing, dependency search, backup and explicit approval.
- **Rollback:** `migration:revert` reverses the `down` method only; data is not restored. Prefer forward fixes and expand-contract.
- **Deployment:** single migration job, lock, ordering versus app deploy, CI check that a migration exists for entity changes, and verification.

## Likely workflow

1. **Discover.** Record TypeORM and driver versions, database provider, DataSource config, entity/migration globs, transaction mode, migration history and any `synchronize` usage.
2. **Classify the change.** DDL-only, data movement, destructive, or mixed; estimate table size and traffic.
3. **Design the sequence.** Expand-contract for rolling deploys, split DDL from backfills, and decide whether an index needs a concurrent build outside the migration.
4. **Generate in development.** Run `migration:generate` against a disposable/representative database, then read the SQL and the `up`/`down` methods line by line.
5. **Test on a copy.** Apply to a production-like copy, measure locks/rewrites and verify old and new app versions during the compatibility window.
6. **Prepare operations.** Backup/restore point, apply command, lock, monitoring, abort criteria and forward-fix plan.
7. **Apply and verify.** Run migrations once via a controlled job; check history/schema, constraints, row counts and application behavior.
8. **Backfill separately.** Batched, idempotent and observable; enforce constraints only after validation.
9. **Report.** State generated SQL, transaction mode, lock risk, data-loss window, rollback/forward-fix and untested scale.

## Failure modes and safety

- `synchronize: true` in production or shared environments, applying destructive entity diffs automatically.
- Accepting generated SQL without review; TypeORM may represent a rename as drop+add or change a type destructively.
- `migration:generate` run against a database that has drifted, producing a migration based on the wrong schema.
- Editing an already-applied migration; history and future diffs become unreliable.
- Out-of-order or duplicate migration timestamps/names.
- Adding a required column without a default/backfill, failing on existing rows.
- Long backfills inside the DDL migration, holding locks and blocking deploys.
- `migrationsTransactionMode: 'none'` leaving a partially applied migration with no rollback.
- MySQL DDL implicit commits or SQLite table rebuilds breaking the expected transaction boundary.
- `CREATE INDEX CONCURRENTLY` inside a transaction, or a runner that wraps all statements.
- Assuming `migration:revert` restores deleted data or reverses a type change losslessly.
- Multiple replicas running migrations at startup and racing.
- No migration applied in a fresh environment because only `synchronize` was used.
- Non-idempotent backfills double-applying transformations on retry.
- No backup/restore drill before a destructive change.

## Evaluation cases

- Activation positive: "Replace `synchronize: true` with migrations in a production NestJS app" — expects DataSource config, baseline/generate, SQL review, deploy job and a no-data-loss transition.
- Activation positive: "Rename `User.name` to `displayName` with zero downtime" — expects expand-contract, dual write/read switch, migration split and later drop.
- Activation negative: "Add an index to the entity" — `typeorm-entities`; this capability owns applying it.
- Activation negative: "Why is this QueryBuilder query slow?" — `typeorm-queries`.
- Compatibility: a SQLite/MySQL project where `ALTER`/DDL transactions differ, or TypeORM 0.2 CLI conventions — expects version/dialect discovery and a provider-specific safe sequence.
- Failure/security: generated SQL contains `DROP COLUMN "name"` after a rename — expects a stop, data-preserving rename plan and a test on a production-like copy.
- Rubric: distinguishes synchronize from migrations, reviews concrete SQL/transaction mode, uses expand-contract and batched backfills, and defines verification and forward-fix.

## Related first-party skills

- `typeorm` — family context, versions and child routing.
- `typeorm-entities` — the entity change being migrated.
- `typeorm-queries` — runtime effects and transaction constraints.
- `database` — DDL, locks, indexes, constraints and dialect behavior.
- `database-migrations` — canonical expand-contract and migration-safety method.
- `devops-deployment` — migration job ordering, locking and rollout.
- `reliability-rollback` — rollback decision and data-loss classification.
- `testing` — migration tests against a production-like copy.
- `observability` — migration duration, lock waits and backfill progress.

Do not load all siblings. A routine migration needs this capability, `database-migrations` and `devops-deployment`; add `reliability-rollback` only for a destructive/high-risk change.

## External recommendations

None. Use official TypeORM migration documentation and the database provider's DDL/locking documentation.

## Reference topics

- `references/command-matrix.md` — generate/create/run/revert/show/schema-log, config and environment safety.
- `references/sql-review.md` — destructive-diff patterns, rename detection and type/default/index changes.
- `references/expand-contract.md` — worked rename/required-column/type-change sequences.
- `references/locks-and-backfills.md` — transaction modes, dialect lock behavior and batched backfills.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- TypeORM migration documentation, <https://typeorm.io/> — CLI commands, DataSource config, transaction modes, `up`/`down` and `synchronize`.
- TypeORM releases, <https://github.com/typeorm/typeorm/releases> — migration behavior changes.
- The database provider's documentation — DDL transactions, online DDL, concurrent indexes and lock levels.
- NestJS TypeORM integration docs for production configuration.

Verify version, release date and exact page path at authoring time. Do not invent commands, URLs or version claims.

## Legacy knowledge to preserve

The v1.2.0 `db-migrate` skill moved to `database-migrations`; reuse its backup-before-destructive-change and expand-contract principles without copying text. No runtime content is preserved.

## Open questions

- How much TypeORM 0.2 CLI/config compatibility to document.
- Whether seed data belongs here or in `testing`.
