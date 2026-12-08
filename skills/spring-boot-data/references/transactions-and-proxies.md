# Transactions and proxies

## When to load this reference

Load when choosing propagation, isolation or rollback rules; when a write is lost, committed too early or not rolled back; when reasoning about the persistence context, detached entities or locking; or when a `@Transactional` annotation appears not to apply.

## The proxy boundary

Spring applies `@Transactional` with a proxy around the bean. Consequences:

- **Self-invocation does not cross the proxy.** `this.otherMethod()` runs in the caller's transaction (or none), ignoring the callee's annotation. Fix by moving the method to another bean, injecting the proxy, or restructuring the use case.
- **`final` classes and methods cannot be proxied** by the default CGLIB subclass proxy. `private` and `static` methods are not intercepted either.
- **Calls from another thread or a lambda executed later** are outside the original transaction.
- **`@Transactional` on an interface method** works, but keep annotations on the concrete class/implementation for clarity.
- **Exceptions swallowed inside the method** prevent rollback: the transaction interceptor only sees what propagates out.

## Attributes and defaults

`@Transactional(propagation = REQUIRED, isolation = DEFAULT, readOnly = false, timeout = ...)`.

- **Rollback rule:** by default a transaction rolls back on `RuntimeException` and `Error`, and commits on a checked exception. Add `rollbackFor = Exception.class` (or the specific checked type) when a checked failure must roll back. `noRollbackFor` overrides the reverse case.
- **`readOnly = true`** is a hint for the provider and the driver (skip dirty checking, maybe route to a replica). It is not enforcement and does not prevent writes at the database level.
- **`timeout`** is in seconds (or per the configured `TransactionDefinition`); it is a backstop, not a substitute for a query timeout.
- Confirm the defaults for the installed Spring Framework version rather than assuming them.

## Propagation

| Propagation | Behavior | Use when |
|---|---|---|
| `REQUIRED` (default) | Join an existing transaction or start one | Normal use-case boundary |
| `REQUIRES_NEW` | Suspend the outer transaction and run a new one | Independent audit/log write that must survive an outer rollback; beware two connections |
| `NESTED` | Savepoint inside the existing transaction (JDBC) | Partial rollback within one transaction; not supported by all drivers/providers |
| `SUPPORTS` | Join if present, else run non-transactionally | Read helper callable both ways |
| `MANDATORY` | Must join an existing transaction | A method that must never be called outside a transaction |
| `NOT_SUPPORTED` / `NEVER` | Suspend / forbid a transaction | Long external call, or asserting no transaction |

`REQUIRES_NEW` holds two connections at once; under load that doubles pool pressure and can deadlock with the outer transaction's locks. Use it deliberately.

## Isolation

- `DEFAULT` delegates to the database. Name the engine's actual default (for PostgreSQL, `READ COMMITTED`; for MySQL/InnoDB, `REPEATABLE READ`) instead of assuming.
- Raising isolation costs locks or serialization retries. For a lost update, prefer optimistic `@Version` or a targeted `SELECT ... FOR UPDATE` over a global isolation bump.
- Repeatable-read and serializable can throw serialization failures; the application must retry them.

## Persistence context

- `flush()` writes pending SQL (within the transaction, not committed); `clear()` detaches everything; `detach(entity)` removes one.
- Dirty checking updates managed entities without `save()`. `save()` is only needed for new or detached instances.
- `save()` on a detached entity with an id becomes `merge`, which loads the current row first; a sparse object can null columns. Load-mutate or use a targeted update instead.
- After a bulk `@Modifying` update, the persistence context is stale: `clearAutomatically = true` or a manual `clear()` avoids reading old values.
- `LazyInitializationException` means the entity was read outside the session. Fix the boundary or fetch eagerly for that query; do not reopen the session globally.

## Locking

- **Optimistic:** `@Version`. A concurrent update throws `OptimisticLockException`; retry with a bounded loop or return a conflict response. Never ignore it.
- **Pessimistic:** `LockModeType.PESSIMISTIC_WRITE`/`PESSIMISTIC_READ`, or `@Lock`. Locks last until commit; keep the transaction short, acquire locks in a consistent order, and set a lock timeout.
- Deadlocks are retried by neither the database nor the app by default; detect and retry at the boundary.

## Transaction scope rules

- Keep remote calls, file I/O, email and long computation outside the transaction. A transaction held across a network call pins a connection.
- One use case, one transaction owner. Do not stack `@Transactional` on controller, repository and service "for safety".
- Publish domain events with `@TransactionalEventListener` when the side effect must follow commit, rather than doing the side effect inside the transaction.

## Verification

- A rollback test: force an exception and assert the row is absent.
- A propagation test: outer rolls back, inner `REQUIRES_NEW` row remains (and assert connection count if relevant).
- A concurrency test: two updates of the same row produce one `OptimisticLockException`, not a silent lost update.
