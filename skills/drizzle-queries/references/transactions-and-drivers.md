# Transactions and drivers

## When to load this reference

Load when placing a transaction, choosing isolation or locking, handling retries, or discovering that the selected driver cannot run the transaction the design needs. Transaction theory belongs to `database-transactions`; this reference is the Drizzle/driver surface.

## Transaction boundary

| Operation | Boundary | Notes |
|---|---|---|
| Single read or single insert | No explicit transaction | One statement is atomic by itself |
| Read-modify-write with a guard | Transaction + conditional update or row lock | Re-read inside the transaction |
| Parent plus children | One transaction | Same `tx` handle for every write |
| Multiple aggregates in one invariant | One transaction | Keep it short; no network calls |
| Write plus outbox row | One transaction | Relay after commit |
| Write plus email/provider call | Local transaction only | Dispatch after commit |
| Bulk import/backfill | Batched transactions with a checkpoint | One transaction per bounded batch |
| Report needing one snapshot | Read-only transaction/replica snapshot | Verify isolation support |

Rules:

- Pass `tx` explicitly; never store it in module state or hide it in a global.
- Commit once at the boundary. Do not commit inside a helper and continue writing.
- Never issue parallel queries on one transaction connection unless the driver explicitly supports it.
- Do not let async work outlive the transaction and write after commit.

## Drizzle API

```ts
const result = await db.transaction(async (tx) => {
  const [row] = await tx.select().from(accounts)
    .where(eq(accounts.id, id)).for("update");
  if (!row) throw new NotFound();
  await tx.update(accounts).set({ balance: sql`${accounts.balance} - ${amount}` })
    .where(eq(accounts.id, id));
  await tx.insert(ledger).values({ accountId: id, amount: -amount });
  return { ok: true };
}, {
  isolationLevel: "repeatable read",
  accessMode: "read write",
});
```

- Return a value to commit; throw to roll back.
- `tx.rollback()` is available in some versions/dialects; throwing is the portable pattern.
- Nested `tx.transaction(...)` uses savepoints where supported. A savepoint rollback does not abort the outer transaction, but support varies.
- Isolation options are dialect-specific; `deferrable` is Postgres-only and only meaningful for serializable read-only transactions.
- `for("update")` / `for("share")` support depends on dialect and query shape; verify emitted SQL and behavior.

## Driver capability

| Driver | Interactive transaction | Savepoints | Notes |
|---|---|---|---|
| `node-postgres` | Yes | Yes | Recommended default for long-lived Node |
| `postgres-js` | Yes | Yes | Check prepared statements with transaction poolers |
| `neon-serverless` | Yes | Yes | WebSocket transport; serverless-friendly |
| `neon-http` | No | No | One HTTP request per statement |
| `vercel-postgres` | Verify | Verify | Often HTTP/pooled; do not assume `db.transaction` |
| `aws-data-api` | No | No | HTTP API; different batch semantics |
| `pglite` | Yes | Yes | Single embedded connection |
| `mysql2` | Yes | Yes | MySQL has no `returning()` |
| `planetscale-serverless` | Verify | Verify | HTTP; use `batch` or TCP `mysql2` when atomicity is required |
| `better-sqlite3` | Yes, synchronous | Yes | Callback must not be `async` |
| `libsql` local/WebSocket | Yes | Verify | HTTP remote mode is more limited |
| `d1` | No | No | `batch` is atomic; no `BEGIN` across requests |
| Bun SQLite | Yes | Verify | Sync/async variant depends on driver path |

A driver error such as "transactions are not supported" is a design signal, not a bug to patch with retries.

## Isolation and anomalies

| Level | Prevents | Allows | Use |
|---|---|---|---|
| Read committed | Dirty reads | Non-repeatable reads, phantoms | Default for short OLTP transactions |
| Repeatable read | Non-repeatable reads | Phantom/serialization anomalies depending on engine | Read-modify-write with retry |
| Serializable | Serializable anomalies | Nothing (must retry conflicts) | Critical invariants; budget for retries |

- Postgres `repeatable read` can still fail with serialization errors; retry the whole transaction.
- MySQL InnoDB `repeatable read` uses next-key locks and gap locks; behavior differs from Postgres.
- SQLite serializes writers; a long write transaction blocks other writers.
- Do not raise isolation to hide a missing constraint or a bad read-modify-write. Prefer a conditional update or unique constraint.

## Locking patterns

```ts
// Pessimistic: lock the row before deciding
const [account] = await tx.select().from(accounts)
  .where(eq(accounts.id, id)).for("update");

// Optimistic: conditional update, check affected rows
const updated = await tx.update(accounts)
  .set({ balance: sql`${accounts.balance} - ${amount}`, version: sql`${accounts.version} + 1` })
  .where(and(eq(accounts.id, id), eq(accounts.version, expectedVersion)))
  .returning({ id: accounts.id });
if (updated.length === 0) throw new Conflict();
```

- Prefer a conditional update for counters and state machines; it avoids holding a lock across application logic.
- Lock rows in a deterministic order to reduce deadlocks.
- `SKIP LOCKED` queues are engine-specific; use only with a documented retry and visibility timeout.

## Retry policy

Retry only errors that are safe to retry:

- serialization failure / deadlock (rollback happened);
- transient connection failure before commit;
- unique conflict when the operation is an idempotent upsert.

Do not retry:

- constraint violations that indicate a bug;
- errors after commit (the write may have succeeded);
- non-idempotent external side effects.

```ts
for (let attempt = 0; attempt < 3; attempt++) {
  try {
    return await runTransaction();
  } catch (err) {
    if (!isRetryable(err) || attempt === 2) throw err;
    await sleep(backoff(attempt));
  }
}
```

Use jitter, a cap and a total deadline. An idempotency key makes retries safe across process boundaries.

## Serverless and edge alternatives

When the driver has no interactive transaction:

1. **One statement**: encode the invariant in a conditional `update ... where ... returning` or an upsert.
2. **Batch**: use the driver's atomic batch for a fixed group of statements (D1 `batch`, some HTTP drivers).
3. **Stored procedure/function**: one database call performs the work atomically.
4. **Durable coordination**: a Durable Object or queue serializes the operation.
5. **TCP/WebSocket driver**: use it when the runtime permits a socket and the workload justifies it.

Never simulate a transaction with sequential HTTP calls and compensating writes unless the business invariant tolerates partial states; say so explicitly.

## Verification

- Force a failure after the first write; assert nothing committed and the connection returned.
- Run two concurrent read-modify-write transactions; assert one succeeds and the other retries or fails cleanly.
- Confirm the actual isolation level and lock behavior in the database logs/plan.
- Test the same path through the real pooler and runtime, not only a local client.

## Sources

- Drizzle transactions, accessed 2026-12-07: https://orm.drizzle.team/docs/transactions
- Drizzle batch API, accessed 2026-12-07: https://orm.drizzle.team/docs/batch-api
- Drizzle Neon guide (HTTP vs WebSocket), accessed 2026-12-07: https://orm.drizzle.team/docs/connect-neon
- PostgreSQL transaction isolation, accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- PostgreSQL explicit locking, accessed 2026-12-07: https://www.postgresql.org/docs/current/explicit-locking.html
- MySQL InnoDB locking and isolation, accessed 2026-12-07: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- Cloudflare D1 batch and transaction limits, accessed 2026-12-07: https://developers.cloudflare.com/d1/platform/limits/
