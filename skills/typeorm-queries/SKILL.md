---
name: typeorm-queries
description: "Use when writing or reviewing TypeORM data access: repository find options, QueryBuilder, joins and relation loading, projections, pagination, N+1, raw SQL parameterization, transaction scope or locking. Reasons about the SQL TypeORM actually executes and verifies query count, plans and concurrency rather than trusting the API."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: typeorm
  category: data-persistence
  kind: capability
---

# TypeORM queries

## Purpose and activation

Own the SQL a TypeORM application actually executes, regardless of how convenient the repository API looks. This capability covers find options, QueryBuilder, relation loading, N+1, projections, pagination, transactions, locking, raw SQL and query-plan review.

Activate when:

- writing or reviewing `find`/`findOne`/`findAndCount`, a QueryBuilder query, join or subquery;
- diagnosing N+1, over-fetching, slow or unstable pagination, duplicate rows or a bad plan;
- designing a transaction across repositories, choosing isolation or locking, or debugging a connection leak;
- adding parameterized raw SQL for something the builder cannot express;
- deciding between entity hydration and raw projections.

## When not to use

| Concern | Use instead |
|---|---|
| Missing index, wrong column mapping, relation declaration | `typeorm-entities`, `database` |
| Migration generation or apply | `typeorm-migrations` |
| Generic SQL with no TypeORM API | `sql`, `sql-queries`, `database` |
| Isolation/retry theory independent of TypeORM | `database-transactions` |
| N+1 reasoning independent of TypeORM | `orm-patterns-querying` |
| Pagination API contract, validation, error mapping | `backend`, `backend-validation` |
| Tenant authorization policy | `security`, `authentication-authorization` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `typeorm`, driver, database server, `@nestjs/typeorm`. |
| Entity defaults | `eager`/`lazy` relations, `select: false` columns, soft-delete columns, naming. |
| Logging | `logging` options, slow-query log, APM traces. |
| Data volume | Row counts, cardinalities, index inventory. |
| Access style | Repository versus QueryBuilder, raw SQL, where transactions are opened. |
| Pool | Driver pool settings, instance count, observed saturation. |
| Acceptance | Query count, p95 latency, payload size, correctness, lock behavior. |

```bash
node -p "require('typeorm/package.json').version"
rg -n "createQueryBuilder|\.find\(|\.findOne\(|getRawMany|createQueryRunner|\.transaction\(|setLock|query\(" src --glob '*.ts'
rg -n "eager:|lazy:|select: false" src --glob '*.ts'
```

Version anchors observed 2026-12-08: TypeORM **1.1.4** is current; **1.0.0** (2026-05-19) requires Node.js 20+, and a legacy 0.3 line remains. In 1.x, `where` values of `null`/`undefined` throw by default (`IsNull()` or `invalidWhereValuesBehavior`), string-based `select`/`relations` are removed, and `@RelationCount`/`loadRelationCountAndMap` are gone.

## Workflow

1. **Discover.** Record the versions, loading defaults, logging and pool configuration.
2. **Reproduce.** Enable query logging in a safe environment, capture SQL and parameters (redacted), and count queries per request.
3. **Establish scale.** Record row counts and relation cardinalities; a join that is fine on 100 rows can explode later.
4. **Inspect the shape.** Look for per-row relation access, large `relations` graphs, one-to-many joins with `take`/`skip`, missing filters and unbounded results.
5. **Check indexes and plans.** Run `EXPLAIN` on the generated SQL; route missing indexes to `typeorm-entities`/`database`.
6. **Reshape.** Prefer explicit projections and joins, or batched `In` queries; use keyset pagination with a unique order; avoid entity hydration for read-only lists.
7. **Set transaction scope.** Wrap the invariant once, pass the transactional manager, keep external calls outside, choose isolation/locking deliberately, bound retries.
8. **Verify.** Assert query counts, result correctness, pagination stability, rollback and concurrent-write behavior at the same data volume.
9. **Report.** State SQL before/after, plan/index evidence, transaction choice and untested paths.

## Correctness, security and operations

### Correctness

- The API is not the plan. Always inspect generated SQL for hot paths: `getQueryAndParameters()` or query logging.
- Use unique parameter names; reusing `:id` for different values silently overrides.
- `take`/`skip` are pagination-aware; `limit`/`offset` slice joined rows and can be wrong with joins.
- `getMany` deduplicates entities; `getRawMany` returns one row per join row and can multiply results.
- `update`/`delete` QueryBuilder calls without a `where` affect every row. Check before executing.
- `save` is SELECT + INSERT/UPDATE and fires subscribers/cascades; bulk `update`/`insert` does not.
- Raw rows are not entity-transformed: bigint/numeric may be strings, aliases may collide, dates may be driver-specific.
- `getRawAndEntities` is for combining raw aggregates with hydrated entities.

### Security

- Parameterize: `where("user.email = :email", { email })` or `:...ids` for IN lists. Never interpolate user input into `where`, `orderBy`, `having`, `select` or `query`.
- Column/table names cannot be parameterized; validate against an allow-list if they come from input.
- TypeORM does not enforce tenant or row-level authorization. Every query needs the owner/tenant predicate, and tests should prove it.
- Entity types are not runtime validation of query input; validate at the boundary.
- Do not log parameters containing secrets or personal data.

### Performance

- Project only needed columns; skip hydration for lists.
- Batch relations with `In` instead of per-row access.
- Paginate with a stable unique order; offset is expensive at depth.
- Bound result sets; avoid unbounded `find()` on growing tables.
- Verify with `EXPLAIN (ANALYZE, BUFFERS)` on a representative copy, never casually on production (it executes the statement).

### Transactions and locking

- Wrap the invariant once: `dataSource.transaction(async (manager) => …)`.
- Use the provided `manager`; a global repository escapes the transaction.
- Do not call external services inside a transaction.
- Pessimistic locks (`setLock("pessimistic_write")`, `pessimistic_read`) protect a row for the transaction; availability varies by database.
- Optimistic locking uses `@VersionColumn`; a conflict must be handled, not ignored.
- Always `release()` a manually created QueryRunner in `finally`.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Query count grows with rows | Lazy/eager access or per-row repository calls | Log and count, join or batch with `In` |
| Duplicate or missing pages | One-to-many join with offset, non-unique order | Use `take`/`skip` correctly, or keyset pagination with a unique key |
| All rows updated/deleted | Missing `where` | Stop, restore, add a guard and a test |
| Writes visible outside the transaction | Global repository used inside `transaction` | Use the transactional manager |
| Requests hang under load | Leaked QueryRunner or long transactions | Release in `finally`, shorten transactions, size pool |
| Deadlock / serialization failure | Lock ordering, high isolation | Consistent order, smaller transactions, bounded retry |
| SQL injection | Interpolated input | Parameterize, add a hostile-input test |
| Stale data from the result cache | TypeORM query cache not invalidated | Disable or design invalidation; it is not a cache strategy |
| Memory spike on export | Unbounded result hydration | Stream/project, batch, bound |

Report `blocked` when the version, database or query plan cannot be established.

## Verification and completion criteria

```bash
pnpm exec tsc --noEmit
pnpm test -- --grep "query|repository|transaction"
# inspect generated SQL
node -e "/* qb.getQueryAndParameters() in a test */"
```

Completion requires: generated SQL recorded before/after; query count or payload measured; `EXPLAIN` at representative volume; pagination stability and rollback/concurrency tests; tenant predicates verified; and unrun checks named.

## Related first-party skills

- `typeorm` — family context, versions and child routing.
- `typeorm-entities` — relations, indexes and loading defaults the query depends on.
- `typeorm-migrations` — schema changes required by a query fix.
- `database`, `sql`, `sql-queries` — SQL semantics, plans, indexes and parameterization.
- `database-transactions` — isolation, locking and retry guidance.
- `orm-patterns-querying` — N+1, eager loading and batching independent of TypeORM.
- `typescript` and `typescript-contracts` — result typing, raw-row types, avoiding `any`.
- `backend`, `backend-validation`, `nestjs`/`nestjs-persistence` — pagination contracts, validation, DI and request scope.
- `testing`/`testing-integration`, `observability`, `security`, `authentication-authorization` — query-count tests, metrics, tenant filters and field exposure.

Do not load all siblings. A slow-read review needs this skill, `database` and `observability`; add `typeorm-entities` only if an index or relation change is needed.

## External recommendations

None. No TypeORM entry exists in `catalog/external-skills.yaml`; use the official TypeORM query/transaction documentation and the database provider's plan/index documentation. Never copy or bundle external skill content.

## Sources

Primary sources checked 2026-12-08: TypeORM 1.x QueryBuilder, find-options, transactions, relations and DataSource documentation at <https://typeorm.io/docs/>, the 1.0 upgrade guide, and releases/changelog. Exact pages and versions are in `references/sources.md`.

## Reference map

- `references/find-vs-querybuilder.md` — capability matrix, generated SQL and when each style is appropriate; load when choosing an API.
- `references/loading-and-n-plus-one.md` — relation strategies, batching and query-count diagnosis; load for N+1 or eager/lazy problems.
- `references/transactions-and-locking.md` — DataSource/QueryRunner scope, isolation, pessimistic/optimistic locking and retries; load for consistency work.
- `references/pagination-and-raw-sql.md` — keyset pagination, projections, raw parameterization and streaming; load for list endpoints and raw queries.
- `references/sources.md` — official pages, versions and the check date.
