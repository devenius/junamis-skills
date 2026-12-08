# Queries and performance

## Measure first

```csharp
var query = context.Orders
    .Where(o => o.TenantId == tenantId)
    .OrderBy(o => o.CreatedAt)
    .Take(50);

logger.LogInformation("{Sql}", query.ToQueryString());
```

Capture the database plan as well (`EXPLAIN (ANALYZE, BUFFERS) <sql>` on PostgreSQL, actual execution plan on SQL Server, `EXPLAIN QUERY PLAN` on SQLite). Record rows, loops, shared buffers, timing and the number of round trips before changing code.

## Common causes

| Symptom | Likely cause | Detection | Fix |
|---|---|---|---|
| One query per row | Lazy loading or a query inside a loop | Statement log / mini-profiler | Projection or eager loading; assert query count in a test |
| Huge row count, memory spike | Multiple collection `Include` in one query | `ToQueryString`, result count versus entity count | `AsSplitQuery` or projection |
| Slow list endpoint | Missing composite index or over-fetching | Plan shows seq scan / sort / many columns | Index matching filter and order; project only needed columns |
| High CPU per request | Tracking entities that are only read | `ChangeTracker` count; benchmark | `AsNoTracking` / `AsNoTrackingWithIdentityResolution` |
| Slow deep pages | `Skip`/`Take` with large offsets | Plan shows large offset scan | Keyset pagination on a stable ordered key |
| Repeated identical queries | Recompilation per call | Logs, profiling | Compiled query for a hot path |
| Client evaluation | Unsupported expression | Warning or slow post-processing | Rewrite to a translatable expression or project first |

## Projection

Load only what the endpoint returns:

```csharp
var items = await context.Orders
    .AsNoTracking()
    .Where(o => o.TenantId == tenantId)
    .OrderByDescending(o => o.CreatedAt)
    .Select(o => new OrderSummary(o.Id, o.Number, o.Total))
    .Take(50)
    .ToListAsync(cancellationToken);
```

Projection avoids tracking, reduces columns and prevents accidental serialization of navigation cycles. Keep the DTO and the query together; a renamed property should fail compilation.

## Pagination

Offset pagination is simple but degrades with depth and can duplicate rows when data changes. Keyset (seek) pagination:

```csharp
var page = await context.Orders
    .Where(o => o.TenantId == tenantId &&
                (o.CreatedAt, o.Id) < (cursor.CreatedAt, cursor.Id))
    .OrderByDescending(o => o.CreatedAt).ThenByDescending(o => o.Id)
    .Take(50)
    .ToListAsync(cancellationToken);
```

Tuple comparison translation is provider-dependent; verify the generated SQL.

## Split versus single query

- Single query: one round trip, but duplicates parent columns per child row.
- `AsSplitQuery`: several round trips, buffered results, no duplication.
- Set a global default only with a reason; override per query.
- Transactional consistency across split queries is not guaranteed unless the provider buffers under the configured isolation.

## Streaming and buffering

`ToListAsync` buffers; `AsAsyncEnumerable` streams. Use streaming for large exports, not for data that must be materialised or updated. A retrying execution strategy buffers internally, so a stream can still consume memory.

## Async and cancellation

Use `ToListAsync`, `FirstOrDefaultAsync`, `SaveChangesAsync`, `ExecuteUpdateAsync`. Pass the request `CancellationToken`. Mixing sync and async in one app risks thread-pool starvation.

## Raw SQL

```csharp
var orders = await context.Orders
    .FromSqlInterpolated($"SELECT * FROM Orders WHERE TenantId = {tenantId}")
    .AsNoTracking()
    .ToListAsync(cancellationToken);
```

- Interpolation composes parameters safely; `FromSqlRaw` with concatenated input does not.
- `ExecuteSqlInterpolatedAsync` for non-query commands.
- Raw SQL bypasses query filters; apply tenant predicates yourself.
- Prefer a view or table-valued function over scattered raw SQL when it is reused.

## Evidence to keep

Before/after SQL, plan, timing, row counts and round trips. "Should be faster" is not evidence.
