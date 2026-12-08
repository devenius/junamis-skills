---
name: orm-patterns-migration
description: "Use when planning or reviewing schema and data migrations that are expressed through an ORM or its migration tool: generated-DDL review, drift and baselining, expand/contract for rolling deploys, batched backfills, lock and rewrite risk, destructive-change approval and rollback posture across Alembic, Prisma Migrate, Drizzle Kit and TypeORM. Names the concrete tool and version, reads every generated statement, and builds a schema-state by app-version compatibility matrix before anything is applied."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: orm-patterns
  category: data-persistence
  kind: capability
---

# ORM migration patterns

## Purpose and activation

Own the ORM-neutral migration model: how tooling compares code metadata to the
database, why generated SQL must be reviewed, drift and baselining,
expand/contract, backfills, destructive changes, lock/rewrite risk,
compatibility across app versions and rollback posture. The distinctive value
is the compatibility check: will this change work while old and new application
code run at the same time?

Activate when:

- deciding a migration strategy across ORMs or reviewing whether a generated
  migration is safe;
- planning a zero-downtime schema change, drift recovery, baselining or
  backfill sequencing;
- a project has both ORM-generated and hand-written migrations and ownership
  is unclear.

Do not activate for one tool's command syntax, for pure DDL/lock/index theory
with no ORM metadata layer, or for runtime query behavior.

## When not to use

| Concern | Use instead |
|---|---|
| Alembic/Prisma/Drizzle/TypeORM command details | `sqlalchemy-migrations`, `prisma-migrations`, `drizzle-migrations`, `typeorm-migrations` |
| DDL, lock modes, online DDL, index builds | `database`, `database-migrations` |
| Engine-specific DDL limits | `mysql*`, `sqlite*`, `postgresql*` |
| Runtime query or loading behavior | `orm-patterns-querying` |
| Entity mapping and cascade | `orm-patterns-mapping` |
| Deployment ordering and migration jobs | `devops-deployment` |
| Rollback decision and data-loss classification | `reliability-rollback` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Tooling | ORM and migration tool versions; generator versus manual revisions. |
| History | Migration directory, revision table, ordering, applied state. |
| Auto-sync | `synchronize`, `db push`, `create_all`, `metadata.create_all` in any environment. |
| Drift | Live schema versus metadata versus migration history. |
| Database | Engine and version, DDL transactionality, online DDL support, replicas. |
| Size and traffic | Largest affected tables, write rate, maintenance window. |
| Deploy model | Rolling, blue/green, number of live app versions, who applies migrations. |
| Backup | Last proven restore, PITR window. |
| Acceptance | Both app versions work at every schema state; no unplanned lock; data verified. |

```bash
rg -n 'synchronize|db push|create_all|migrate|alembic|drizzle-kit|typeorm migration' . --glob '!node_modules'
# Inspect the migration history and the newest generated revision.
ls -la migrations prisma/migrations alembic/versions drizzle 2>/dev/null
```

## Workflow

1. **Discover tooling and history.** Versions, migration directory/table,
   generation versus manual, any auto-sync usage, deployment mechanism.
2. **Classify the change.** Additive, destructive, type change, data movement
   or mixed; estimate table size and traffic.
3. **Write the compatibility matrix.** For each app version and schema state,
   state what reads and writes work and what fails.
4. **Design the sequence.** Expand/contract, split DDL from backfill, choose
   concurrent index builds where the engine requires them.
5. **Generate and review.** Produce the migration with the project's tool,
   then read the SQL and the up/down methods; fix or hand-write what the
   generator got wrong.
6. **Test on a copy.** Apply to a production-like database, measure locks and
   rewrites, and run old and new app versions through the compatibility window.
7. **Prepare operations.** Backup/restore point, apply command, lock,
   monitoring, abort criteria and forward-fix.
8. **Apply, backfill, verify.** One controlled migration run, then a batched
   backfill, then enforce constraints and drop old columns after verification.
9. **Report.** Schema states, SQL, lock risk, data-loss window,
   rollback/forward-fix and untested scale.

### The expand/contract sequence

```text
1. Expand   : add nullable column / new table / new index (no reads depend on it)
2. Dual     : new code writes both; old code still works
3. Backfill : batched, idempotent, resumable, throttled
4. Switch   : reads move to the new shape
5. Enforce  : NOT NULL / unique / FK after data is clean
6. Contract : drop the old column/table in a later release
```

Each arrow is a separate deploy with a compatibility check. A single migration
that renames a column breaks whichever app version still uses the old name.

## Correctness, security and operations

### Correctness

- Autogenerate is a candidate, not a verdict. It can miss renames, type
  narrowing, defaults and index changes, and can propose destructive drops.
- Applied migrations are immutable. Fix forward; never edit history.
- Constraints need clean data first. Adding a unique or non-null constraint to
  duplicate or null rows fails or blocks.
- Migration success is not application correctness; verify data and behavior.

### Security

- Migrations run with a privileged role. Keep credentials out of the migration
  files and logs.
- A dropped column can destroy audit or personal data. Classify and approve.
- Backfill code that reads all rows can expose data in logs; redact.

### Performance and locking

- Many DDL operations take an exclusive lock; a table rewrite can take minutes
  and block traffic.
- Some engines commit implicitly around DDL (notably MySQL), so a failed
  multi-statement migration may leave a partial state. Another engine's
  transactional DDL does not make the lock free.
- Build indexes concurrently where supported, outside a transaction if the
  engine requires it.
- Keep backfills out of the DDL transaction; batch by key with sleeps and
  progress tracking.
- Multiple replicas racing to migrate is a real failure; use one job with a lock.

### Operability

- One migration job per release, ordered before the app, with a lock.
- Monitor lock waits, replication lag and duration; define an abort threshold.
- Prefer forward-fix over down-migrations once data has been written; a
  `downgrade` rarely restores deleted data.
- Version-dependent: tool behavior differs by major version. Verify the
  installed line before relying on a command or default.

## Failure modes and recovery

- **Trusting autogenerate/diff output.** Review every statement; renames often appear as drop-plus-add.
- **`synchronize`/`db push`/`create_all` in production.** Bypasses review and history.
- **Drift from manual DDL or out-of-order migrations.** The next generated change is wrong; reconcile before generating.
- **Editing applied migrations or deleting snapshots/journals.** Breaks history.
- **Adding a required column without default/backfill.** Fails or locks.
- **Long backfill inside the DDL transaction.** Holds locks and blocks deploys.
- **Concurrent index build inside a transaction** where the engine forbids it.
- **Multiple replicas or services racing to apply.**
- **No compatibility window.** Old and new code cannot both run.
- **Assuming `downgrade` restores data.**
- **Non-idempotent backfill** double-applying a transformation.
- **No backup/restore drill** before a destructive change.

Recovery: stop at the abort threshold; do not improvise on a blocked primary.
For a partial migration, prefer a forward-repair migration over hand-editing
the catalog. If the scale or lock behavior is untested, say so.

## Verification and completion criteria

Complete when:

- tooling, history and drift state are recorded;
- every generated statement was read and corrected where needed;
- the compatibility matrix covers old and new app versions;
- backfills are batched, idempotent and resumable;
- lock/rewrite risk was measured on a copy or marked unverified;
- a backup/restore point and forward-fix exist for destructive steps;
- data was verified after the change.

```bash
# Review the generated SQL without applying it, using the tool's own offline mode.
# Examples: alembic upgrade head --sql, prisma migrate diff, drizzle-kit generate, typeorm migration:show
wc -l skills/orm-patterns-migration/SKILL.md
```

## Related first-party skills

- `orm-patterns`: domain model and child routing.
- `orm-patterns-mapping`: metadata decisions the migration must express.
- `orm-patterns-querying`: runtime behavior during and after the change.
- `database`: DDL, locks, indexes, constraints and provider behavior.
- `database-migrations`: canonical migration and expand/contract method.
- `prisma`, `drizzle`, `typeorm`, `sqlalchemy`: concrete ORMs; load the one in use and its migration child.
- `devops-deployment`: migration job ordering, locking and rollout.
- `reliability-rollback`: rollback decision and data-loss classification.
- `testing`: migration tests against a production-like copy.
- `observability`: migration duration, lock waits and backfill progress.

## External recommendations

None. Use the concrete migration tool's documentation and the database
provider's DDL/locking documentation.

## Sources

- Alembic 1.20.1 documentation (released 2026-10-21), Auto Generating
  Migrations, accessed 2026-12-08:
  https://alembic.sqlalchemy.org/en/latest/autogenerate.html
- Alembic on PyPI, release history, accessed 2026-12-08:
  https://pypi.org/project/alembic
- SQLAlchemy 2.1.10 documentation (2026-12-04), accessed 2026-12-08:
  https://www.sqlalchemy.org/
- Prisma ORM release status (7.10.1 stable; 8 RC), accessed 2026-12-08:
  https://www.prisma.io/docs/orm/release-status
- Prisma ORM documentation index, accessed 2026-12-08:
  https://www.prisma.io/docs/orm
- Drizzle ORM latest releases (0.45.4 stable; 1.0.0-rc.6 2026-11-20),
  accessed 2026-12-08: https://orm.drizzle.team/docs/latest-releases
- TypeORM 1.1.4 documentation (2026-12-03), accessed 2026-12-08:
  https://typeorm.io/

## Reference map

- [Tooling models](references/tooling-models.md): load when comparing generator/diff versus manual revisions, history artifacts or drift semantics.
- [Compatibility matrix](references/compatibility-matrix.md): load when planning a rolling deploy, expand/contract sequence or multi-version window.
- [Locks and backfills](references/locks-and-backfills.md): load when assessing lock/rewrite risk, concurrent index builds or batched data movement.
- [Recovery](references/recovery.md): load for drift reconciliation, baselining, failed migrations and rollback limits.
- [Sources](references/sources.md): load when checking a version claim or recording evidence.
