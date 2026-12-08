# Transactions

Load this when an invariant spans documents and you are designing the transaction, retry and idempotency.

## When to use a transaction

- Two or more documents or collections must change atomically (inventory decrement plus order insert; ledger transfer).
- A single-document atomic update cannot express the invariant.

Do not use one when a single-document update suffices, when the work is really a query problem, or to compensate for a bad model. Transactions are bounded and costly under contention.

## Requirements

- A replica set or sharded cluster (not standalone).
- A client session passed to every operation.
- A read concern appropriate to the work (`snapshot` inside the transaction is typical), write concern for durability, and read preference `primary`.

## Shape

Use the callback API (`withTransaction` / `with_transaction`) so the driver handles the retry labels:

```javascript
const session = client.startSession();
try {
  await session.withTransaction(async () => {
    const inv = await inventory.updateOne(
      { sku, available: { $gte: qty } },
      { $inc: { available: -qty } },
      { session, writeConcern: { w: "majority" } }
    );
    if (inv.modifiedCount !== 1) throw new Error("insufficient stock");
    await orders.insertOne({ sku, qty, status: "placed" }, { session });
  }, {
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority" },
    readPreference: "primary"
  });
} finally {
  await session.endSession();
}
```

## Error labels

| Label | Meaning | Action |
|---|---|---|
| `TransientTransactionError` | The transaction can be retried as a whole. | Restart the whole body from a fresh read. |
| `UnknownTransactionCommitResult` | The commit may or may not have succeeded. | Retry the commit, not the body; make the result detectable. |

Never retry the body on `UnknownTransactionCommitResult`: it can duplicate effects. An idempotency key, a unique record, or a status check resolves the ambiguity.

## Limits and behavior

- Default transaction lifetime limit is 60 seconds (`transactionLifetimeLimitSeconds`); verify on the target.
- Transactions hold snapshots and can conflict; long or large ones stress the cache and oplog.
- Oplog entry size and BSON limits bound what one transaction can do.
- Write conflicts abort the transaction; the callback retries.
- Starting in 6.2 the server does not retry on `TransactionTooLargeForCache`; starting in 8.1 an `upsert` inside a transaction does not retry on duplicate key. Verify behavior on your version.

## Idempotency

- Give the operation a natural or generated idempotency key with a unique index.
- Record the outcome in the same transaction when possible (outbox or status document).
- On unknown commit, query the record before retrying.
- Side effects (email, payment) go after commit or in an outbox, never inside the transaction.

## Testing

- Two concurrent sessions racing on the same document: one commits, one retries or fails cleanly.
- Injected `TransientTransactionError`: the body retries without double-applying.
- Simulated unknown commit: the client resolves the outcome instead of duplicating.
- A too-long transaction: it aborts at the limit and the caller sees a terminal error.
- Report that none of these ran unless they did.
