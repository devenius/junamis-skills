# Query transparency: emitted SQL, logging, prepared statements and plans

## When to load this reference

Load when you need to prove what Drizzle actually sends: capturing `.toSQL()`, wiring a logger, using prepared statements or placeholders, counting queries, or moving from emitted SQL to `EXPLAIN`.

## What `.toSQL()` gives you

Most Drizzle query builders expose `.toSQL()`, which returns the compiled SQL and the parameter array for the dialect. It is the primary evidence that a typed query is shaped as intended.

```ts
const query = db
  .select({ id: orders.id, total: orders.total })
  .from(orders)
  .where(eq(orders.tenantId, tenantId))
  .orderBy(desc(orders.createdAt))
  .limit(20);

const { sql, params } = query.toSQL();
// PostgreSQL example shape:
// sql:    select "id", "total" from "orders" where "tenant_id" = $1
//         order by "created_at" desc limit $2
// params: [ tenantId, 20 ]
```

Read for:

- the actual tables and join type (an accidental cross join appears as `from a, b` or a missing `on`);
- projection (`select *` versus named columns);
- predicates and parameter count; a missing tenant predicate is visible here;
- ordering and limit; an unbounded list has no `limit`;
- dialect quoting and placeholder style (`$1` for Postgres, `?` for MySQL/SQLite).

What it does **not** prove:

- the execution plan or index usage;
- the result cardinality;
- that runtime values are safe (parameters are bound, but identifiers built with `sql.raw()` are not);
- that a relational query uses one database round trip in every version.

For a prepared query, inspect the prepared statement's SQL separately; `.toSQL()` on the builder shows the un-prepared shape. On some drivers, `.prepare(name)` changes how the query is sent, not the SQL text.

## Logging

Drizzle accepts a logger at construction:

```ts
const db = drizzle({
  client: pool,
  schema,
  logger: true, // development only
});
```

For structured logging, pass an object with `logQuery`:

```ts
const db = drizzle({
  client: pool,
  schema,
  logger: {
    logQuery(query, params) {
      const start = performance.now();
      logger.debug({ query, paramCount: params.length }, "drizzle query");
      // Prefer timing in a driver hook or wrapper; do not log parameter values wholesale.
    },
  },
});
```

Rules:

- Never enable verbose logging in production without redaction. Parameters can contain emails, tokens or personal data.
- Log query text, duration, row count and a correlation id. Do not log full result rows.
- A logger is not a metrics system. Export latency and error counters to the observability stack.
- Development reload can create multiple clients and duplicate logs. One client per process is still the rule.

## Prepared statements and placeholders

Prepared statements amortize SQL parsing and planning across repeated executions of the same shape. They are useful for hot, stable queries, not for every query.

```ts
const byEmail = db
  .select({ id: users.id, email: users.email })
  .from(users)
  .where(eq(users.email, sql.placeholder("email")))
  .prepare("users_by_email");

const rows = await byEmail.execute({ email: "a@example.com" });
```

Notes:

- `sql.placeholder("name")` creates a named parameter supplied at `execute`; it is not string interpolation.
- A prepared statement is tied to a connection/session in some drivers. Transaction poolers in transaction mode can break session-scoped prepared statements; verify the pooler mode.
- 0.45.4 fixed `postgres-js` not using prepared queries on explicit `.prepare(name)`; older 0.45.x may silently send an unprepared query. Do not infer prepared behavior from code alone.
- Prepared statements can cache a plan that is wrong for a different parameter distribution. Monitor plan regression when data skew is large.

## Counting queries

Query count is the only honest check for N+1 and relational-query cost.

```ts
let count = 0;
const db = drizzle({
  client: pool,
  schema,
  logger: { logQuery: () => { count += 1; } },
});

await loadOrderPage(db, tenantId);
assert.equal(count, 2); // expected shape for this endpoint
```

Wrap the counter in a test helper and assert per endpoint. Counts should not grow with page size. For a relational query, assert the count for the installed version's strategy; do not assume "one query" because a blog post says so.

## From SQL to plan

1. Capture `.toSQL()` and confirm the predicate/join shape.
2. Run the same SQL with representative parameters in `psql`/the provider console.
3. Use `EXPLAIN (FORMAT JSON)` first. It does not execute the statement.
4. Use `EXPLAIN ANALYZE` only with approval and on a safe environment; it executes writes and can be expensive on large tables.
5. Compare estimated versus actual rows, scan type, join algorithm, sort spill and buffers.
6. If the plan is wrong, fix the index or query shape through `drizzle-schema`/`drizzle-queries`; caching a bad query hides the cause.

```sql
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT id, total FROM orders
WHERE tenant_id = $1
ORDER BY created_at DESC
LIMIT 20;
```

Plan review is engine-specific. Postgres plan nodes, index selectivity, statistics and lock behavior belong to `postgresql-queries`; this reference only connects Drizzle output to that evidence.

## Instrumentation checklist

- [ ] `.toSQL()` captured for the changed query.
- [ ] Parameter count and types match the predicate.
- [ ] No `select *` on a response path; no unbounded list.
- [ ] Query count asserted and independent of page size.
- [ ] `EXPLAIN` captured for performance claims; `ANALYZE` used only with approval.
- [ ] Prepared statement tested through the real pooler/mode.
- [ ] Logger redacts values and is disabled or sampled in production.

## Sources

- Drizzle query performance and prepared statements, accessed 2026-12-07: https://orm.drizzle.team/docs/perf-queries
- Drizzle select and query builder documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/select
- Drizzle `sql` operator documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/sql
- Drizzle release 0.45.4 (postgres-js prepared query fix), published 2026-10-08: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- PostgreSQL `EXPLAIN` documentation, accessed 2026-12-07: https://www.postgresql.org/docs/current/sql-explain.html
- PgBouncer pooling modes and prepared statements, accessed 2026-12-07: https://www.pgbouncer.org/features.html
