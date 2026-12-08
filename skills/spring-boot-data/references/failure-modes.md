# Failure modes: persistence

## When to load this reference

Load when a Spring Boot persistence symptom needs a cause, a detection method and a safe recovery path.

| Failure | Detection | Recovery |
|---|---|---|
| Self-invocation bypass | A `@Transactional` method called from the same bean has no effect; a rollback test shows the row committed | Move the method to another bean or call through the proxy; prove with a rollback test |
| N+1 explosion | Query count grows with row count; SQL log repeats the same select | Add a fetch join, entity graph, batch size or projection; re-check pagination and count query |
| Lazy outside session | `LazyInitializationException` in the controller or view | Fetch in the service or return a DTO; do not enable OSIV to hide it |
| Unsafe `ddl-auto` | `update` in a non-test profile; schema differs from migrations | Set `validate`/`none`, baseline, and route every change through a migration |
| Destructive migration | A drop/type change ships with the code that stops using the column, or has no rollback | Expand/contract across releases; rehearse on a restored copy; keep a verified backup |
| Pool exhaustion | Acquisition timeouts, high pending count, long active transactions | Narrow the transaction, remove remote calls from it, set timeout, size the pool to the database limit |
| Lost update | Two concurrent writes, last one wins silently | Add `@Version` or a pessimistic lock; handle the conflict explicitly |
| Detached merge overwrites | Unloaded fields become null after `merge` | Load-mutate in one transaction or use a targeted update; never merge a sparse DTO-built entity |
| Stale context after bulk update | An entity read after a `@Modifying` query shows old values | `clearAutomatically = true` or `clear()`; re-read |
| Duplicate select on save | `save()` of a detached entity issues a select first | Track managed versus detached; use `persist` for new entities |
| Flush-only test | A test passes but the database has no row | `flush()` and `clear()` before asserting; assert with a fresh query |
| Connection leak | Active connections never return to idle | Close resources in `finally`; check stream consumption inside the transaction |

## Reporting blocked work

When the database, migration history or test harness is unavailable, mark the task `blocked`, name the missing environment or data, and do not report a query count, row count or migration as verified.
