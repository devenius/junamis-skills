# When Redis OM is the right layer

## When to load this reference

Load when the task is "should this be an OM at all?" or when a working OM feature is being stretched beyond what the mapper can express. The decision is about the layer, not the library version.

## The four layers

| Layer | What it owns | Good fit | Bad fit |
|---|---|---|---|
| Plain client (`redis`, ioredis, redis-py, StackExchange.Redis, Spring Data Redis) | Connection, serialization you write, commands | Key/value, cache, streams, queues, pub/sub, counters, locks | Repeated hand-written index and entity boilerplate across many models |
| Redis OM | Object mapping, index declaration, repository/fluent query | Entity-shaped CRUD with a stable schema and indexed filters | One-off queries, advanced aggregation, cross-key invariants, operations |
| Lua script or Function | Atomic server-side logic | Multi-key invariants, conditional writes, rate limiters, compare-and-set | Anything that needs external I/O, long-running work or easy debugging |
| Raw `FT.*`, JSON and admin commands | Full Query Engine, index tuning, ops | Aggregation, dialect-sensitive queries, index aliases/rebuild, diagnostics | Everyday entity CRUD where a mapper already works |

Redis OM does not replace the client underneath it. In every implementation you can still reach the client, and you often must.

## Decision procedure

1. **Is the access path an exact primary-key lookup?** Use the client or the OM's key lookup; a search index adds nothing.
2. **Is the data entity-shaped with several filterable fields?** An OM pays for itself.
3. **Is the schema unstable or deeply nested?** Prefer JSON storage and check that the implementation supports the shape; otherwise stay with a client plus explicit JSON commands.
4. **Does the operation need atomicity across keys?** Move that operation to a Function or Lua; keep the OM for the surrounding CRUD.
5. **Is the query beyond the fluent API (aggregation, vector parameters, dialect, index hints)?** Use the raw escape hatch, or `redis-search`, rather than contorting the model.
6. **Is this an index or server operations task?** Use `FT.INFO`/`FT.CREATE` directly and `redis-operations`; the OM is not an ops tool.
7. **Does the chosen implementation actually support the need?** Node OM is stale; .NET migration support is limited; Python is richest. If not, use the client plus explicit commands.

## Signals that the abstraction is leaking

- You are naming index fields by hand because the annotation cannot express the type.
- You drop to raw commands for most reads.
- A model change silently does not change the index.
- You fight serialization of nested or polymorphic data.
- Pagination or aggregation requires bypassing the repository.
- You are writing your own migration because the library has none.

When two or more signals persist, keep the OM for writes and simple reads, or step down to the client plus `redis-search`. Do not maintain a half-OM.

## Anti-patterns

- Using an OM as a cache client and expecting eviction to be safe.
- Treating a repository loop as a join; it is N+1 round trips.
- Putting secrets or large blobs in mapped documents.
- Using an OM index as the only record of a schema, with no migration history.
- Choosing Node OM for a new project without testing it against a current node-redis and Redis 8.
- Reaching for Lua when a single `MULTI`/transaction or an idempotent retry would do.

## Reporting the decision

State the layer chosen, the reason, the implementation and version, what stays in the OM, what moves to the client/Function/raw commands, and what was not verified. A decision without a version is not a decision.
