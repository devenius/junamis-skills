# Migrations and schema change

## When to load this reference

Load when a NestJS service must change a live schema, add or drop a column, backfill data, or coordinate a release with old and new instances running. Load it before generating the migration, not after it has run in staging.

## 1. Non-negotiables

1. **Production uses migrations, not schema sync.** `synchronize: true` can drop data. Disabling it only in production without a migration path leaves the schema unmanaged.
2. **A migration that ran anywhere is immutable.** Fix forward with a new migration; do not edit history that other environments may have applied.
3. **One runner.** A migration job, a release hook or a single elected process applies changes. Every replica starting the app is not a migration strategy.
4. **Old and new code must coexist during the rollout.** An expand/contract sequence is the default for any breaking change.
5. **Some changes cannot be rolled back.** A dropped column, a destructive backfill or a tightened constraint may make the previous code fail. State the rollback limit before shipping.

## 2. Expand/contract sequence

| Phase | Schema action | Code behavior | Exit criterion |
|---|---|---|---|
| Expand | Add the new nullable column, table or index; leave the old shape | Old code keeps working; new code may write both shapes | Migration applied everywhere |
| Deploy compatible code | No destructive DDL | Reads the old shape, writes old and new where needed | New version healthy on all instances |
| Backfill | Batched, idempotent, resumable data copy | Reads tolerate both shapes | Counts and checksums match; no missing rows |
| Switch reads | New code reads the new shape | Old shape still written or derived | New reads verified in production |
| Contract | Drop the old column, table or constraint | Only the new shape is referenced | One deploy cycle passed without rollback |

Do not combine expand and contract in one release. The gap is what lets a rolling deploy, a canary and a rollback succeed.

## 3. Worked example: add a required column

Goal: `orders.channel` must be `NOT NULL` on a large table without locking writes for the whole backfill.

1. **Expand.** Add `channel` as nullable, with no default that rewrites every row.
2. **Deploy dual-write.** New code writes `channel` on insert and update; old instances still write rows without it, so the column remains nullable.
3. **Backfill in batches.** Select a bounded batch by primary key, update only rows where `channel IS NULL`, commit, record the last key, sleep or throttle, repeat. Keep each batch short.
4. **Verify.** Compare `count(*) WHERE channel IS NULL` against zero, and check a sample of values against the source of truth.
5. **Constrain.** Add the `NOT NULL` constraint, preferably with a validated check or a concurrent index strategy supported by the engine. Do not scan and lock a huge table in one transaction during peak traffic.
6. **Contract.** If an old column was replaced, stop reading it, wait one deploy cycle, then drop it in a later release.

For a rename, create the new column, dual-write, backfill, switch reads, then drop the old column. Do not rename in place and expect old instances to keep working. A database view can bridge the two names when the migration window is long, but it adds a schema object to maintain.

## 4. Backfill rules

| Rule | Reason |
|---|---|
| Keyset pagination, not `OFFSET` | Offset scans get slower and can skip or repeat rows under writes |
| Bounded batch and commit per batch | A single transaction holds locks and a snapshot for too long |
| Idempotent predicate (`WHERE new_col IS NULL`) | A retried batch must not double-apply |
| Resumable checkpoint | A crash must not restart from zero |
| Throttle or pause | The backfill competes with live traffic for I/O and locks |
| No application ORM entity mutation | Bulk SQL is faster and avoids lifecycle hooks and N+1 writes |
| Verify with counts and samples | A green job is not proof that every row is correct |

Run the backfill as a Nest standalone context or a dedicated job, not inside an HTTP request. Load configuration and create a short-lived client; do not reuse the web process's request-scoped transaction.

## 5. Locking and concurrent runners

- TypeORM and Sequelize migration tables record what ran; they do not by themselves stop two runners from racing. Serialize the job or use an engine advisory lock.
- Prisma Migrate and Drizzle Kit have their own history and locking behavior. Verify the installed major rather than assuming parity.
- DDL takes locks: PostgreSQL `ALTER TABLE` may need an `ACCESS EXCLUSIVE` lock; MySQL has metadata locks. Set a short `lock_timeout` where supported so the migration fails fast instead of blocking traffic.
- A migration that waits behind a long transaction can stall the release. Check `pg_stat_activity` or the engine equivalent before and during the run.
- If the platform runs one pod per replica with an init container or startup hook, that is still one runner per replica. Use a separate Job or release step.

## 6. Deploy ordering

| Step | Action | Failure if reversed |
|---|---|---|
| 1 | Run expand migration | New code queries a column that does not exist |
| 2 | Deploy code compatible with both shapes | New code writes a shape the old schema rejects |
| 3 | Backfill and verify | Constraint fails or defaults hide missing data |
| 4 | Switch reads, then contract later | Old instances read a dropped column |

The migration must finish before new code receives traffic. Readiness should not pass while a required migration is pending. If the migration is long, do not make every request wait for it; gate the rollout and run it once.

## 7. Tool-specific notes

| Tool | Apply command | Notes |
|---|---|---|
| TypeORM | `typeorm migration:run`, or `migrationsRun: true` with compiled migration paths | `migrationsRun` at startup runs per instance; prefer a separate job for multiple replicas |
| Prisma | `prisma migrate deploy` | Use generated SQL files; `migrate dev` is for development and can reset data |
| Drizzle | `drizzle-kit migrate` or `migrate()` | Nest docs explicitly warn that startup migration races when several instances boot |
| MikroORM | `mikro-orm migration:up` | Uses the configured migrator and snapshot; verify the installed major |
| Sequelize | `sequelize-cli db:migrate` | The CLI has its own config resolution and does not use Nest DI |
| Mongoose | Custom script or a migration library | Index and data changes need an explicit, idempotent job |

Migration files run outside Nest's dependency injection. They cannot inject `ConfigService` or application providers. Read the environment the CLI actually sees, and keep secrets out of migration files.

## 8. Verification checklist

- Run the migration on a disposable copy with production-like volume and indexes.
- Run old code, apply expand, run new code, backfill, switch and contract in that order; record any incompatibility.
- Measure migration duration and lock wait; confirm it fits the release window.
- Force a failed batch and confirm the checkpoint resumes without duplicating data.
- Confirm a second runner is blocked or harmless.
- Confirm the previous application version still works after expand and during backfill.
- Record what cannot be rolled back, who approves the risk, and the forward-fix plan.

## Sources

- NestJS, *TypeORM* — `migrationsRun`, `synchronize` warning (accessed 2026-12-07): https://docs.nestjs.com/data/typeorm
- NestJS, *Drizzle* — migration CLI and multi-instance warning (accessed 2026-12-07): https://docs.nestjs.com/data/drizzle
- NestJS, *Prisma* — Prisma Migrate workflow (accessed 2026-12-07): https://docs.nestjs.com/data/prisma
- NestJS, *Sequelize* — model sync and migrations (accessed 2026-12-07): https://docs.nestjs.com/data/sequelize
- Prisma, *Prisma Migrate* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-migrate
- TypeORM, *Migrations* (accessed 2026-12-07): https://typeorm.io/docs/migrations/why
- Drizzle, *Migrations* (accessed 2026-12-07): https://orm.drizzle.team/docs/migrations
- MikroORM, *Migrations* (accessed 2026-12-07): https://mikro-orm.io/docs/migrations
- PostgreSQL 19, *Explicit Locking* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/current/explicit-locking.html
- MySQL 8.4 Reference Manual, *Metadata Locking* (accessed 2026-12-07): https://dev.mysql.com/doc/refman/8.4/en/metadata-locking.html
