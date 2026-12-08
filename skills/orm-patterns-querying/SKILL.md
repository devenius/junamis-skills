---
name: orm-patterns-querying
description: "Use when an ORM-backed endpoint is slow or issues too many queries, or when choosing between lazy, eager, explicit and batched loading, adding projections, fixing pagination, setting transaction scope, or adding a raw-SQL escape hatch. Provides a repeatable method across Prisma, Drizzle, TypeORM and SQLAlchemy: count statements, read the generated SQL, check the plan, then reshape the load, with the concrete ORM and version named first."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: orm-patterns
  category: data-persistence
  kind: capability
---

# ORM querying patterns

## Purpose and activation

Own the ORM-neutral query model: generated SQL, N+1 detection, lazy versus
eager versus explicit loading, join versus separate-query strategies, batching,
projections, pagination, transaction scope and the raw-SQL escape hatch. The
distinctive value is a repeatable diagnostic method, not one ORM's API.

Activate when:

- an endpoint is slow or issues far more queries than expected and the cause is
  loading rather than a missing index;
- choosing eager, lazy, explicit or batched loading for a relation graph;
- deciding where a transaction boundary belongs for a multi-step operation;
- reviewing generated SQL or adding a raw query for an operation the ORM
  cannot express efficiently.

Do not activate for a concrete ORM's query syntax, for entity lifecycle and
detached state, or for migration DDL.

## When not to use

| Concern | Use instead |
|---|---|
| Prisma `include`/`select`, TypeORM QueryBuilder, Drizzle SQL, SQLAlchemy loader options | `prisma-queries`, `typeorm-queries`, `drizzle-queries` (or its query docs), `sqlalchemy-queries` |
| Entity state, unit of work, cascade | `orm-patterns-mapping` |
| Migration and schema changes | `orm-patterns-migration` |
| Index design, plans, statistics with no ORM loading issue | `database`, `database-performance` |
| Isolation levels, deadlocks, retry policy | `database-transactions` |
| Portable SQL semantics | `sql`, `sql-queries` |
| Request lifecycle, pagination contract | `backend` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Stack | ORM and version, database and version, framework, sync/async, transaction model. |
| Symptom | Endpoint, latency, query count, rows returned, payload size. |
| Loading defaults | Eager/lazy defaults, relation load strategy, serializer behavior. |
| Query logging | Where SQL is logged, how parameters are redacted. |
| Indexes | Existing indexes for the join/filter columns. |
| Data volume | Row counts and distribution for the representative case. |
| Transactions | Where the transaction opens and closes, isolation, lock usage. |
| Acceptance | Query count bound, p95 latency, unique result correctness, stable pagination. |

```bash
rg -n 'include|select|relations|with:|joinedload|selectinload|lazy|eager|findMany|QueryBuilder' src 2>/dev/null
rg -n 'echo=True|logging|log:|DEBUG|query.?count' src config 2>/dev/null
```

## Workflow

1. **Name the stack.** ORM/version, database, framework, sync/async and
   transaction model.
2. **Reproduce and count.** Capture the request's SQL with parameters redacted;
   count statements and rows. Do not optimize by intuition.
3. **Locate the multiplication.** Find loops, lazy access, serializer access and
   per-row lookups, and map each to a statement.
4. **Inspect the SQL.** Look for `SELECT *`, missing predicates, duplicate
   parent rows, nested loops and offset pagination.
5. **Check indexes and plans.** Run `EXPLAIN` on representative data. If the
   index is missing, fix the schema or hand it to `database-performance`.
6. **Reshape the load.** Prefer an explicit projection plus a join or a batched
   separate query; apply `distinct`/`unique` correctly; batch by bounded chunks.
7. **Set the transaction.** Wrap the invariant once, use the same
   session/transaction, choose isolation and locking, bound retries.
8. **Verify.** Assert query count, result correctness and uniqueness,
   pagination stability and behavior under concurrency; compare latency at the
   same volume.
9. **Report.** Before/after query counts, SQL/plan evidence and what remains
   unverified.

### Loading strategy selection

| Situation | Prefer | Avoid |
|---|---|---|
| Many-to-one scalar on a list | Join eager load | Per-row lookup |
| One-to-many collection on a list | Separate batched query (`IN`) | Join eager load that multiplies rows |
| Only a few fields needed | Projection | Full entity hydration |
| Deep graph for one page | Bounded explicit loads | Unbounded nested includes |
| GraphQL/resolver fan-out | Batch/DataLoader with chunk limits | Per-resolver query |
| Write-heavy transaction | Minimal reads, short scope | Long read inside the write lock |

## Correctness, security and operations

### Correctness

- Join eager loading of collections duplicates parent rows; apply the ORM's
  unique/dedup step (SQLAlchemy requires `Result.unique()`).
- `LIMIT` with a join over a collection can truncate the collection, not the
  parents. Load the parents first, then the children.
- Eager-loading with `OFFSET`/`LIMIT` needs a stable, unique ordering.
- A transaction opened per repository call leaves a multi-step write partly
  committed.

### Security

- A lazy relationship loaded during serialization can read another tenant's
  rows after authorization was checked only on the parent. Scope the query
  itself and load explicitly.
- Projections reduce exposure, but allow-list fields; do not return entities.
- Redact parameters in query logs.

### Performance

- Measure statement count and rows, not only wall time.
- Offset pagination degrades at depth; keyset pagination with a unique
  tiebreaker is stable and cheap.
- Unbounded `IN` lists hit parameter limits and plan regressions. Chunk them.
- Caching an N+1 endpoint hides the count, not the shape; fix the loading.

### Operability

- Keep network calls outside transactions; bound lock duration.
- Log slow statements and pool saturation.
- Version-dependent: loading options differ by ORM and major version. Verify
  the installed version's documentation.

## Failure modes and recovery

- **Optimizing without measuring.** The real cost is often an index or a serializer loop.
- **N+1 hidden in a serializer, template, accessor or helper.** Trace every attribute access that can query.
- **Eager-loading a deep graph.** Cartesian products and duplicate rows; load per level.
- **`SELECT *` for read-only lists.** Wasted IO and memory; project.
- **Offset pagination at depth or without a tiebreaker.** Duplicates and gaps.
- **Huge `IN` batches.** Chunk by a measured size.
- **Transaction per repository call.** Wrap the invariant once.
- **Long transaction with an external call.** Move the call out.
- **Retrying without rollback or on non-retryable errors.** Roll back, classify, retry.
- **Raw SQL bypassing the session/transaction or interpolating strings.** Use bound parameters and the same connection.

Recovery: if you cannot capture SQL or count queries, say so and mark the work
blocked; do not claim an improvement.

## Verification and completion criteria

Complete when:

- query count and rows are recorded before and after;
- the SQL and plan for the representative case are shown or the gap is stated;
- loading/batching strategy and its trade-offs are justified;
- transaction scope and isolation are explicit;
- pagination stability and result uniqueness are tested;
- no benchmark or count is claimed without evidence.

```bash
# Tool-specific: capture the configured logging, then read the output.
rg -n 'echo=True|logging|log:|DEBUG' src config 2>/dev/null
wc -l skills/orm-patterns-querying/SKILL.md
```

## Related first-party skills

- `orm-patterns`: domain model and child routing.
- `orm-patterns-mapping`: lifecycle, identity and relationship ownership that constrain loading.
- `orm-patterns-migration`: schema/index changes a query fix needs.
- `database`, `database-performance`: indexes, plans, statistics and tuning.
- `database-transactions`: isolation, locking and retry semantics.
- `backend`, `backend-data-access`: request lifecycle, pagination contracts and serialization.
- `prisma`, `drizzle`, `typeorm`, `sqlalchemy`: concrete ORMs; load the one in use and its query child.
- `testing`: query-count, fixture and concurrency tests.
- `observability`: query latency, count and pool metrics.
- `security`: tenant scoping and field exposure during loading.

Do not load all ORM children. Load this domain, the one concrete ORM in use and
`database-performance` when plans or indexes are in scope.

## External recommendations

None. Use the concrete ORM's documentation and the database's plan/index
documentation.

## Sources

- SQLAlchemy 2.1.10 Relationship Loading Techniques (2026-12-04), accessed
  2026-12-08: https://docs.sqlalchemy.org/en/21/orm/queryguide/relationships.html
- SQLAlchemy 2.1.10 Session Basics (2026-12-04), accessed 2026-12-08:
  https://docs.sqlalchemy.org/en/21/orm/session_basics.html
- Prisma ORM documentation, relations and joins, accessed 2026-12-08:
  https://www.prisma.io/docs/orm/fundamentals/relations-and-joins
- Prisma ORM documentation, transactions, accessed 2026-12-08:
  https://www.prisma.io/docs/orm/fundamentals/transactions
- Drizzle ORM relations documentation, accessed 2026-12-08:
  https://orm.drizzle.team/docs/relations
- TypeORM 1.1.4 documentation, accessed 2026-12-08: https://typeorm.io/
- Use The Index, Luke, accessed 2026-12-08: https://use-the-index-luke.com/

## Reference map

- [N+1](references/n-plus-one.md): load when counting statements, localizing multiplication or repairing a hidden per-row query.
- [Loading strategies](references/loading-strategies.md): load when choosing lazy, eager, join, separate-query or batch loading.
- [Transactions and concurrency](references/transactions-and-concurrency.md): load when placing a transaction boundary, choosing isolation or handling conflicts.
- [SQL review](references/sql-review.md): load when reading generated SQL, projections, pagination or a raw-SQL escape hatch.
- [Sources](references/sources.md): load when checking a version claim or recording evidence.
