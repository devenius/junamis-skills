---
id: prisma-migrations
status: planned
kind: capability
category: data-persistence
family: prisma
title: "Use Prisma ORM with reliable database practices: development versus production, drift, expand-contract and backfills"
updated: 2026-12-07
---

# `prisma-migrations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the path from a schema change to a safe database change with Prisma Migrate: development versus production commands, migration SQL review, shadow database, drift detection and resolution, baselining, expand-contract sequencing, data backfills, locking and rollback posture. This capability is about *change safety over time*; it does not own the schema design (`prisma-schema`) or runtime pooling (`prisma-operations`).

The central distinction is that Prisma Migrate records intent in SQL files, but applying them still has database-level consequences: locks, rewrites, FK validation, long transactions and irreversible drops. Prisma does not make a migration online or reversible.

## Activation boundary

- Positive: create, review or apply a Prisma migration in development, CI or production.
- Positive: investigate drift between `schema.prisma`, `_prisma_migrations` and the live database.
- Positive: plan a rename, type change, required column, large backfill or zero-downtime rollout.
- Positive: baseline an existing database or reconcile migrations after a manual change.
- Negative: a pure schema-modeling question — that is `prisma-schema`.
- Negative: a query or transaction performance issue — that is `prisma-queries`.
- Negative: provider-level replication/failover or backup strategy — that is `database`/`reliability`, with this capability supplying migration-specific constraints.

## Topics to author

- **Command separation:** `prisma migrate dev` (development, may reset), `prisma migrate deploy` (apply committed migrations), `prisma db push` (prototype/sync without history), `prisma migrate resolve` (mark applied/rolled back), `prisma migrate status`, `prisma migrate diff`, `prisma db pull` and `prisma db seed`.
- **Migration artifacts:** timestamped directory, `migration.sql`, `_prisma_migrations` table, checksums, failed-migration states and why editing an applied migration is unsafe.
- **Shadow database:** purpose, required permissions, provider limitations, and what to do when it cannot be created.
- **Drift:** causes (manual DDL, `db push`, out-of-order migrations), detection, safe resolution, and why `migrate dev` reset is unacceptable in shared/production environments.
- **Baselining:** adopting an existing database without replaying history; marking the baseline applied and verifying the schema.
- **Expand-contract:** add nullable/defaulted column → dual write/backfill → switch reads → enforce constraint → remove old column; compatibility across deploy order and rollback.
- **Backfills:** batching by key range, idempotency, resumability, throttling, progress metrics and separation from DDL transactions.
- **Locking and rewrites:** Postgres `ACCESS EXCLUSIVE` for many `ALTER TABLE` operations, adding a non-null column with default behavior across versions, index creation (`CREATE INDEX CONCURRENTLY` needs raw SQL and cannot run inside a transaction), MySQL online DDL caveats, SQLite table-rebuild limits.
- **Destructive changes:** drop column/table, type narrowing, rename; require backup, dependency search and an explicit approval.
- **Rollback:** Prisma has no automatic down migrations; prefer forward fixes and expand-contract. Define what "rollback" means for data already written.
- **Deployment sequencing:** migration job before/after app deploy, multiple app versions during rollout, migration locking to prevent concurrent applies, and CI checks that migrations are committed and reviewable.

## Likely workflow

1. **Discover.** Record Prisma version, provider/version, migration directory, `_prisma_migrations` state, deployment mechanism and whether `db push` has ever been used.
2. **Classify the change.** Schema-only, data backfill, destructive, or mixed. Estimate table size and write traffic.
3. **Design the sequence.** Use expand-contract for anything that must survive a rolling deploy. Split DDL and data movement. Decide whether an index must be built concurrently outside the migration transaction.
4. **Generate in development.** Change the schema, run `prisma migrate dev --name ...`, then read the generated SQL line by line. Never accept generated SQL unreviewed.
5. **Test on a copy.** Apply to a production-like copy with realistic row counts, measure lock time and verify the app at both old and new code versions.
6. **Prepare operations.** Backup/restore point, maintenance window if needed, apply command, monitoring, abort criteria and the forward-fix plan.
7. **Apply and verify.** Run `prisma migrate deploy` (or the project's migration job) once, with a lock; verify status, schema, constraints, row counts and application behavior.
8. **Backfill separately.** Run batched, idempotent jobs with progress and throttling; verify counts and only then enforce constraints or drop old columns.
9. **Report.** State the applied SQL, lock/rewrite risk, data-loss window, rollback/forward-fix and what was not tested at production scale.

## Failure modes and safety

- `prisma db push --accept-data-loss` against production; no history, no review, possible immediate loss.
- `prisma migrate dev` against a shared or production database; it may prompt to reset the schema.
- Editing an already-applied migration file, causing checksum mismatch and unreliable history.
- Drift from manual DDL or out-of-order migrations, so the next migration is generated against the wrong baseline.
- Renaming a column in Prisma treated as drop-and-add, losing data; use expand-contract.
- Adding a required column without a default/backfill, failing on existing rows or locking the table.
- Running a long backfill inside the migration transaction, holding locks and blocking deploys.
- `CREATE INDEX CONCURRENTLY` inside a transaction, or a migration runner that wraps everything in one.
- Adding a foreign key or constraint that validates a large table and takes an exclusive lock.
- Assuming a down migration exists or that reverting the app reverts the data.
- Concurrent migration jobs from multiple instances racing on the same history.
- Shadow database unavailable in CI, so migration generation/validation is skipped and drift goes unnoticed.
- Migration history missing in a fresh environment because only `db push` was used.
- Backfill jobs that are not idempotent, so a retry double-applies a transformation.
- No backup/restore drill before a destructive change.

## Evaluation cases

- Activation positive: "Rename `User.name` to `displayName` with zero downtime" — expects expand-contract, dual-write/read switch, migration split, verification and a later drop.
- Activation positive: "Production reports migration drift after a hotfix ran SQL manually" — expects drift diagnosis, history reconciliation options, safeguards and a baseline/forward-fix plan without a reset.
- Activation negative: "Add a unique constraint and index to the schema" — schema design belongs to `prisma-schema`; this capability owns the apply/rollout once DDL is decided.
- Activation negative: "Why is this query slow?" — `prisma-queries`/`database`.
- Compatibility: a provider without a shadow database or with limited online DDL (SQLite, some MySQL setups) — expects capability discovery and a provider-specific safe sequence.
- Failure/security: a CI job runs `prisma migrate deploy` from every app replica at boot — expects a single migration job/lock, deploy ordering and a failure/rollback plan.
- Rubric: distinguishes dev/prod commands, reviews concrete SQL and lock behavior, uses expand-contract and batched backfills, states rollback as forward-fix, and includes verification and a backup/restore prerequisite.

## Related first-party skills

- `prisma` — family context, versions and child routing.
- `prisma-schema` — the model change being migrated.
- `prisma-operations` — deployment, pool and client generation concerns around the migration job.
- `database` — DDL, locks, indexes, constraints and provider behavior.
- `database-migrations` — canonical migration/expand-contract method; this plan supplies Prisma command specifics.
- `database-transactions` — transaction boundaries and lock duration.
- `devops-deployment` — migration job ordering, rollout and rollback mechanics.
- `reliability-rollback` — rollback decision and data-loss classification.
- `testing` — migration tests against a production-like copy and CI drift checks.
- `observability` — migration duration, lock waits and backfill progress.

Do not load all siblings. A routine migration needs this capability, `database-migrations` and `devops-deployment`; add `reliability-rollback` only for a destructive or high-risk change.

## External recommendations

None specific. `supabase-postgres` from the parent family applies only to Supabase/Postgres migration and locking behavior; it is optional and never bundled.

## Reference topics

- `references/command-matrix.md` — dev/deploy/push/resolve/diff/status, shadow database and baselining.
- `references/expand-contract.md` — sequencing, compatibility windows and worked rename/type-change plans.
- `references/locks-and-backfills.md` — provider lock behavior, concurrent index builds and batched backfill design.
- `references/drift-and-recovery.md` — drift causes, reconciliation and failed-migration recovery.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Prisma Migrate documentation, <https://www.prisma.io/docs> — command semantics, shadow database, drift, baselining and deployment.
- Prisma releases, <https://github.com/prisma/prisma/releases> — migration behavior changes.
- The database provider's documentation — `ALTER TABLE` locking, online DDL, concurrent index creation and transaction rules.
- `prisma migrate --help` for the installed CLI version.
- Deployment platform documentation for migration jobs and release ordering.

Verify version, release date and exact page path at authoring time. Do not invent commands, URLs or version claims.

## Legacy knowledge to preserve

The v1.2.0 `db-migrate` skill moved to `database-migrations`; this plan should reuse its expand-contract and backup-before-destructive-change principles, not copy text. Preserve no runtime/provider configuration.

## Open questions

- How prescriptive to be about `CREATE INDEX CONCURRENTLY` given Prisma's transaction wrapping differs by provider/version.
- Whether seed data strategy belongs here or in `testing`.
