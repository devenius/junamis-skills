---
id: drizzle-migrations
status: planned
kind: capability
category: data-persistence
family: drizzle
title: "Use Drizzle ORM and migrations: generation, review, apply and drift handling"
updated: 2026-12-07
---

# `drizzle-migrations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the Drizzle migration workflow: `drizzle-kit generate`, the SQL and metadata it produces, `drizzle-kit migrate`, `push` for local prototyping, `pull`/introspection, `check`, drift detection, baselining, expand-contract and data backfills. This capability turns a schema change into a safe, ordered database change. It does not own the schema model (`drizzle-schema`) or runtime query behavior (`drizzle-queries`).

Drizzle's generated migration is real SQL plus a snapshot/journal of the schema. Both must stay consistent. Editing the SQL without the snapshot, or letting `push` diverge from history, produces migrations that look valid and are not.

## Activation boundary

- Positive: create, review or apply a Drizzle migration.
- Positive: reconcile drift between the TypeScript schema, migration folder/journal and live database.
- Positive: plan an expand-contract rollout, backfill, baseline or zero-downtime index build.
- Positive: decide between `push` and `generate`/`migrate` for an environment.
- Negative: a schema modeling decision — `drizzle-schema`.
- Negative: a query or transaction issue — `drizzle-queries`.
- Negative: provider backup/replication/failover — `database`/`reliability`, with this capability supplying migration constraints.

## Topics to author

- **Kit commands:** `drizzle-kit generate`, `migrate`, `push`, `pull`, `check`, `up`, `studio`, `introspect` where available; which are safe in which environment.
- **Artifacts:** `drizzle.config.*`, `out` directory, numbered `.sql` files, `meta/_journal.json` and per-migration snapshots; why SQL and metadata must be committed together.
- **Custom migrations:** hand-written SQL for data movement, concurrent index creation or unsupported DDL; naming/ordering and idempotency.
- **Application:** `drizzle-kit migrate` versus the `migrate()` runner from `drizzle-orm` in application code; transaction wrapping, ordering and failure behavior per dialect.
- **Drift:** causes (edited SQL, `push`, manual DDL, deleted snapshots, out-of-order files), detection via `generate`/`check`/diff and safe reconciliation.
- **Baselining:** adopting an existing database, setting the journal/snapshot baseline and verifying without replaying history.
- **Expand-contract:** add nullable/defaulted column → dual write/backfill → switch reads → enforce → drop; compatibility across rolling deploys.
- **Backfills:** batched, idempotent, resumable, throttled jobs separate from DDL.
- **Dialect specifics:** Postgres transactional DDL and `CREATE INDEX CONCURRENTLY`; MySQL implicit commits and online DDL; SQLite table-rebuild limitations; serverless drivers and transaction availability.
- **Destructive changes:** drop/rename/type narrowing, dependency search, backup and approval.
- **Rollback:** forward-fix by default; what a down migration would mean for data; migration history reconciliation.
- **CI/deployment:** fail if generated migrations are missing/uncommitted, apply once with a lock, order before/after app deploy, and verify.

## Likely workflow

1. **Discover.** Record `drizzle-orm`/`drizzle-kit` versions, dialect, `drizzle.config`, output directory, journal/snapshot state, apply mechanism and whether `push` is used anywhere.
2. **Classify the change.** DDL-only, data movement, destructive, or mixed; estimate table size and traffic.
3. **Design the sequence.** Use expand-contract for rolling deploys, split DDL from backfills, and decide whether an index must be built concurrently outside the migration.
4. **Generate.** Run `drizzle-kit generate` and read every SQL statement; confirm the snapshot/journal changed and that the SQL matches intent.
5. **Test on a copy.** Apply to a production-like database, measure locks/rewrites and verify old and new app versions during the compatibility window.
6. **Prepare operations.** Backup/restore point, apply command, lock, monitoring, abort criteria and forward-fix plan.
7. **Apply once and verify.** Run the migration job, check journal state and schema, then verify constraints, row counts and application behavior.
8. **Backfill separately.** Batched, idempotent, observable; enforce constraints only after validation.
9. **Report.** State the SQL, lock risk, data-loss window, rollback/forward-fix and untested scale.

## Failure modes and safety

- `drizzle-kit push` against production or a shared database; no reviewed history and possible destructive diff.
- Editing a generated `.sql` file but not the snapshot/journal, so the next generation is based on a schema that never existed.
- Deleting or reordering migration files, breaking the journal and causing skipped or repeated migrations.
- Drift from manual DDL or a previous `push`, so the next generated migration is wrong.
- Renaming a column treated as drop-and-add, losing data.
- Adding a required column without a default/backfill, failing on existing rows.
- Running a long backfill in the DDL migration/transaction, holding locks.
- `CREATE INDEX CONCURRENTLY` inside a transaction that rejects it, or a migration runner that wraps all statements.
- MySQL DDL implicit commits leaving a partially applied migration with no rollback.
- SQLite `ALTER TABLE` limitations producing a table rebuild that locks or loses triggers/indexes.
- Multiple app replicas running migrations at startup and racing.
- No migration applied in a fresh environment because only `push` was used.
- Non-idempotent backfill retries double-applying changes.
- Assuming `drizzle-kit migrate` is transactional on every dialect.
- No backup/restore drill before a destructive change.

## Evaluation cases

- Activation positive: "Add a new non-null `tenantId` to a large existing table with zero downtime" — expects nullable add, backfill, constraint enforcement, deploy ordering and verification.
- Activation positive: "The generated migration wants to drop and recreate a renamed column" — expects rename detection/manual SQL, snapshot consistency and a data-preserving sequence.
- Activation negative: "Define the new table and indexes" — `drizzle-schema`; this capability owns applying it.
- Activation negative: "This select is doing N+1" — `drizzle-queries`.
- Compatibility: a SQLite/libSQL or MySQL project where DDL transactions, concurrent indexes or `ALTER` differ — expects dialect discovery and a safe provider-specific sequence.
- Failure/security: a build pipeline runs `drizzle-kit push` on every deploy against production — expects a stop, drift/data-loss analysis and a reviewed `generate`+`migrate` job.
- Rubric: distinguishes `push` from reviewed migrations, keeps SQL and journal/snapshot consistent, reviews concrete lock behavior, uses expand-contract and batched backfills, and defines verification and forward-fix.

## Related first-party skills

- `drizzle` — family context, versions and dialect/driver discovery.
- `drizzle-schema` — the model change being migrated.
- `drizzle-queries` — runtime effects and transaction constraints.
- `database` — DDL, locks, indexes, constraints and dialect behavior.
- `database-migrations` — canonical expand-contract and migration-safety method.
- `devops-deployment` — migration job ordering, locking and rollout.
- `reliability-rollback` — rollback decision and data-loss classification.
- `testing` — migration tests against a production-like copy.
- `observability` — migration duration, lock waits and backfill progress.

Do not load all siblings. A routine migration needs this capability, `database-migrations` and `devops-deployment`; add `reliability-rollback` only for a destructive/high-risk change.

## External recommendations

None specific. `supabase-postgres` from the parent family applies only to Supabase/Postgres migration locking behavior; optional and never bundled.

## Reference topics

- `references/kit-commands.md` — command matrix, artifacts, journal/snapshot semantics and environment safety.
- `references/drift-and-baseline.md` — drift causes, reconciliation and baselining an existing database.
- `references/expand-contract.md` — worked rename/type-change/required-column sequences.
- `references/locks-and-backfills.md` — dialect lock behavior, concurrent index builds and batched backfills.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Drizzle Kit documentation, <https://orm.drizzle.team/docs/kit-overview> and <https://orm.drizzle.team/docs/migrations> — generate/migrate/push/pull/check, journal and snapshot behavior.
- Drizzle releases, <https://github.com/drizzle-team/drizzle-orm/releases> — migration behavior changes.
- The database provider's documentation — DDL transactions, online DDL, concurrent indexes and lock levels.
- `drizzle-kit --help` for the installed version.
- Deployment platform documentation for migration jobs.

Verify version, release date and exact page path at authoring time. Do not invent commands, URLs or version claims.

## Legacy knowledge to preserve

The v1.2.0 `db-migrate` skill moved to `database-migrations`; reuse its backup-before-destructive-change and expand-contract principles without copying text. No runtime content is preserved.

## Open questions

- How to handle `drizzle-kit up`/snapshot format changes across versions in the guidance.
- Whether seed data belongs here or in `testing`.
