# Transactions and locking

## Scope

Wrap the invariant once.

```ts
await dataSource.transaction(async (manager) => {
  const account = await manager.findOneOrFail(Account, {
    where: { id },
    lock: { mode: "pessimistic_write" },
  })
  // all statements must use manager
  await manager.save(account)
})
```

- Use the callback `manager` for every statement. `dataSource.getRepository()` uses the global manager and runs outside the transaction.
- Keep external calls, network I/O and user interaction outside.
- Keep transactions short; they hold a pooled connection and locks.
- Retry deadlocks/serialization failures at a bounded layer with backoff.

## Isolation

```ts
await dataSource.manager.transaction("SERIALIZABLE", async (manager) => { … })
```

- The isolation level is the first argument; a DataSource-level `isolationLevel` sets the default.
- Drivers support different levels; TypeORM throws for unsupported requests.
- Higher isolation prevents anomalies but increases serialization failures; pair with retry.
- Know the database default (for example PostgreSQL is READ COMMITTED).

## QueryRunner

Use it when you need manual control, a session setting or a cursor.

```ts
const runner = dataSource.createQueryRunner()
await runner.connect()
await runner.startTransaction()
try {
  await runner.manager.save(entity)
  await runner.commitTransaction()
} catch (error) {
  await runner.rollbackTransaction()
  throw error
} finally {
  await runner.release()
}
```

`release()` is mandatory; a leaked runner exhausts the pool. `runner.manager` is bound to the runner's connection.

## Nested transactions

Nested `transaction()` calls are not portable savepoints across drivers. If you need partial rollback, use `queryRunner.startTransaction()` levels only after verifying the driver supports savepoints, or restructure into one transaction.

## Pessimistic locking

```ts
repo.createQueryBuilder("post")
  .setLock("pessimistic_write")
  .setOnLocked("skip_locked")
```

Lock modes and their SQL differ by database: `pessimistic_read`, `pessimistic_write`, `dirty_read`, and on Postgres/Cockroach also `for_no_key_update`/`for_key_share`. Unsupported modes throw. `setOnLocked("nowait" | "skip_locked")` availability also varies.

Rules:

- Lock rows in a consistent order to avoid deadlocks.
- Lock the smallest set and release quickly.
- On PostgreSQL/Cockroach, `FOR UPDATE` fails on the nullable side of an outer join; use inner joins in QueryBuilder.
- Locking joined tables is QueryBuilder-only.

## Optimistic locking

```ts
@VersionColumn() version: number
```

`save` increments the version and fails on a stale write if the driver/path checks it. Handle the conflict (re-read, retry, or report) instead of ignoring the error. `setLock("optimistic", version)` exists for QueryBuilder.

## Unique conflicts

Do not pre-check then insert; the race remains. Insert and catch the duplicate-key error, then re-read. Know the driver error code.

## Idempotency and retries

- Make the operation idempotent with a natural key or request key.
- Retry only transient errors (deadlock, serialization, connection), never validation errors.
- Bound attempts and surface the final failure.

## Isolation and business invariants

A transaction protects atomicity; isolation determines what concurrent transactions see. Choose based on the invariant (no double spend, unique membership, monotonic counter) and test concurrent execution, not just sequential correctness.
