# Transactions, locking and pooling

## Transaction scope

Wrap the invariant, not each repository call.

```ts
await dataSource.transaction(async (manager) => {
  const from = await manager.findOneOrFail(Account, { where: { id: fromId }, lock: { mode: "pessimistic_write" } })
  const to = await manager.findOneOrFail(Account, { where: { id: toId }, lock: { mode: "pessimistic_write" } })
  await manager.decrement(Account, { id: fromId }, "balance", amount)
  await manager.increment(Account, { id: toId }, "balance", amount)
})
```

Rules:

- Use the `manager` passed to the callback for every statement. A repository obtained from `dataSource.getRepository()` uses the global manager and escapes the transaction.
- Do not call external services or wait on user input inside the transaction; it holds locks and a pooled connection.
- Keep transactions short and retry serialization/deadlock failures at a bounded layer.
- Nested `transaction()` calls are not portable savepoints across drivers; use `queryRunner.startTransaction()` levels only if you have verified the driver behavior.

## Isolation

```ts
await dataSource.manager.transaction("SERIALIZABLE", async (manager) => { /* ... */ })
```

- Pass the isolation level as the first argument.
- Set a DataSource default with `isolationLevel` if the whole app needs it.
- Supported levels differ per driver, and TypeORM throws for unsupported requests. Know your database's default (for example, PostgreSQL is READ COMMITTED).
- Higher isolation prevents anomalies but increases serialization failures; pair it with retry.

## QueryRunner lifecycle

Use a QueryRunner when you need manual commit/rollback, a session setting, or a cursor.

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

`release()` is mandatory. A leaked runner holds a pooled connection until the process restarts.

## Locking

Pessimistic:

```ts
repo.createQueryBuilder("post")
  .setLock("pessimistic_write")
  .setOnLocked("skip_locked")
```

Supported modes and statements vary by database (for example `FOR UPDATE`, `FOR SHARE`, `FOR NO KEY UPDATE`). `setOnLocked("nowait" | "skip_locked")` availability also varies. Lock joined tables only with QueryBuilder and inner joins on PostgreSQL/CockroachDB, which reject `FOR UPDATE` on the nullable side of an outer join.

Optimistic: add `@VersionColumn()` and let `save` bump it; update conflicts surface as errors or lost updates if you bypass it. `setLock("optimistic", version)` exists in QueryBuilder.

Handle unique-constraint races by catching the driver error code and re-reading, not by pre-checking existence.

## Pool sizing

TypeORM's pool belongs to the driver and is configured through `extra` (driver options) plus the DataSource. There is one pool per DataSource instance.

Budget:

```
max_connections ≥ instances × pool_size + migration/admin reserve
```

Also account for replicas, serverless concurrency and background workers. Symptoms of over-sizing: database `too many connections`, memory pressure. Symptoms of under-sizing: acquire timeouts, requests queued behind long transactions.

## Observability

- Query latency and slow-query log.
- Active versus idle pool connections, acquire waits.
- Transaction duration and rollback rate.
- Lock waits and deadlocks.
