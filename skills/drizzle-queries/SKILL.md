---
name: drizzle-queries
description: "Use when writing, reviewing or debugging Drizzle data access: select projections, joins, aliases, subqueries, CTEs, relational queries, pagination, inserts/upserts, raw sql templates, transactions, connection pooling, or reading .toSQL() and EXPLAIN output. Owns the Drizzle query API and its dialect/driver limits, not schema definition or migration history."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: drizzle
  category: data-persistence
  kind: capability
---

# Drizzle queries

## Purpose and activation

Own query construction and execution: what Drizzle sends, how many times, on which connection, and inside which transaction. The goal is SQL-shaped code with explicit projection, bounded result sets, deliberate joins and a transaction boundary that matches the invariant.

Drizzle is transparent, not automatic. It will faithfully emit a cross join, a full scan, an N+1 pattern or an unbounded list. The query layer must make those choices visible and test them.

Activate when:

- writing or reviewing selects, joins, aliases, subqueries, CTEs, relational queries or pagination;
- diagnosing N+1, over-fetching, duplicate rows, slow plans or pool exhaustion;
- choosing a transaction boundary, handling a driver without interactive transactions, or adding raw `sql`;
- inspecting `.toSQL()`, query counts or `EXPLAIN` output.

## When not to use

- Missing index, wrong column type or bad relation metadata: start with `drizzle-schema`.
- Generating or applying migrations: `drizzle-migrations`.
- Generic SQL semantics with no Drizzle API: `postgresql-queries` or `database`.
- Repository, DTO or unit-of-work placement: `backend-data-access`; NestJS provider/pool wiring: `nestjs-persistence`.
- HTTP pagination contract, response shape or request validation: `api-design-rest`, `backend` or `backend-validation`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | `drizzle-orm`, driver package, engine/server version. |
| Dialect | Imported core and `dialect` in `drizzle.config.*`. |
| Driver and runtime | `pg`, `postgres`, `neon-http`, `neon-serverless`, `mysql2`, `planetscale-serverless`, `better-sqlite3`, `libsql`, `d1`, Bun SQL; long-lived, serverless or edge. |
| Transaction support | Interactive `db.transaction`, savepoints, batch-only, or none. Read the driver docs, not the ORM docs alone. |
| Pool | Where the client/pool is created, max size, timeouts, pooler mode, shutdown. |
| Schema | Relations, FK indexes, filter/sort indexes, tenant and soft-delete columns. |
| Contracts | Page size limits, cursor/offset choice, stable ordering, total-count requirement, engine version for plan review. |

```bash
node -p "require('drizzle-orm/package.json').version"
rg -n "from \"drizzle-orm/|drizzle\\(|new Pool|postgres\\(" src
rg -n "db\\.transaction|db\\.query|sql\\.raw|\\.prepare\\(|\\.toSQL\\(" src
```

If the driver cannot run the transaction the design needs, stop before writing queries around it. A retry loop over separate HTTP statements is not atomic.

## Workflow

1. **Read the schema and indexes.** Identify rows, keys, relations and filters. Route a missing index/relation to `drizzle-schema`.
2. **Choose the API and project.** Core select/join for explicit control; relational queries for nested shapes with a known query-count budget; raw `sql` only when needed. Filter/join/aggregate/order/limit in the database.
3. **Inspect the SQL, then the plan.** Capture `.toSQL()`, check joins/predicates/limits, then run `EXPLAIN` on representative data.
4. **Bound, paginate and place the transaction.** `limit`, stable order, unique tiebreaker; one short transaction per invariant with deliberate isolation and retry.
5. **Verify.** Test correctness, pagination edges, conflict behavior, rollback and pool behavior; assert query counts for list endpoints.

## Query shapes

### Select and join

```ts
const page = await db.select({
  id: orders.id,
  total: orders.total,
  customerName: customers.name,
}).from(orders)
  .innerJoin(customers, eq(customers.id, orders.customerId))
  .where(and(eq(orders.tenantId, tenantId), gte(orders.createdAt, since)))
  .orderBy(desc(orders.createdAt), desc(orders.id))
  .limit(20);
```

- `select({...})` is the projection; `select()` returns every column and leaks new fields.
- A one-to-many join multiplies parents. Aggregate, use `distinct`, or issue a second bounded query; do not dedupe in JavaScript by accident.
- `and`/`or`/`not` compose predicates; a missing predicate is a full-table operation. `alias()` is required for self-joins and repeated tables.

### Relational queries

```ts
const users = await db.query.users.findMany({
  columns: { id: true, email: true },
  with: { memberships: { columns: { tenantId: true, role: true } } },
  where: (users, { eq }) => eq(users.active, true),
  limit: 50,
});
```

- 0.45.x uses callback filters and requires `schema` on the client. The 1.0 RC uses object filters and `defineRelations`; do not mix.
- Query count depends on version and shape. 0.45.x relational queries compile to one SQL statement with correlated subqueries/lateral joins; v1 changes the generated strategy. Large nested payloads can still be expensive, so inspect the SQL, limit child rows and measure.
- Prefer the core builder for aggregation, window functions, complex CTEs or precise column control.

### CTEs, subqueries and writes

```ts
const recent = db.$with("recent").as(
  db.select({ id: orders.id }).from(orders).where(gte(orders.createdAt, cutoff)),
);
await db.with(recent).select({ id: orders.id }).from(orders)
  .innerJoin(recent, eq(recent.id, orders.id));

await db.insert(users).values({ email, tenantId })
  .onConflictDoUpdate({ target: [users.tenantId, users.email], set: { updatedAt: sql`now()` } })
  .returning({ id: users.id });
```

`returning()` is PostgreSQL/SQLite behavior; MySQL does not support it. `onConflictDoUpdate` needs a real unique target; an untargeted clause can mask unrelated constraint errors.

### Pagination

Use a keyset predicate on `(createdAt, id)` with `limit(pageSize + 1)`. Offset pagination is simple but costs more at depth and duplicates/skips rows under writes. Always order by a unique key or pair; do not run `count(*)` on every request unless the contract needs a total.

### Raw SQL

```ts
await db.select().from(users).where(sql`${users.email} = ${email}`);
await db.execute(sql`select count(*) from orders where tenant_id = ${tenantId}`);
```

`${value}` is a bound parameter. `sql.raw(text)` inserts text verbatim: never put user input there, and allowlist dynamic identifiers. `sql.join` composes fragments; `sql.placeholder("name")` creates a named parameter. `sql.identifier()`/`sql.as()` escaping was fixed in `0.45.2`; older 0.45.x is unsafe.

### Transactions

```ts
await db.transaction(async (tx) => {
  const [account] = await tx.select({ balance: accounts.balance })
    .from(accounts).where(eq(accounts.id, id)).for("update");
  if (account.balance < amount) throw new InsufficientFunds();
  await tx.update(accounts).set({ balance: sql`${accounts.balance} - ${amount}` })
    .where(eq(accounts.id, id));
  await tx.insert(ledger).values({ accountId: id, amount: -amount });
}, { isolationLevel: "read committed" });
```

Throwing rolls back; returning commits. Keep network calls and queue publishes outside the transaction. Nested `tx.transaction` uses savepoints where supported; do not assume independent transactions. `for("update")` is dialect-dependent. Retry only known serialization/deadlock errors, with a bounded policy.

Size the pool from `instances × pool size + workers + migration clients + pooler reserve`; close owned pools on shutdown. A pool per request is an outage waiting for load.

## Correctness, security, performance and operability

### Correctness

- Every list has a stable order and a bound; every write has a predicate.
- One transaction owner per invariant; all participating statements use the same `tx`.
- A join that changes cardinality is deliberate; duplicate parents are handled explicitly.
- Driver capability is checked, not assumed: transactions, `returning()`, `for update`, full joins, prepared statements; result mapping happens at the boundary.

### Security

- Use bound parameters for values; allowlist identifiers. Never concatenate untrusted input into `sql.raw`.
- Add tenant/owner predicates inside the query; Drizzle does not apply RLS. Project only response fields.
- Do not log parameters containing secrets. Treat `EXPLAIN ANALYZE` as an executing statement; get approval and avoid production writes.

### Performance

- Measure with `.toSQL()` + `EXPLAIN`; do not add caching to hide a bad plan.
- Select only needed columns; avoid N+1 and per-row lookups.
- Index filters, joins and sort paths; confirm the plan uses them. Prepared statements help repeated hot queries, not missing indexes.
- Bound concurrency: a transaction holds a connection for its whole duration.

### Operability

- Set connect, statement, lock and idle-in-transaction timeouts; log query text (redacted), duration, row count and correlation id.
- Close owned pools on shutdown; record pooler mode, replica lag, cold starts and driver version as tested or untested.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| N+1 | Query count grows with page size | Batch with `inArray`, join/aggregate, or one relational query; assert count |
| Duplicate parents | One-to-many join multiplies rows | Aggregate/`distinct` or split into bounded queries; test with two children |
| Unbounded read | Memory/latency grows with table size | Add projection, predicate, order and `limit` |
| Missing predicate | Update/delete affects all rows | Require a predicate; test in a transaction and roll back |
| Transaction unavailable | Driver error or no `db.transaction` | Use `batch`/single statement or a TCP/WebSocket driver |
| Raw injection | Syntax error or hostile input changes the query | Bound parameters/allowlist; add a hostile-input test |
| Pool leak | Connections rise per request/reload | One client per process; checkout timeout; close on shutdown |

Capture `.toSQL()`, the driver error and query count; reduce concurrency if the pool is exhausted; fix the query shape or driver choice before adding infrastructure. Report `blocked` if the driver/version cannot be established.

## Verification and completion criteria

- [ ] `.toSQL()` captured; projection, joins, predicates and limit are intentional.
- [ ] Parameter binding verified; no `sql.raw` with untrusted input.
- [ ] `EXPLAIN` captured for performance claims; `ANALYZE` only with approval.
- [ ] Query count asserted and independent of page size.
- [ ] Pagination tested at first/last/empty boundaries with a stable order.
- [ ] Transaction test proves commit and rollback; pool behavior observed and shutdown closes the client; driver limitations stated.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `drizzle` | Version, dialect, driver or child selection is unclear | Family context |
| `drizzle-schema` | A query needs an index, relation or type change | Schema and DDL |
| `drizzle-migrations` | The fix requires applied DDL | Migration lifecycle |
| `postgresql-queries` | Postgres plans, statistics, sargability or locking need depth | Engine query semantics |
| `backend-data-access` | Repository/DTO/transaction placement is the question | Persistence seam |
| `observability` (planned) | Latency/error instrumentation is the deliverable | Telemetry |

## External recommendations

None specific. The parent's `supabase-postgres` recommendation applies only to Supabase/Postgres performance or platform work; it is optional, never bundled, and does not replace measured plan review.

## Sources

- Drizzle select, join and relational query documentation, accessed 2026-12-07: https://orm.drizzle.team/docs/select
- Drizzle joins and aliases, accessed 2026-12-07: https://orm.drizzle.team/docs/joins
- Drizzle `sql` operator, accessed 2026-12-07: https://orm.drizzle.team/docs/sql
- Drizzle transactions, accessed 2026-12-07: https://orm.drizzle.team/docs/transactions
- Drizzle query performance and prepared statements, accessed 2026-12-07: https://orm.drizzle.team/docs/perf-queries
- Drizzle release 0.45.4 (postgres-js prepared query fix), published 2026-10-08: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
- Drizzle release 0.45.2 (identifier escaping fix), published 2026-03-27: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.2
- PostgreSQL `EXPLAIN`, accessed 2026-12-07: https://www.postgresql.org/docs/current/sql-explain.html

## Reference map

| File | Load when |
|---|---|
| [Query patterns](references/query-patterns.md) | Choosing select/join/relational/CTE/pagination shapes with query-count expectations |
| [Transactions and drivers](references/transactions-and-drivers.md) | Picking a transaction boundary, isolation, retry and driver capability |
| [Raw SQL and safety](references/raw-sql-and-safety.md) | Using `sql` templates, placeholders, identifiers and injection tests |
| [Pooling and plans](references/pooling-and-plans.md) | Sizing pools, lifecycle, `.toSQL()`, logging and `EXPLAIN` workflow |
| [Sources and version notes](references/sources.md) | Confirming a query API or driver claim against the installed version |
