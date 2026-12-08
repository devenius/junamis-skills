# Failure modes

## When to load this reference

Load when diagnosing a SQLAlchemy error, a concurrency or memory symptom, or a migration mismatch. Each entry names the likely cause, the evidence to collect and the recovery.

## Session and object lifecycle

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| `DetachedInstanceError` | Attribute or relationship accessed after the session closed or the object was detached. | Traceback line; whether `expire_on_commit` is set; where the session closes relative to serialization. | Load required attributes explicitly, serialize to a DTO inside the session, or re-associate with `session.merge`. Do not keep a global session alive to hide it. |
| Stale attribute after commit | `expire_on_commit=True` and a later access reloads or fails. | Session factory settings; number of SELECTs after commit. | Choose `expire_on_commit` against the response strategy; use `refresh()` when fresh data is required. |
| Cross-request data leakage | One module-level or cached session shared across requests or tasks. | Session identity across requests; concurrency errors; odd identity-map hits. | Per-request/task session with teardown on every path. |
| Session unusable after an exception | Caught error without rollback. | Pending rollback state; next statement error. | `rollback()` then retry or re-raise; never reuse the failed transaction. |
| `flush()` treated as durable | Code assumes data is committed. | Whether `commit()` is called; visibility from another connection. | Commit at the unit-of-work boundary; keep flush for generated keys and constraint checks. |

## Async

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| `MissingGreenlet` | Lazy load, expired attribute or other implicit IO outside an awaited context. | Traceback; `lazy` configuration; serialization code. | Add `selectinload`/`joinedload`, set `lazy="raise"` to catch it early, and move serialization inside the awaited scope. |
| Event loop blocked | Sync engine or sync driver used in async code. | Engine type; thread/event-loop warnings; latency spikes. | Use the async driver and `AsyncSession`, or isolate the sync call in a worker thread. |
| Concurrent use error | One `AsyncSession` shared by parallel tasks. | `asyncio.gather` around session use. | One session per task; never share a session across concurrent awaits. |
| Greenlet import error on 2.1 | Asyncio extra not installed. | `ModuleNotFoundError: greenlet`. | `pip install sqlalchemy[asyncio]` or add the extra to the project. |

## Query and performance

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| N+1 statements | Lazy relationships accessed per row, often during serialization. | Statement count per request; `echo=True` SQL. | Explicit loader options or batched `IN` queries; verify the count drops. |
| Duplicate entities | `joinedload` on a collection without `unique()`. | ORM raises or rows repeat. | `session.execute(stmt).unique().scalars()` or use `selectinload`. |
| Huge `IN` list | `selectinload` over an unbounded result. | Statement text and parameter count. | Paginate first, or use a join with a bounded page. |
| Memory growth | Entity hydration for a large read-only export plus a growing identity map. | Row counts; memory; result mode. | Select columns, use `yield_per`/streaming, and avoid holding the session for the whole export. |
| Offset pagination degrades | Deep `OFFSET` and non-unique ordering. | `EXPLAIN`; page depth. | Keyset pagination with a stable unique tiebreaker. |
| Wrong result type | Forgot `scalars()` or used `scalar_one` on many rows. | Result object and exception. | Consume the `Result` deliberately: `scalars().all()`, `scalar_one_or_none()`. |
| Pool timeout | Pool too small for worker count, leaked connections or a pooler mismatch. | `pool_size`, `max_overflow`, workers, `pool_timeout`; `pg_stat_activity`. | Fix leaks first, then size the pool against database limits; consider `NullPool` behind a pooler. |

## Transactions and concurrency

- Long transactions hold locks and connections while waiting on user input or external services. Keep the transaction around the invariant only.
- `begin_nested` is a savepoint; behavior after a database error depends on the driver. Do not present it as an independent retry unit.
- Retrying a serialization failure requires a rollback and a fresh transaction. Retrying inside an aborted transaction fails again.
- `with_for_update` without an index or with a long wait can queue the whole table. Check the plan and set a lock timeout.

## Schema and migration

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Model and database disagree | Unreviewed autogenerate, manual DDL, stamp misuse or missing metadata import. | `alembic check`, `alembic current`, live DDL. | Reconcile deliberately; generate a reviewed revision; do not stamp over drift. |
| Rename rendered as drop+add | Autogenerate cannot infer a rename. | The generated `op.*` calls. | Replace with `op.alter_column(..., new_column_name=...)` or a data-preserving sequence. |
| Required column fails on existing rows | Added non-null without default/backfill. | Migration error; row count. | Nullable add, backfill in batches, then enforce. |
| Downgrade lost data | Downgrade reverses code, not deleted rows. | The drop/alter statements. | Forward-fix or restore from backup; require approval for destructive downgrades. |
| Multiple heads | Branched revisions not merged. | `alembic heads`. | Merge with a reviewed merge revision and enforce a single head in CI. |
| Every pod runs `upgrade` | Migration in application startup. | Deployment config. | One migration job with a lock, ordered before the application rollout. |

## Reporting

State the observed evidence, the suspected cause, the fix and what remains unverified. Never claim a plan, timing, row count or migration ran when it did not. If the environment cannot reproduce the issue, mark it blocked and name the access, data or version needed.
