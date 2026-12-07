# Query transparency: logging, SQL and relation loading

## When to load this reference

Load when a Prisma read path must be explained rather than assumed: how many statements ran, what they selected, which relation strategy was used, whether an index was available, and how an N+1 pattern is proven and removed.

## 1. Turn queries into evidence

Log query events in a safe environment, never with production row data or bind values exposed to broad logs.

```ts
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  log: [
    { emit: "event", level: "query" },
    { emit: "stdout", level: "warn" },
    { emit: "stdout", level: "error" },
  ],
});

prisma.$on("query", (event) => {
  // Log duration, target and a redacted fingerprint; avoid params in shared logs.
  logger.debug({ durationMs: event.duration, query: event.query }, "prisma query");
});
```

`log: ["query"]` prints to stdout and is easier for a local reproduction; the event form is better for structured telemetry. Verify the event names against the installed major before wiring a dashboard.

For a single request, capture a counter around the handler and assert it in a test. A useful review statement is: "50 posts, 2 queries, 60 KB payload, 18 ms at 1M rows", not "the endpoint feels fast".

## 2. Read the generated SQL

| Observation | Likely cause | Check |
|---|---|---|
| One statement per list item | Application loop, fluent relation access, or lazy helper | Move the relation into `select`/`include` or batch by key |
| `SELECT *` or all columns | `findMany()` without projection | Add `select` |
| `LIMIT/OFFSET` with a large offset | Offset pagination at depth | Switch to cursor + unique order |
| Many statements for one nested include | `query` load strategy or per-relation follow-up | Inspect strategy and relation cardinality |
| No index on filter/join column | Schema or migration gap | Route to `prisma-schema`/`database` |
| Repeated count query | `_count` or total count on every page | Measure; cache or drop the total if the contract allows |

Prisma's generated SQL is ordinary SQL for the provider. `EXPLAIN` it through the database, not through the ORM. `EXPLAIN ANALYZE` executes the statement, so do not run it on production without approval.

## 3. Relation load strategies

Prisma can load relations with separate queries per table or with a database join, depending on provider and version.

```ts
const users = await prisma.user.findMany({
  relationLoadStrategy: "join", // or "query"
  select: {
    id: true,
    name: true,
    posts: { select: { id: true, title: true }, take: 5 },
  },
});
```

- The `join` strategy uses a database-level join and JSON aggregation on PostgreSQL; MySQL uses correlated subqueries. It usually reduces round trips.
- The `query` strategy issues one query per table and joins in the application. It can be preferable when the database CPU is the bottleneck or the dataset shape makes a join pathological.
- `relationLoadStrategy` and the `relationJoins` preview flag are version- and provider-dependent. Confirm support on the installed Prisma and database before using it; do not present it as universal.

Nested includes multiply work. A two-level include is not "one query" just because it is one API call.

## 4. Query-count expectations

| Shape | Expected statements | Notes |
|---|---|---|
| `findUnique` / `findFirst` with `select` | 1 | Add a unique filter; `findFirst` without order is nondeterministic |
| `findMany` with scalar `select` | 1 | Payload bounded by `take` |
| `findMany` + one to-one relation | 1 with join; up to 2 with query strategy | Check the strategy |
| `findMany` + one to-many relation | 1 with join; 2 with query strategy | Row multiplication is avoided by JSON aggregation in join mode |
| `findMany` + nested to-many + nested to-many | 1 join or 3 query-strategy statements | Bound every level |
| `_count` relation | Usually part of the same statement | Confirm in the SQL |
| Fluent `user.findUnique().posts()` | 2 statements | The second query is easy to hide in a helper |
| Loop calling `findUnique` per item | N + 1 | Batch with `in` or one relation query |

## 5. Diagnose N+1 in five steps

1. Count statements for a request at page size 10 and 50. Growth proportional to rows is N+1.
2. Find the loop or helper that touches a relation per item.
3. Reshape to one query with `select`/`include`, or two queries: parents, then children with `where: { parentId: { in: ids } }`.
4. Group children by parent in memory only when the relation shape or provider makes a join unsuitable.
5. Add a test that asserts the statement count for a fixed page and a fixed fixture.

See the `prisma-queries` N+1 reference for concrete rewrites.

## 6. Payload transparency

Query count is only half the cost. Also record:

- columns selected per row and whether large `Text`, `Json` or `Bytes` fields are included;
- number of nested objects and worst-case cardinality;
- serialization time for dates, `Decimal` and `BigInt`;
- fields removed before the response (secrets, internal flags, password hashes);
- tenant and soft-delete predicates actually present in the SQL.

A broad record that is later trimmed in JavaScript still crossed the network and may still have been logged.

## 7. Handoff rules

- Missing index or wrong relation cardinality: `prisma-schema` plus `database`/`postgresql`.
- Pool wait or connection errors: `prisma-operations`; do not mislabel them as slow SQL.
- Migration or backfill needed: `prisma-migrations`.
- Plan-node depth, statistics, lock behavior: `postgresql-queries` and `postgresql-concurrency` for engine specifics; use `database` for technology-neutral persistence questions.

## Sources

- Prisma, *Relation queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/relation-queries
- Prisma, *Transactions and batch queries* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions
- Prisma, *Connection pool* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/19/using-explain.html
- Prisma, *Releases* (accessed 2026-12-07): https://github.com/prisma/prisma/releases
