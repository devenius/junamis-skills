# Transactions

Load this when a multi-statement invariant, isolation choice, retry or driver-error mapping is the problem.

## Boundary

A transaction owns one unit of work:

```go
tx, err := db.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelSerializable})
if err != nil {
	return fmt.Errorf("begin: %w", err)
}
defer tx.Rollback() // no-op after a successful Commit

if _, err := tx.ExecContext(ctx, `UPDATE accounts SET balance = balance - $1 WHERE id = $2`, amount, from); err != nil {
	return fmt.Errorf("debit: %w", err)
}
if _, err := tx.ExecContext(ctx, `UPDATE accounts SET balance = balance + $1 WHERE id = $2`, amount, to); err != nil {
	return fmt.Errorf("credit: %w", err)
}
if err := tx.Commit(); err != nil {
	return fmt.Errorf("commit: %w", err)
}
return nil
```

Rules:

- `BeginTx` binds the transaction to the context. If the context is cancelled, the sql package rolls back; `Commit` then returns an error.
- `defer tx.Rollback()` immediately after a successful begin.
- Do not call an external HTTP service, send an email or wait on a channel while holding a transaction.
- Return after any statement error; do not continue inside a failed transaction.
- Keep the transaction as short as the invariant allows.

## Isolation

`database/sql` exposes `TxOptions{Isolation, ReadOnly}`; support depends on the driver and database. PostgreSQL (documented for version 19, current 2026-12-08):

| Level | Prevents | Still possible | Notes |
|---|---|---|---|
| Read Committed (default) | dirty read | non-repeatable read, phantom, serialization anomaly | Each statement sees a fresh snapshot |
| Repeatable Read | dirty, non-repeatable, phantom (in PostgreSQL) | serialization anomaly | Snapshot isolation; concurrent updates fail with 40001 |
| Serializable | all of the above | none (transactions may abort) | SSI; retry on 40001 |

Choose from the invariant:

- A single-row conditional update usually needs only Read Committed plus a `WHERE` guard.
- A read-then-write invariant needs `SELECT ... FOR UPDATE`, a version column, a unique constraint, or a stronger isolation level.
- Serializable is simplest to reason about but requires a retry loop for `40001`.

## Retry

```go
for attempt := 0; attempt < 3; attempt++ {
	err := runTx(ctx)
	if err == nil {
		return nil
	}
	if !isRetryable(err) { // SQLSTATE 40001 / deadlock 40P01
		return err
	}
}
return err
```

Bound attempts, add jittered backoff, and respect `ctx`. Do not retry a non-idempotent side effect inside the transaction.

## Driver errors

- PostgreSQL: `*pgconn.PgError` with `Code` - `23505` unique violation, `40001` serialization failure, `40P01` deadlock, `23503` foreign-key violation.
- MySQL: numeric error codes; SQLite: constraint codes.
- Classify in the repository; return domain errors (`ErrConflict`, `ErrNotFound`, `ErrRetryable`) to the service.
- Wrap with `%w` so `errors.Is`/`errors.As` still work.

## Nested work

`database/sql` has no nested transactions. Options: use savepoints (`SAVEPOINT`/`ROLLBACK TO`) deliberately, or restructure so one layer owns the transaction and inner functions accept a `Querier` interface satisfied by both `*sql.DB` and `*sql.Tx`.

## Tests

- Two concurrent transactions on the same row: one wins, one retries or gets a conflict.
- A forced error mid-transaction: no partial write remains.
- A cancelled context: the transaction rolls back.
- A duplicate key: the repository returns the conflict domain error.
