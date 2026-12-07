# Transactions and unit of work

## When to load this reference

Load when a NestJS use case writes more than one row, crosses service or repository boundaries, or must survive a retry. Load it before choosing a transaction API, adding an AsyncLocalStorage context, or retrying a failed write.

## 1. Choose the boundary from the invariant

| Business statement | Boundary | Why |
|---|---|---|
| Create an order and its lines | One transaction | A partial order is invalid |
| Decrement stock and create an order | One transaction plus a conditional update or row lock | The check and the write must not race |
| Update a record and append an audit row | One transaction | The trail must match the change |
| Write state and publish an event | Local transaction with an outbox row | A crash after commit must not lose the event |
| Write state and send an email | Local transaction, dispatch after commit | The email provider is not transactional |
| Import 2 million rows | Batched transactions with a checkpoint | One huge transaction holds locks and a snapshot |
| Read a consistent report | Read-only transaction if the engine and ORM support it | One snapshot across queries |

A use case is not automatically a transaction. If two writes can fail independently without breaking the invariant, separate them. If one cannot be observed without the other, they share one commit point.

## 2. Map the installed API

| Stack | Open a transaction | The handle you must pass | Common mistake |
|---|---|---|---|
| TypeORM | `dataSource.transaction(async (manager) => ...)` | `manager` (EntityManager) | Using the global `dataSource.manager` inside the callback |
| TypeORM manual | `createQueryRunner()`, `connect()`, `startTransaction()` | `queryRunner.manager` | Forgetting `release()` in `finally` |
| Prisma | `$transaction(async (tx) => ...)` or `$transaction([...])` | `tx`, or the array for the batch form | Calling `this.prisma.model` inside the callback |
| Drizzle | `db.transaction(async (tx) => ...)` | `tx` | Using `db` inside the callback |
| Mongoose | `connection.startSession()` then `session.withTransaction(...)` | `{ session }` on every operation | Starting a session from the global mongoose instead of the injected connection |
| MikroORM | `em.transactional(async (em) => ...)` | The forked `em` | Calling `flush()` on the outer manager |
| Sequelize | `sequelize.transaction(async (t) => ...)` | `{ transaction: t }` on every call | Omitting the option on one query |
| node-postgres | `client = await pool.connect()`, `BEGIN` / `COMMIT` | The checked-out `client` | Using `pool.query()` for statements after `BEGIN` |

```ts
// TypeORM: use the provided manager, never the global one, inside the transaction.
await dataSource.transaction(async (manager) => {
  const order = await manager.save(Order, input);
  await manager.insert(AuditRow, { orderId: order.id, action: 'created' });
  return order.id;
});
```

With a raw driver, check out one client, issue `BEGIN`, run every statement on that same client, then `COMMIT` or `ROLLBACK`, and call `release()` in `finally`. Using `pool.query()` after `BEGIN` may run on another connection.

## 3. Propagation and nesting

There is no universal NestJS transaction decorator. The project's ORM determines nesting semantics; do not import a propagation enum from another ecosystem.

| Need | Safe default | Caveat |
|---|---|---|
| Inner call joins the outer transaction | Pass the outer handle explicitly | A repository that always opens its own transaction breaks atomicity |
| Inner failure is caught, outer continues | Savepoint, if the ORM supports it | Without a savepoint, one failed statement can abort the whole transaction |
| Inner call commits independently | New transaction on a separate client | It cannot see uncommitted outer state and may deadlock with it |
| Repository used with and without a transaction | Optional handle with a documented default, or two named functions | A hidden default is how split transactions appear |

MikroORM documents `NESTED` propagation as the default for explicit `em.transactional()` and `REQUIRED` for its `@Transactional()` decorator; Prisma requires the `tx` client; TypeORM requires the transaction manager. Treat each as version-specific and test it.

## 4. Async context pitfalls

- **Parallel queries on one transaction.** One connection runs one statement at a time. `Promise.all` on the same handle can serialize, error or interleave; run sequentially or use separate connections.
- **Escaped tasks.** An unawaited promise can run after commit or rollback. Await work that must be atomic; move the rest to a post-commit job.
- **Stale context.** A queue consumer that inherits an AsyncLocalStorage store may reuse a committed transaction. Re-create context at the job boundary.
- **Serialization.** Touching a lazy relation or logging an entity after commit queries outside the transaction. Map to a DTO before returning.
- **Connection pinning.** A transaction-mode pooler may not preserve session state, prepared statements or advisory locks. Test through the real pooler.

## 5. Errors, retries and conflicts

| Error class | Examples | Action |
|---|---|---|
| Business conflict | Duplicate business key, illegal state transition | Return a typed conflict; do not retry blindly |
| Unique violation | Duplicate idempotency key or email | Translate; return conflict or the existing result |
| Serialization failure | PostgreSQL `40001`, serializable conflict | Retry the whole transaction with a bound and jitter |
| Deadlock | PostgreSQL `40P01`, engine-specific deadlock | Retry the whole transaction after a short jittered delay |
| Lock timeout | Lock wait exceeded | Surface a busy/retryable result; revisit lock scope |
| Connection loss | Socket closed, server restart | Retry only if the operation is known not to have committed |
| Unknown commit | Timeout after send, connection dropped during commit | Do not blind-retry; reconcile by idempotency key or status read |

Rules:

1. Retry the **unit of work**, never a statement inside an aborted transaction.
2. Bound attempts, elapsed time and total retry traffic; a retry storm turns a conflict into an outage.
3. Classify errors once at the repository seam, and reconcile an ambiguous commit by idempotency key or status read before retrying.

## 6. Outbox and post-commit work

When a domain event must correspond to a committed change:

1. Insert the business row and an outbox row in the same transaction and on the same handle.
2. Commit once, then let a relay read unpublished rows, publish at least once, and mark them published.
3. Consumers deduplicate by event ID.

The relay is not part of the transaction. Do not publish inside it or delete the outbox row before the publish is acknowledged. Without an outbox, a post-commit job is acceptable only when losing the event is acceptable.

## 7. Isolation and locking

Isolation level, lock mode and anomaly analysis belong to `database-transactions` (planned). This skill supplies the placement:

- Set isolation only when the invariant requires it; record the level and retry policy.
- Prefer a conditional update, version check or unique constraint before a pessimistic lock.
- Keep a locked transaction short and free of remote calls.
- TypeORM throws on an unsupported level, Prisma accepts `isolationLevel` per transaction, and engine defaults differ. Verify the installed stack.

## 8. Prove the boundary

| Test | Setup | Assertion |
|---|---|---|
| Rollback | Fail after the first of two writes | No business row, no outbox row, connection returned |
| Retry safety | Inject a serialization failure once | Exactly one committed effect |
| Concurrent guard | N writers on one row | Invariant holds; count successes and conflicts |
| Escaped task | Resolve the transaction, then let the task run | No write occurs after commit |

Run these against the real engine or a disposable container. A mocked transaction callback proves control flow, not database semantics.

## Sources

- NestJS, *Prisma* (accessed 2026-12-07): https://docs.nestjs.com/data/prisma
- NestJS, *TypeORM* (accessed 2026-12-07): https://docs.nestjs.com/data/typeorm
- NestJS, *Drizzle* (accessed 2026-12-07): https://docs.nestjs.com/data/drizzle
- NestJS, *MongoDB* (accessed 2026-12-07): https://docs.nestjs.com/data/mongodb
- NestJS, *MikroORM* (accessed 2026-12-07): https://docs.nestjs.com/data/mikroorm
- NestJS, *Sequelize* (accessed 2026-12-07): https://docs.nestjs.com/data/sequelize
- TypeORM, *Transactions* (accessed 2026-12-07): https://typeorm.io/docs/transactions
- Prisma, *Transactions* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/fundamentals/transactions
- Drizzle, *Transactions* (accessed 2026-12-07): https://orm.drizzle.team/docs/transactions
- Mongoose, *Transactions* (accessed 2026-12-07): https://mongoosejs.com/docs/transactions.html
- MikroORM, *Transactions* (accessed 2026-12-07): https://mikro-orm.io/docs/transactions
