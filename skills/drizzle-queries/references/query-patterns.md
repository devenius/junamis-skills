# Query patterns

## When to load this reference

Load when choosing a query shape: core select/join, relational query, subquery/CTE, upsert, pagination or chunked export. It includes query-count expectations and the cases where a convenient API hides a bad plan.

## Choose the API

| Need | Use | Watch |
|---|---|---|
| Explicit columns, joins, aggregation, window functions | Core `db.select({...})` | Row multiplication from one-to-many joins |
| Nested parent/child shape | `db.query.<table>.findMany({ with })` | One statement, but large JSON payloads and child limits |
| Complex report with named steps | `$with` CTEs and subqueries | Materialization and plan shape |
| Single-row write returning fields | `insert/update/delete ... returning()` | MySQL has no `returning()` |
| Bulk atomic group | `db.batch`/driver batch where supported | Not the same as interactive transactions |
| Database-specific operation | `sql` template | Binding and identifier safety |

Core builder first when the result shape is flat or aggregated. Relational queries first when the consumer needs a nested object and the relation metadata is trustworthy.

## Projection

```ts
const rows = await db.select({
  id: users.id,
  email: users.email,
}).from(users).where(eq(users.tenantId, tenantId)).limit(50);
```

- Explicit projection prevents new columns from leaking into responses and reduces bytes.
- `select()` with no argument returns all columns; it is acceptable for internal tooling, not a public DTO.
- Nested selection is supported with an object shape, but joins and aliases still determine cardinality.
- Map dates, decimals and binary values at the repository boundary.

## Joins, aliases and cardinality

```ts
const customer = alias(customers, "customer");
const rows = await db.select({
  orderId: orders.id,
  customerName: customer.name,
}).from(orders)
  .innerJoin(customer, eq(customer.id, orders.customerId))
  .where(eq(orders.tenantId, tenantId));
```

- `innerJoin` drops parents without a match; `leftJoin` keeps them and yields `null` fields.
- A one-to-many join repeats the parent. Use `groupBy` + aggregate, `distinct` on a stable key, or a second query.
- `alias()` is mandatory for self-joins and when the same table appears twice.
- A join without an `on` predicate is a cross join; verify `.toSQL()`.
- `rightJoin`/`fullJoin` are not available on every dialect; SQLite only added right/full joins in 3.39, MySQL has no full join.
- Join columns need indexes on both sides for large tables, especially the FK side.

## Aggregation and subqueries

```ts
const totals = await db.select({
  customerId: orders.customerId,
  orderCount: sql<number>`count(*)`.mapWith(Number),
  revenue: sql<string>`sum(${orders.total})`,
}).from(orders)
  .where(gte(orders.createdAt, since))
  .groupBy(orders.customerId);
```

- `count(*)` is often returned as a string/bigint by drivers; map explicitly.
- `sum(numeric)` should stay a string for exact money; do not coerce to `number`.
- A correlated subquery can be convenient but may run per row; check the plan.
- Prefer a join/aggregate over N+1 subqueries for list endpoints.

## CTEs and set operations

```ts
const active = db.$with("active").as(
  db.select({ id: users.id }).from(users).where(eq(users.active, true)),
);
const rows = await db.with(active)
  .select({ id: active.id })
  .from(active)
  .innerJoin(memberships, eq(memberships.userId, active.id));
```

- `$with(...).as(...)` defines a CTE; `db.with(...)` uses it.
- CTEs can be recursive on supported dialects; verify the generated SQL and termination condition.
- `union`/`unionAll`/`intersect`/`except` are available through the set-operation helpers; column types must align.
- A CTE is not automatically materialized or optimized; inspect the plan for the engine version.

## Writes and upserts

```ts
await db.insert(users).values(rows).returning({ id: users.id });

await db.insert(users).values({ tenantId, email })
  .onConflictDoUpdate({
    target: [users.tenantId, users.email],
    set: { updatedAt: sql`now()` },
  })
  .returning({ id: users.id });

await db.update(users).set({ active: false })
  .where(and(eq(users.tenantId, tenantId), eq(users.id, id)));
```

- Batch inserts have parameter limits (Postgres ~65535 bind parameters); chunk large batches.
- `onConflictDoNothing` without a target hides any unique violation; prefer an explicit target.
- `onConflictDoUpdate` can update unintended rows if the target is not the real unique key.
- `update`/`delete` without `where` affects every row. Require a predicate at the repository boundary.
- `returning()` is unavailable on MySQL; select by key inside the transaction.

## Pagination

| Mode | Use when | Cost |
|---|---|---|
| Offset/limit | Small, stable datasets or admin tables | Scans/skips `offset` rows; duplicates under writes |
| Keyset/cursor | Feeds and large lists | Needs a stable unique order; no random page access |
| Total count | Contract requires a total | Extra scan; cache or approximate if allowed |

```ts
.orderBy(desc(orders.createdAt), desc(orders.id))
.limit(pageSize + 1);
// next page: where (created_at, id) < (cursor.createdAt, cursor.id)
```

Use a composite cursor when the sort key is not unique. Do not use `created_at` alone; ties produce missing/duplicate rows.

## Chunking and large results

- Do not load an unbounded result to export it. Page by key or use a server-side cursor where the driver supports it.
- Process in batches with a checkpoint; keep transactions short.
- Streaming APIs are driver-specific; verify support before designing around them.
- Memory is a correctness concern: an unbounded list can exhaust a serverless function before the query finishes.

## Query-count expectations

| Endpoint | Expected |
|---|---|
| Single row + one relation | 1 query (relational) or 2 (separate fetch) |
| List of 20 + one relation | 1 relational query or 2 separate queries; never 21 |
| Nested relation tree | 1 statement; child rows folded into JSON, so inspect payload and plan |
| Dashboard with five independent aggregates | Five queries or one CTE query; choose deliberately |
| Write + side read | Same transaction handle; no hidden second connection |

Assert counts in tests. A count that scales with `pageSize` is N+1; a count that scales with relation depth may be the API's design, but it still needs a budget.

## Sources

- Drizzle select and projection, accessed 2026-12-07: https://orm.drizzle.team/docs/select
- Drizzle joins and aliases, accessed 2026-12-07: https://orm.drizzle.team/docs/joins
- Drizzle relational queries, accessed 2026-12-07: https://orm.drizzle.team/docs/rqb
- Drizzle insert/update/delete and upserts, accessed 2026-12-07: https://orm.drizzle.team/docs/insert
- Drizzle set operations and CTEs, accessed 2026-12-07: https://orm.drizzle.team/docs/set-operations
- Drizzle dynamic query building, accessed 2026-12-07: https://orm.drizzle.team/docs/dynamic-query-building
- PostgreSQL `WITH` queries, accessed 2026-12-07: https://www.postgresql.org/docs/current/queries-with.html
