# Pooling, lifecycle and query plans

## When to load this reference

Load when sizing or debugging connections, wiring a pool for a runtime, shutting down, or turning emitted SQL into plan evidence. It connects Drizzle's query/client lifecycle to the database's actual connection and optimizer behavior.

## Pool lifecycle by runtime

| Runtime | Safe default | Avoid |
|---|---|---|
| Long-lived Node server/container | One pool per process, module-scoped, bounded | A new pool per request or per repository |
| Serverless function | Small per-instance pool plus an external pooler where available | Assuming one warm instance or an unlimited connection budget |
| Edge runtime | HTTP data API/driver | A TCP driver that needs a long-lived socket |
| CLI/migration job | Short-lived client, explicit close | Leaving the process without draining |
| Tests | One pool per suite, isolated schema/transaction | Shared database with unordered tests |
| Embedded (PGlite/SQLite) | One connection per process/file | Multiple writers to the same SQLite file |

```ts
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 30_000,
  statement_timeout: 10_000, // server-side where supported
});
export const db = drizzle({ client: pool, schema });
```

Use the installed driver's option names. `pg` uses `max`/`connectionTimeoutMillis`/`idleTimeoutMillis`; `postgres.js` uses `max`/`connect_timeout`/`idle_timeout`; serverless drivers may expose no pool at all.

## Budget math

```text
sum(instances × pool size)
+ workers
+ migration/admin clients
+ pooler reserve
< database connection limit
```

- Include autoscaling maximums, not the current replica count.
- A transaction pins one connection until commit/rollback; long transactions reduce effective concurrency.
- A pooler adds a second limit. Size the application pool and the pooler together; do not multiply them blindly.
- Leave headroom for failover, restore, monitoring and ad-hoc access.
- Measure `active`, `idle`, `waiting` and wait time under load; a pool that never waits may still be too large for the database.

## Timeouts and failure behavior

- **Connect timeout:** fail fast when the database is unreachable.
- **Statement timeout:** bound a runaway query; set it at the role/session level if the driver lacks an option.
- **Lock timeout / idle-in-transaction timeout:** prevent one transaction from blocking the system.
- **Acquire timeout:** bound how long a request waits for a connection; otherwise latency becomes an outage.
- **Shutdown:** stop accepting work, drain in-flight requests, close the pool, and verify the platform's termination grace period.

```ts
process.on("SIGTERM", async () => {
  server.close();
  await pool.end();
});
```

Do not close the pool on every request, and do not create a pool in a module that is re-imported during development without accounting for duplicates.

## Poolers and prepared statements

- Session pooling preserves session state and prepared statements; transaction pooling does not guarantee either across checkouts.
- Statement pooling is the most restrictive; session-level features and multi-statement transactions may fail.
- If a prepared statement works locally but fails through the pooler, test the pooler mode before changing the ORM code.
- PostgreSQL prepared statements are session-scoped. With transaction pooling, use unnamed/simple execution or a pooler mode that supports prepared statements.
- Serverless HTTP drivers may not keep a session at all; do not rely on `SET`, temporary tables or advisory locks across requests.

## Query transparency

```ts
const query = db.select({ id: users.id, email: users.email })
  .from(users)
  .where(eq(users.tenantId, tenantId))
  .limit(20);

const { sql, params } = query.toSQL();
```

Check:

- projection: `select *` or named columns;
- joins and `on` predicates; a missing predicate is a cross join;
- filters and parameter count; a missing tenant predicate is visible;
- `order by` and `limit`; no limit means an unbounded result;
- dialect placeholder style (`$1` for Postgres, `?` for MySQL/SQLite).

`toSQL()` does not show the execution plan, row estimates, locks or runtime parameter distribution. It also does not prove a prepared statement is reused.

## Logging

```ts
const db = drizzle({
  client: pool,
  schema,
  logger: {
    logQuery(query, params) {
      logger.debug({ query, paramCount: params.length }, "drizzle query");
    },
  },
});
```

- Enable verbose logging only in development or with redaction.
- Log duration and row count through a wrapper or driver hook; Drizzle's logger gives you the SQL and parameters.
- Correlate with request/job id so a slow query can be traced to a path.
- Never log credentials, tokens or full personal data.

## Prepared statements

```ts
const byEmail = db.select({ id: users.id }).from(users)
  .where(eq(users.email, sql.placeholder("email")))
  .prepare("users_by_email");

const rows = await byEmail.execute({ email });
```

- Prepares the SQL shape once; parameters are supplied per execution.
- Tied to a session on some drivers; pooler compatibility matters.
- 0.45.4 fixed `postgres-js` not using prepared queries on explicit `.prepare(name)`; earlier versions may silently execute unprepared.
- A prepared plan can be wrong for skewed parameters; monitor and re-plan if needed.
- Do not prepare every query; measure parse/plan overhead first.

## From SQL to plan

1. Capture the exact SQL and parameters from `.toSQL()`.
2. Run it in the database console with representative values.
3. `EXPLAIN (FORMAT JSON)` first; it does not execute the statement.
4. `EXPLAIN (ANALYZE, BUFFERS)` only with approval and on a safe environment; it executes writes.
5. Inspect scan type, join algorithm, estimated vs actual rows, sort/hash spills, buffers and loops.
6. If estimates are wrong, check statistics and data distribution before adding an index.
7. If the index is not used, check sargability (function on the column, type mismatch, leading wildcard), column order and selectivity.
8. Record the before/after plan; do not claim an improvement from intuition.

```sql
EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT id, email FROM users
WHERE tenant_id = $1
ORDER BY created_at DESC
LIMIT 20;
```

## Query-count and latency evidence

- Wrap tests with a logger that increments a counter; assert endpoint counts.
- Record p50/p95 latency and rows returned for the changed path.
- Distinguish pool wait from query execution time.
- Test under concurrency; a single-request benchmark hides pool and lock behavior.
- If the plan is good but latency is high, check network round trips, serialization and N+1 before adding cache.

## Sources

- Drizzle query performance and prepared statements, accessed 2026-12-07: https://orm.drizzle.team/docs/perf-queries
- Drizzle serverless guidance, accessed 2026-12-07: https://orm.drizzle.team/docs/perf-serverless
- node-postgres pool API, accessed 2026-12-07: https://node-postgres.com/apis/pool
- postgres.js connection options, accessed 2026-12-07: https://github.com/porsager/postgres
- PgBouncer features and pooling modes, accessed 2026-12-07: https://www.pgbouncer.org/features.html
- PostgreSQL `EXPLAIN`, accessed 2026-12-07: https://www.postgresql.org/docs/current/sql-explain.html
- PostgreSQL runtime configuration (timeouts), accessed 2026-12-07: https://www.postgresql.org/docs/current/runtime-config-client.html
- Drizzle release 0.45.4 (postgres-js prepared query fix), published 2026-10-08: https://github.com/drizzle-team/drizzle-orm/releases/tag/0.45.4
