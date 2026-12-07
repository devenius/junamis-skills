---
name: prisma-queries
description: "Use when a Prisma Client read or write must be shaped and proven: select versus include, relation loading, filters, cursor pagination, transaction boundaries, raw SQL safety and N+1 repair. Quantifies query count and payload, checks the generated SQL and indexes, and states when to drop to SQL without duplicating database depth."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: prisma
  category: data-persistence
  kind: capability
---

# Prisma queries

## Purpose and activation

Own what Prisma Client actually sends to the database. The deliverable is a query shape with a known statement count, selected columns, pagination contract and transaction boundary — plus evidence that the plan is acceptable at the expected row count.

Activate when:

- a Prisma read path is slow, over-fetches or shows N+1 behavior;
- choosing `select` versus `include`, join versus separate relation loading, cursor versus offset pagination, or batching;
- designing a transaction for a multi-row write, or reviewing isolation, timeouts and retry;
- adding a typed raw query, or reviewing whether a query can leak secrets or cross tenant boundaries.

This capability owns query behavior. It does not own schema shape (`prisma-schema`), migration history (`prisma-migrations`) or pool/client lifecycle (`prisma-operations`).

## When not to use

| Concern | Use instead |
|---|---|
| Missing index, wrong relation or bad column type | `prisma-schema`, then `database` |
| Pool exhaustion, serverless cold starts, client lifetime | `prisma-operations` |
| Migration or backfill | `prisma-migrations` |
| Isolation theory, lock modes, deadlock analysis | `database`; `database-transactions` (planned) for cross-engine retry policy |
| HTTP pagination contract, status codes, DTO shape | `backend-data-access`, `api-design-rest` |
| Authorization policy or principal resolution | `security`, `authentication-authorization` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `prisma`, `@prisma/client`, generator, adapter and database provider/version. |
| Query surface | Model delegates, helper layers, raw SQL, `$transaction` call sites, fluent relation API. |
| Read/write paths | Filters, sorts, relation loading, projection, page size, cardinality, multi-row invariants and guards. |
| Instrumentation and scale | Query logging/tracing, query-count tests, row counts, skew, largest relations. |
| Indexes and acceptance | Indexes backing filters/joins/sorts; `EXPLAIN` access; statement count, p95, payload, concurrency. |

```bash
node -p "require('@prisma/client/package.json').version"
rg -n "findMany|findUnique|include:|select:|\\$transaction|\\$queryRaw|relationLoadStrategy" src
npx prisma validate
```

Version gates: `relationLoadStrategy`/`relationJoins`, `createManyAndReturn`, `updateManyAndReturn`, `omit`, TypedSQL and nested-write options vary by major. Confirm the installed Prisma and provider before recommending an API.

## Workflow

1. **Reproduce with instrumentation.** Enable query logging in a safe environment, count statements per request, and redact parameters and personal data.
2. **Establish scale and shape.** Record row counts and cardinalities; look for over-selection, deep includes, loops issuing queries, missing filters and deep offset pagination.
3. **Check indexes and plans.** Confirm indexes for filters, joins and ordering; inspect generated SQL and run `EXPLAIN` (not `EXPLAIN ANALYZE` on production without approval).
4. **Reshape the query.** Prefer `select`; batch relation reads; use cursor pagination with a unique order; push filters into the database.
5. **Set transaction boundaries.** Use the shortest transaction that preserves the invariant; choose isolation deliberately; retry only retryable conflicts.
6. **Verify and report.** Assert statement counts, correctness, pagination stability, rollback and concurrent-write behavior; state queries before/after, selected columns, plan evidence and what was not exercised.

## Query shape decisions

### Projection and relation loading

Use `findUnique` for unique keys, `findFirst` with an order, bounded `findMany` for lists, and `updateMany` when the predicate is the guard. `upsert` can race; handle `P2002`.

```ts
const page = await prisma.post.findMany({
  where: { organizationId, deletedAt: null },
  orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  take: 50,
  select: { id: true, title: true, createdAt: true,
    author: { select: { id: true, name: true } },
    _count: { select: { comments: true } } },
});
```

- `select` returns exactly the listed fields; `include` returns all scalars plus the relation. Prefer `select` for transport payloads.
- You cannot mix top-level `select` and `include`; nest `select` inside a relation instead.
- Nested includes multiply rows and work. Bound every to-many level with `take` and a deterministic order.
- `_count` avoids loading a relation to count it, but still costs work; measure it. Relation load strategy (`join` vs `query`) is provider- and version-dependent, so check SQL and timing.

### Filters and null semantics

- Use `AND`/`OR`/`NOT` deliberately; deep boolean trees can produce plans the index cannot serve.
- Relation filters: `some`, `every`, `none` on to-many, `is`/`isNot` on to-one. `every` on an empty relation is vacuously true; test it.
- `{ field: null }` matches SQL `NULL`; `not: null` differs from `not: { equals: null }` in some shapes. Verify the SQL.
- Case sensitivity and collation come from the database; a huge `in` list hits limits (`P2029`). Soft-delete and tenant predicates must appear in every query, including counts and relation filters.

### Pagination

| Mode | Use when | Rule |
|---|---|---|
| Offset (`skip`/`take`) | Small, stable admin tables | Add a unique tiebreaker; deep offsets scan and discard |
| Cursor (`cursor` + `take` + `skip: 1`) | Feeds, timelines, large or changing sets | Order by a unique indexed key; encode the cursor opaquely |
| Keyset (`where` on the last key) | Very large sets or custom ordering | Composite comparison must match the index order |

```ts
const rows = await prisma.post.findMany({
  where: { organizationId, deletedAt: null },
  orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  take: 51, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  select: { id: true, title: true, createdAt: true },
});
const hasMore = rows.length > 50;
```

### Transactions

| Situation | Technique |
|---|---|
| Parent plus children | Nested write (single transaction) |
| Independent writes of different models | `$transaction([...])` |
| Read-modify-write with a guard | Interactive `$transaction(async (tx) => ...)` |

- Keep interactive transactions short; no HTTP calls, email, file I/O or user think-time inside.
- `maxWait` (default 2000 ms) bounds acquisition; `timeout` (default 5000 ms) bounds execution. Set them against the request deadline.
- Default isolation is the database default (PostgreSQL `ReadCommitted`). Raise it only with a stated anomaly to prevent.
- Retry `P2034` with bounded backoff; use a version column plus `updateMany` and check `count` for optimistic concurrency. Queries inside a transaction use one connection, so `Promise.all` is not parallel.

### Raw SQL

```ts
const rows = await prisma.$queryRaw<{ id: string; total: bigint }[]>`
  SELECT p.id, COUNT(c.id) AS total
  FROM "Post" p
  LEFT JOIN "Comment" c ON c."postId" = p.id
  WHERE p."organizationId" = ${organizationId}
  GROUP BY p.id
`;
```

- Use tagged `$queryRaw`/`$executeRaw`; they parameterize values and pick the provider's placeholder syntax.
- `Prisma.sql`, `Prisma.join` and `Prisma.empty` compose safely. `Prisma.raw` bypasses escaping; trusted code only.
- Values cannot be identifiers, table names, columns or keywords. Allowlist identifiers from trusted constants.
- `$queryRawUnsafe`/`$executeRawUnsafe` take a raw string; parameterize (`$1`, `$2` on PostgreSQL) or do not use them. Raw results are not model instances; type and map them explicitly.

## Correctness, security, performance and operability

### Correctness

- Every list has a deterministic order and a bounded page; without a unique tiebreaker, pagination can skip or duplicate rows.
- Statement count is part of correctness for list endpoints; N+1 at 50 rows is a defect, not a tuning opportunity.
- Every participating write uses the transaction handle; mixing the global client with `tx` breaks atomicity. `P2025` and `count === 0` are explicit outcomes. Read the generated SQL for relation filters, `upsert`, null comparisons and raw queries.

### Security

- Select explicit fields; returning a whole model can expose password hashes, tokens, internal flags and new columns.
- Keep tenant and ownership predicates inside the query. Prisma does not enforce row-level authorization.
- Parameterize every value. `$queryRawUnsafe` and `Prisma.raw` with user input are blocking findings.
- Allowlist sort columns, filters and dynamic identifiers; redact bind parameters and personal data from query logs.

### Performance

- Push filters and pagination into the database; do not fetch a large set and filter in JavaScript.
- Prefer `select`; a broad row crosses the network, may be logged and may be serialized twice.
- Deep offset pagination and unbounded relation includes are the most common hidden costs.
- Counts on every page can dominate latency; make the total optional or approximate when the contract allows. A raw join can beat several ORM round trips, but only when measured.

### Operability

- Instrument statement count, duration, payload size and pool wait; a slow request may be waiting for a connection.
- Add a query-count assertion for changed list/relation endpoints, and treat relation strategies, nested writes, returning variants, `omit` and raw type mapping as version-dependent. Hand plan-node and lock analysis to `database`/engine skills.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| N+1 | Statement count grows with page size | Batch/join the relation; assert the count |
| Include explosion | Large payload, slow serialization | Narrow projection, bound relations, paginate |
| Secret exposure | Password/token in response | `select` explicit fields; add a DTO test |
| Offset at depth | Latency grows with page number | Cursor/keyset pagination with a unique order |
| Unstable pagination | Rows skipped or repeated | Add a unique tiebreaker and fix the cursor predicate |
| Long transaction / retry storm | Pool wait, locks, every error retried | Shorten; set timeouts; retry only `P2034` with a budget |
| Upsert race | `P2002` under concurrency | Catch and reconcile; use a unique key |
| Raw injection / tenant bypass | Untrusted SQL or cross-tenant rows | Tagged templates; centralize scoping; test another tenant's ID |

Recovery: stop the leaking or runaway path, preserve the SQL and query count, reduce concurrency if the database is saturated, then reshape the query. Do not add a per-request cache as the primary N+1 fix; it hides the shape and breaks under writes.

## Verification and completion criteria

- **Query count:** record statements for page size 10 and 50; growth proportional to rows fails.
- **Pagination and concurrency:** walk page boundaries under inserts and run competing guards/upserts; assert no duplicates, no partial state, and a recorded final state.
- **Transaction and raw SQL:** force a failure between writes; use a hostile input to prove parameterization and an identifier allowlist.
- **Plan:** inspect changed SQL with `EXPLAIN` at representative volume; no claim without measurement.
- **Honesty:** record commands, versions and row counts; mark anything not run as `unverified`.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `prisma` | Version or child selection is unclear | Family context |
| `prisma-schema` | A relation, index or constraint must change | Schema and generation |
| `prisma-operations` | Pool, lifecycle or serverless behavior dominates | Runtime |
| `database` | SQL semantics, indexes, isolation, plans | Engine-neutral depth |
| `postgresql` | PostgreSQL plans, indexes, JSON/full-text, locks | Engine depth |
| `database-transactions` (planned) | Isolation and retry theory dominates | Canonical transaction policy |
| `backend-data-access` | Repository, DTO and pagination contract | Framework-neutral boundary |
| `security`, `authentication-authorization` | Field exposure or tenant policy | Authorization |

A slow-read review needs this capability and `database`; add `observability` (planned) for telemetry, and `prisma-schema` only if an index or relation change is required. Framework wiring and DI belong to `nestjs-persistence`.

## External recommendations

None specific. The parent family's optional `supabase-postgres` recommendation (`supabase/agent-skills`, selector `supabase-postgres-best-practices`, MIT) applies only when Supabase is the PostgreSQL platform and Postgres performance work is involved; it is disabled by default, never bundled, and does not override Prisma query semantics. First-party fallback: this skill, `database` and `postgresql`.

## Sources

- Prisma, *CRUD* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/crud
- Prisma, *Relation queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries
- Prisma, *Pagination* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/pagination
- Prisma, *Transactions and batch queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions
- Prisma, *Raw queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/using-raw-sql/raw-queries
- Prisma, *Error reference* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/error-reference
- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/using-explain.html

## Reference map

| File | Load when |
|---|---|
| [Query shapes](references/query-shapes.md) | Choosing projection, filters, relation loading, pagination and count strategy |
| [Transactions](references/transactions.md) | Choosing a transaction form, isolation, timeouts and retry boundaries |
| [Raw SQL](references/raw-sql.md) | Writing or reviewing `$queryRaw`/`$executeRaw`, composition and injection prevention |
| [N+1 and dropping to SQL](references/n-plus-one.md) | Detecting, repairing and batching N+1, and deciding when SQL is simpler |
| [Sources and version register](references/sources.md) | Confirming a query API or version-dependent behavior |
