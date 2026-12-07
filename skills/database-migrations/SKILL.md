---
name: database-migrations
description: "Use when a schema or data change must ship while old and new application versions both run - adding, renaming, dropping or retyping columns or tables, adding or validating constraints, backfilling existing rows, or splitting a breaking change across releases. Covers expand/contract sequencing, batched resumable backfills, rehearsal on a production-like copy, rollback limits and verification."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: capability
---

# Database migrations

## Purpose and activation

Deliver a schema or data change that is safe to apply while the current application keeps serving traffic, and prove the sequence on a copy before anyone runs it for real.

Activate when:

- a column or table is added, renamed, dropped, retyped or constrained;
- existing rows must be backfilled or rewritten;
- a new `NOT NULL`, unique constraint or foreign key needs existing data to satisfy it;
- a breaking change must be split across more than one deploy;
- a migration needs a rollback decision, a rehearsal or a verification plan.

Use the project's existing migration tool. This skill supplies the sequencing and safety model, not a new tool.

## When not to use

- Fresh schema design with no deployed data or compatibility constraint: use `database-modeling` (planned).
- Choosing an isolation level, retry policy or transaction boundary: use `database-transactions` (planned).
- Query or index tuning without a schema/data change: use `database-performance` (planned).
- Backup, restore or replication work: use `database-reliability` (planned).
- Role, encryption or tenant-isolation changes: use `database-security` (planned).
- Running the migration against production: the user owns that step. This skill prepares and rehearses; it does not execute production changes.
- A vendor-specific migration feature with no portability requirement: use the matching framework or ORM skill, but keep the expand/contract model here.

## Project discovery

Establish before writing a migration:

| Area | What to find |
|---|---|
| Tool | Name and version, migration directory, naming scheme, checksum/history table, commands for create/apply/status/rollback. |
| Engine | Engine and version; transactional DDL support; online DDL, concurrent index build; lock behavior for each planned operation. |
| Applied state | Which migrations have run in each environment; whether the schema differs from the migration history; pending or failed migrations. |
| Deploy model | Rolling, blue/green or canary; maximum number of application versions live at once; who applies migrations and when relative to code deploy. |
| Data | Row counts of affected tables, write rate, hot rows, replication topology, disk headroom, statement/lock timeouts. |
| Constraints | Maintenance windows, peak traffic, retention, regulated data, approval required for destructive steps. |
| Acceptance | Maximum lock time, acceptable replication lag, zero failed requests, backfill completion and parity checks. |

Read two or three recent migrations and follow their conventions. Confirm whether down migrations are supported and whether the team treats them as real rollback or as documentation only. Do not assume every engine wraps DDL in a transaction.

## Workflow

1. **Classify the change.**
   - *Additive*: new nullable column, new table, new index, new optional relation. Usually one migration, still checked for locks.
   - *Breaking*: rename, drop, type change, new `NOT NULL`, tightened constraint, changed semantics. Requires expand/contract across releases.
   - *Data-only*: backfill, normalization of values, deduplication. Separate from schema DDL.
2. **Write the target state and the compatibility matrix.** For each step, state what old code and new code can read and write. If either version breaks, the step is not ready.
3. **Expand.** Add the new structure without removing the old: nullable column, new table, dual-write, backfill. Keep the old path working.
4. **Migrate.** Deploy code that reads the new structure and tolerates the old. Backfill in batches. Verify parity.
5. **Contract.** In a later release, after the old code is gone, remove the old column, table or constraint. Contract is a separate, deliberate migration.
6. **Write the migration using the project's tool.** One logical change per file. Include a down path where the tool supports it; when the down path loses data, say so in a comment and in the handoff.
7. **Backfill separately.** Batched, idempotent, resumable, throttled and observable. Never a single unbounded `UPDATE` over a large table. See [backfills](references/backfills.md).
8. **Rehearse on a production-like copy.** Run expand, backfill, both application versions, contract and any rollback step. Record timings, locks and row counts. Never rehearse only on an empty database.
9. **Write the rollback note.** State exactly what a rollback restores, what it cannot restore, and whether data written after deploy is lost. A down migration is not a data restore.
10. **Hand off.** Give the user the ordered commands, the environments they apply to, the abort condition and the signals to watch. The user reviews and runs them.

### Choosing a strategy

| Situation | Preferred path | Alternative and cost |
|---|---|---|
| Add nullable column | One migration, backfill optional | Add with default only if the engine does not rewrite the table; verify on the target version. |
| Rename column | Expand: add new, dual-write, backfill, switch reads, contract old | In-place rename only when no old code runs and the deploy is atomic; otherwise it breaks old readers. |
| Change type | Add new column, dual-write/transform, backfill, switch, drop old | In-place type change when it is metadata-only and proven on the target version; still verify locks. |
| Add `NOT NULL` | Backfill, then validate/add constraint | Adding with a default can rewrite or lock the table depending on engine/version. |
| Add unique constraint | Deduplicate first, then add, preferably without a long blocking lock | Build a unique index concurrently where supported, then attach the constraint. |
| Drop column/table | Stop all reads and writes, wait at least one deploy cycle, then drop | Dropping early causes errors in still-running old instances. |
| Large backfill | Keyset batches with a checkpoint and throttle | One transaction only for small tables where lock and rollback cost are acceptable. |

## Correctness, security and performance

### Correctness

- Migrations already applied anywhere are immutable; fix forward.
- Keep schema change, code change and data change as separate steps when versions coexist.
- New columns are nullable or have a safe default until every writer supplies a value.
- Type changes preserve precision, collation, encoding and time-zone semantics; verify, do not assume.
- A constraint is only added after the data satisfies it; validate against a full scan or the engine's validation step.
- Idempotent backfills use a stable key and a recorded checkpoint so a retry does not double-apply.
- The down path is tested when the tool claims to support it; otherwise document it as unavailable.

### Security and safety

- Use a dedicated migration role with only the DDL/DML it needs; never a superuser shared with the application.
- Do not put credentials, tokens or personal data in migration files, logs or error messages.
- Destructive steps (drop, truncate, irreversible type change) require explicit user approval and a verified backup or a stated, accepted loss.
- Restrict who can run migrations in shared environments; record who ran what and when.
- Backfill logs should report counts and keys, not row contents.

### Performance and operations

- Know the lock each operation takes and for how long. A queue of waiting queries behind a blocked `ALTER` is an outage.
- Set lock and statement timeouts for the migration session so it fails fast instead of blocking traffic.
- Build indexes concurrently where the engine supports it and the migration tool permits non-transactional steps.
- Bound backfill batch size by time and rows; sleep between batches; watch replication lag and disk/WAL growth.
- Long transactions hold snapshots and bloat storage; commit per batch.
- Monitor during the run: lock waits, replication lag, error rate, latency, disk headroom. Define the abort threshold before starting.

Version-dependent advice: transactional DDL, online DDL, concurrent index builds, `NOT NULL` validation without a rewrite, and instant column additions vary by engine and version. Verify against the target version, not a blog post.

## Failure modes and recovery

- **Dropping before readers stop.** Old instances error on a missing column. Contract only after one full deploy cycle with no reads.
- **Direct rename.** Old code and new code disagree on the name. Use expand/contract.
- **`NOT NULL` without a backfill.** The migration fails or fills an unintended default. Backfill and validate first.
- **One huge backfill transaction.** Long locks, replication lag and a rollback that takes longer than the change. Batch it.
- **Editing an applied migration.** Environments diverge silently. Write a new migration.
- **Trusting the down migration as a restore.** It cannot bring back dropped rows. State the loss.
- **Assuming DDL is transactional.** A mid-migration failure can leave partial state. Check engine behavior and write a recovery step.
- **Empty-database rehearsal.** Lock and timing behavior at real volume is invisible. Use production-like data.
- **Unbounded parallelism.** Several migrations or workers compete for locks. Serialize schema changes.
- **Ignoring replication lag.** Readers serve stale or missing data. Throttle and wait for catch-up before contract.

Recovery: stop the run at the agreed threshold; do not improvise on a blocked primary. Report `blocked` with the exact failing command, observed state and the smallest safe next step. If a migration partially applied, give the user a forward-repair migration rather than hand-editing the schema, unless the engine and situation make that impossible; then say so explicitly.

## Verification and completion criteria

The migration is ready when all of these hold:

- classification (additive, breaking, data-only) and compatibility matrix are written;
- the migration applies cleanly on a production-like copy, and the time and locks are recorded;
- old and new application versions both pass their read/write paths during the transition;
- backfill parity is proven: counts match, no unexpected nulls, sampled rows equal;
- constraints validate against the full data set;
- rollback is either tested or documented as unavailable with the exact data loss;
- the handoff lists ordered commands, abort conditions and monitoring signals;
- no check is reported as passed unless it was run.

Example verification queries (adapt to the engine):

```sql
-- row parity and unexpected nulls
SELECT count(*) FROM target_table WHERE new_column IS NULL;
SELECT count(*) FROM old_table o
LEFT JOIN new_table n ON n.id = o.id
WHERE n.id IS NULL;

-- constraint state (engine-specific catalog)
SELECT conname, convalidated FROM pg_constraint WHERE conname = '...';
```

Also run the application's test suite against the migrated copy, and a smoke test with both versions where the deploy model allows. Record command and observed output. If no database is available, set `status: blocked` and name the environment, data and access needed.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `database`: family context and cross-cutting persistence rules.
- `database-transactions` (planned): transaction boundaries, isolation and retry behavior around backfills and dual writes.
- `database-performance` (planned): lock analysis, index build cost and query plans affected by the change.
- `database-reliability` (planned): backup, restore and replication-lag constraints for rehearsal and rollback.
- `database-security` (planned): role separation, PII handling and audit requirements.
- `reliability-rollback`: deciding and executing an application rollback when a deploy is unsafe.
- `devops-deployment`: ordering migrations inside a pipeline and gating them per environment.
- `observability` (planned): metrics and alerts to watch during and after the migration.

Load only what the change needs. A simple additive migration may need only `database` and this skill.

## External recommendations

None. Migration safety is tool- and engine-specific but the workflow is first-party. Community tools for online schema change can help on very large tables, but they are optional, must be evaluated for the target engine and version, and do not replace rehearsal, a rollback note or user approval.

## Sources

- Agent Skills specification, frontmatter and description rules (accessed 2026-12-07).
- Martin Fowler, "ParallelChange" (bliki), accessed 2026-12-07.
- Scott Ambler and Pramod Sadalage, *Refactoring Databases* (2006).
- PostgreSQL current documentation: `ALTER TABLE`, `CREATE INDEX CONCURRENTLY`, explicit locking (accessed 2026-12-07).
- MySQL 8.4 Reference Manual: InnoDB online DDL operations and metadata locks (accessed 2026-12-07).
- SQLite documentation: `ALTER TABLE` restrictions and transactional DDL (accessed 2026-12-07).
- Flyway, Alembic, Prisma Migrate and Rails Active Record migrations documentation, for history, checksum and rollback behavior (accessed 2026-12-07).
- Google SRE Book, "Data Integrity: What You Read Is What You Wrote", accessed 2026-12-07.

## Reference map

- [Expand and contract](references/expand-contract.md): load for any rename, drop, retype or `NOT NULL` change, or when planning a multi-release sequence.
- [Backfills](references/backfills.md): load when existing rows must be rewritten, deduplicated or normalized at volume.
- [Rehearsal, rollback and verification](references/rehearsal-rollback-and-verification.md): load before running the rehearsal and when writing the rollback note and completion evidence.
