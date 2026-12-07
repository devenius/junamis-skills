# Pools, queries, pagination and tenancy

## When to load this reference

Load when connections are exhausted, requests wait on pool acquisition, a page issues too many queries, pagination duplicates rows, tenant or soft-delete filters are inconsistent, or reads are routed to a replica.

## 1. Size the pool as a shared budget

```
(replicas × pool_max)
+ worker replicas × worker pool_max
+ migration and admin clients
+ pooler reserve
< database max_connections
```

Example: 40 app replicas × 10 connections = 400, plus 8 workers × 5 = 40, plus one migration client and a 20-connection reserve. The database must allow more than 461 connections, or the pool must shrink. A pooler changes the arithmetic but does not remove it: the pooler's own server-side limit still applies.

| Stack | Knob | Default or caution |
|---|---|---|
| node-postgres | `max`, `idleTimeoutMillis`, `connectionTimeoutMillis`, `maxLifetimeSeconds` | `max` 10, idle 10 s, acquire timeout 0 (wait forever) in current `pg` source; verify the installed version |
| TypeORM (Postgres) | `poolSize`, plus driver options under `extra` | `poolSize` is a TypeORM option; extra is passed to the driver |
| Prisma 7 + `@prisma/adapter-pg` | `max`, `connectionTimeoutMillis`, `idleTimeoutMillis` on the adapter | v7 docs list max 10, acquire 0, idle 10 s for the pg adapter; v6 URL parameters no longer apply |
| Drizzle + node-postgres | `pg.Pool` options passed as `connection` | One module-owned pool; `autoCloseConnection` closes it |
| Mongoose | `maxPoolSize`, `minPoolSize`, `serverSelectionTimeoutMS` | Connection options, not query options; verify the installed driver |
| MikroORM | `pool: { min, max, acquireTimeoutMillis, idleTimeoutMillis }` | Verify the installed driver and major |
| Sequelize | `pool: { max, min, acquire, idle }` | `acquire` is an acquire timeout in milliseconds |

Do not set `max` to the number of Node.js requests or event-loop tasks. The database, not the app, is the scarce resource. If a pooler is in transaction mode, verify prepared statements, session state and advisory locks through the real topology.

## 2. Set timeouts at every layer

| Timeout | Purpose | Failure without it |
|---|---|---|
| Connect | Reach the database host | A dead host stalls startup or request |
| Acquire | Wait for a free pool connection | Requests queue until the client or proxy gives up |
| Statement | Bound one query | A bad plan holds a connection indefinitely |
| Lock | Bound lock wait | A migration or hot row stalls unrelated work |
| Idle in transaction | Kill abandoned open transactions | Locks and snapshots accumulate |
| Transaction total | Bound the whole unit of work | A slow provider call inside the transaction blocks the pool |

The acquire timeout should be shorter than the request deadline. The statement and lock timeouts should be shorter than the remaining request budget. Record the exact option names for the installed driver; they differ between `pg`, Prisma adapters, TypeORM `extra` and poolers.

## 3. Observe pool health

- Active, idle and waiting counts, plus acquire wait time. A fast query behind a long wait is still a slow request.
- Connection churn and errors: refused, terminated, timeout, authentication.
- Transaction duration and open idle-in-transaction sessions.
- Database-side sessions per application user, compared with the budget.
- Slow-query logs without bind parameters or personal data.

`pg` exposes pool events such as `connect`, `acquire`, `remove` and `error`; wrap acquisition to record wait time. Do not log the connection string. If the project uses a pooler, collect its pool metrics too, because the application pool is only one layer.

## 4. Remove N+1 queries

| Symptom | Likely cause | Fix |
|---|---|---|
| One query per row on a list page | Lazy relation touched during mapping | Select the relation in the main query, join, or batch by key |
| Query count grows with page size | Missing `include`/`with`/`populate`/`relations` | Load the relation explicitly for the DTO |
| Serialization triggers queries | Entity leaves the repository and lazy-loads in the controller | Map to a DTO inside the repository |
| Duplicate parent rows | Join without distinct or batching | Use a two-query batch or deduplicate by parent key |
| Hidden per-row lookup | A mapper calls a repository per item | Move to a batched lookup and map in memory |

Verify with query logging, a trace span count, or a test that asserts the number of statements for a fixed page. Do not add a per-request cache as the primary fix; it hides the shape and breaks under writes.

## 5. Pagination

| Mode | Use when | Rule |
|---|---|---|
| Offset/limit | Small, stable result sets, admin tables with page numbers | Always add a deterministic tiebreaker; deep offsets get slower |
| Cursor/keyset | Large or changing sets, infinite scroll, feeds | Encode the last sort key and id; order by the same key |
| Snapshot | A report must see one consistent view | Use a read-only transaction; do not page across commits |

A count query can cost as much as the page. Make total counts optional, cache them with a stated staleness bound, or return "has more" instead. Never paginate by a non-unique column alone; rows with equal values can repeat or disappear.

## 6. Tenant and soft-delete filters

Tenant isolation is a correctness and security property, not a query convention.

- Put the tenant predicate in the repository function that returns the row, not only in the controller or a helper the caller must remember.
- Prefer a single scoped repository or query builder that injects the tenant. If the project uses database row-level security, keep the application predicate as defense in depth and test both.
- Derive the tenant from the authenticated principal, never from a request body, query string or client-supplied header.
- Include the tenant in uniqueness checks. A global unique email can leak or block another tenant.
- Decide explicitly whether soft-deleted rows participate in uniqueness, ownership and balance checks. Usually they must not, but a partial unique index may be required.
- Test the bypass: call the repository with another tenant's ID and assert not-found or denied, and assert that a new method cannot compile or run without the scope.

Prisma client extensions, TypeORM subscribers, Drizzle query builders and Mongoose middleware can help enforce scope, but each has version-specific behavior. Verify that the mechanism applies to every operation, including raw queries, bulk updates and `upsert`.

## 7. Read replicas

| Read | Route | Reason |
|---|---|---|
| Immediately after the caller's write | Primary or sticky session | Replication lag can hide the write |
| Authorization, ownership or balance check | Primary | A stale replica can grant or deny incorrectly |
| Dashboard tolerant of seconds of lag | Replica with a recorded lag budget | Offloads the primary |
| Read inside an open write transaction | Same handle and connection | A second connection cannot see uncommitted state |

Implement routing in one connection selector, not in every repository function. Record the lag budget and the fallback when a replica is unavailable. Do not route a security decision to a lagging replica.

## 8. Completion checklist

- Pool math written down with replicas, workers, migrations and pooler.
- Acquire, statement, lock and idle-in-transaction timeouts set and below the request deadline.
- Pool wait, active/idle, transaction duration and slow queries observable.
- A fixed list page issues a bounded number of queries, verified by a test or trace.
- Pagination has a stable key and a bounded page size.
- Tenant and soft-delete predicates are centralized and tested with a foreign tenant.
- Read-after-write uses the primary or a verified sticky path.
- Connection strings, bind parameters and personal data are absent from logs.

## Sources

- node-postgres, *Pool* (accessed 2026-12-07): https://node-postgres.com/apis/pool
- Prisma, *Connection pool* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- TypeORM, *DataSource options* — `poolSize` and `extra` (accessed 2026-12-07): https://typeorm.io/docs/data-source/data-source-options
- NestJS, *TypeORM* (accessed 2026-12-07): https://docs.nestjs.com/data/typeorm
- NestJS, *Drizzle* (accessed 2026-12-07): https://docs.nestjs.com/data/drizzle
- NestJS, *MongoDB* (accessed 2026-12-07): https://docs.nestjs.com/data/mongodb
- MikroORM, *Configuration* (accessed 2026-12-07): https://mikro-orm.io/docs/configuration
- Sequelize, *Connection pool* (accessed 2026-12-07): https://sequelize.org/docs/v6/other-topics/connection-pool/
- PgBouncer, *Features* (accessed 2026-12-07): https://www.pgbouncer.org/features.html
- PostgreSQL 19, *Monitoring database activity* (released 2026-11-19; accessed 2026-12-07): https://www.postgresql.org/docs/current/monitoring.html
