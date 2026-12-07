---
id: orm-patterns-migration
status: planned
kind: capability
category: data-persistence
family: orm-patterns
title: "Use ORMs without hiding database behavior: tooling, generated SQL and compatibility checks"
updated: 2026-12-07
---

# `orm-patterns-migration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the ORM-neutral migration model: how tooling compares code metadata to the database, why generated SQL must be reviewed, drift and baselining, expand-contract, backfills, destructive changes, lock/rewrite risk, compatibility across app versions and rollback posture. It explains the common method and names how Prisma Migrate, Drizzle Kit, TypeORM migrations and Alembic differ.

It does not own one tool's command syntax (`prisma-migrations`, `drizzle-migrations`, `typeorm-migrations`, `sqlalchemy-migrations`) or general DDL theory (`database-migrations`). Its distinctive value is the compatibility check: will this change work while old and new application code run at the same time?

## Activation boundary

- Positive: decide a migration strategy across ORMs or review whether a generated migration is safe.
- Positive: plan zero-downtime schema change, drift recovery, baselining or backfill sequencing.
- Positive: a project has both ORM-generated and hand-written migrations and the ownership is unclear.
- Negative: the concrete tool's command/generation behavior — route to the ORM migration child.
- Negative: a pure DDL/lock/index question with no ORM metadata layer — `database`/`database-migrations`.
- Negative: runtime query behavior — `orm-patterns-querying`.

## Topics to author

- **Tooling categories:** metadata-diff generators (Alembic, Prisma Migrate, TypeORM, Drizzle Kit), manual revision tools and hybrid workflows.
- **Generated SQL review:** reading every statement; detecting rename-as-drop-add, type narrowing, default/nullability changes, index/FK churn and table rewrites.
- **Drift:** code metadata versus migration history versus live schema; causes and reconciliation.
- **Baselining:** adopting an existing database without replaying history.
- **Expand-contract:** add nullable/defaulted column → dual write/backfill → switch reads → enforce → drop; compatibility across rolling deploys and rollback.
- **Backfills:** batching, idempotency, resumability, throttling, progress and separation from DDL transactions.
- **Destructive changes:** drop/rename/type change, dependency search, backup, approval and data-loss classification.
- **Locking/rewrites:** exclusive locks, table rewrites, concurrent index builds, MySQL implicit commits and SQLite table-rebuild limits.
- **Compatibility:** old and new app versions against the intermediate schema; ORM optimistic-concurrency/version columns; default values.
- **Rollback:** forward-fix preference, downgrade limits, data already written and migration-history repair.
- **CI/deployment:** generated-migration checks, single migration job, locking, ordering and verification.
- **Multi-service ownership:** which service owns a table and how shared-schema changes are coordinated.

## Likely workflow

1. **Discover the tooling and history.** ORM versions, migration directory/table, generation versus manual revisions, `synchronize`/`push`/`create_all` usage and deployment mechanism.
2. **Classify the change.** Additive, destructive, type change, data movement or mixed; estimate table size and traffic.
3. **Write the compatibility matrix.** For each app version and schema state, state what reads/writes work and what fails.
4. **Design the sequence.** Expand-contract, split DDL from backfill, and choose concurrent index builds where required.
5. **Generate and review.** Produce the migration with the project's tool, then read the SQL and the up/down methods; fix or hand-write what the generator got wrong.
6. **Test on a copy.** Apply to a production-like database, measure locks/rewrites and run old/new app versions through the compatibility window.
7. **Prepare operations.** Backup/restore point, apply command, lock, monitoring, abort criteria and forward-fix.
8. **Apply, backfill, verify.** One controlled migration run, then batched backfill, then enforce constraints/drop old columns after verification.
9. **Report.** State schema states, SQL, lock risk, data-loss window, rollback/forward-fix and untested scale.

## Failure modes and safety

- Trusting autogenerate/diff output; it can be destructive or incomplete, especially for renames, types, defaults and indexes.
- `synchronize`/`db push`/`metadata.create_all` in production, bypassing review and history.
- Drift from manual DDL or out-of-order migrations, so the next generated change is wrong.
- Editing applied migrations or deleting snapshots/journals, breaking history.
- Rename handled as drop+add, losing data.
- Adding a required column without a default/backfill; the migration fails or locks the table.
- Long backfill inside the DDL transaction, holding locks and blocking deploys.
- Concurrent index build inside a transaction, or a provider that does not support it.
- Multiple app replicas or services racing to apply migrations.
- Old and new code running against a schema that only one of them understands; no compatibility window.
- `downgrade`/`revert` assumed to restore data.
- Non-idempotent backfills double-applying transformations.
- No backup/restore drill before a destructive change.
- Shared-schema changes owned by one service but applied by another without coordination.
- Treating migration success as application correctness; constraints and data still need verification.

## Evaluation cases

- Activation positive: "Rename a column in a service deployed with rolling updates" — expects expand-contract, dual-write/read switch, compatibility matrix, migration split and later drop.
- Activation positive: "Our ORM's autogenerate wants to drop and recreate a table" — expects generated-SQL review, rename/type analysis, a data-preserving manual revision and drift/backup checks.
- Activation negative: "What is the Prisma `migrate deploy` command?" — `prisma-migrations`.
- Activation negative: "Add a Postgres index concurrently" with no ORM metadata layer — `database`/`database-migrations`.
- Compatibility: a multi-service shared database or a stack mixing generated and hand-written migrations — expects ownership, ordering and compatibility boundaries rather than one tool's workflow.
- Failure/security: a migration adds a global unique constraint that fails on existing duplicate tenant rows — expects pre-flight data validation, a cleanup/backfill plan and a safe rollout, not a blind apply.
- Rubric: names tooling/history, reviews concrete SQL, provides a version/schema compatibility matrix, uses expand-contract and batched backfills, and defines verification and forward-fix.

## Related first-party skills

- `orm-patterns` — domain model and child routing.
- `orm-patterns-mapping` — metadata decisions the migration must express.
- `orm-patterns-querying` — runtime behavior during and after the change.
- `database` — DDL, locks, indexes, constraints and provider behavior.
- `database-migrations` — canonical migration and expand-contract method.
- The concrete ORM migration child (`prisma-migrations`, `drizzle-migrations`, `typeorm-migrations`, `sqlalchemy-migrations`).
- `devops-deployment` — migration job ordering, locking and rollout.
- `reliability-rollback` — rollback decision and data-loss classification.
- `testing` — migration tests against a production-like copy.
- `observability` — migration duration, lock waits and backfill progress.

Do not load all ORM children. Load the domain, the one tool in use and `database-migrations`; add `devops-deployment` for production rollout.

## External recommendations

None. Use the concrete migration tool's official documentation and the database provider's DDL/locking documentation. No external skill is bundled.

## Reference topics

- `references/tooling-models.md` — generator/diff versus manual revisions, history artifacts and drift semantics across ORMs.
- `references/compatibility-matrix.md` — schema-state × app-version checks and expand-contract sequences.
- `references/locks-and-backfills.md` — lock/rewrite analysis, concurrent indexes and batched backfills.
- `references/recovery.md` — drift reconciliation, baselining, failed migrations and rollback limits.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Official migration documentation for the tool in use: Prisma Migrate, Drizzle Kit, TypeORM migrations, Alembic.
- The database provider's documentation — DDL transactions, online DDL, concurrent indexes and lock levels.
- Deployment platform documentation for migration jobs and release ordering.
- `database-migrations` first-party guidance for the canonical expand-contract method.

Verify versions, dates and page paths at authoring time. Do not claim one tool's migration semantics apply to another.

## Legacy knowledge to preserve

The v1.2.0 `db-migrate` skill moved to `database-migrations`; reuse its backup-before-destructive-change, expand-contract and verification principles without copying text. No runtime content is preserved.

## Open questions

- How much of each tool's drift/baseline mechanics to tabulate versus routing to its child.
- Whether shared-database ownership deserves a separate future capability.
