# Notes: EQ-T02 (independent implementation)

## Retry policy

`inWriteTransaction` retries only SQLite contention (`SQLITE_BUSY*`,
`SQLITE_LOCKED`, or a "database is locked" message) on a dedicated connection
obtained from `db.connect()`. It is bounded by both `ATTEMPT_LIMIT = 6` and a
1500 ms deadline, with capped exponential backoff plus jitter. Non-retryable
errors propagate on the first attempt. Exhaustion raises
`LedgerError('RETRY_EXHAUSTED')` and keeps the original message for diagnosis.

## Migration and rollback

The new migration is additive: it adds the tenant-scoped unique constraint and
the statement index without rewriting or dropping data. Rollback drops those two
objects only; the transfer and ledger rows are untouched. Production backfill
and validation are out of scope for this fixture.

## Verified

- A duplicate idempotency key posts once; the same key in another tenant is a
  different transfer.
- Concurrent transfers on a real SQLite file preserve zero-sum entries,
  non-negative debits and cached-balance parity.
- `EXPLAIN QUERY PLAN` searches `ledger_entries_statement` on `account_id`.

## Not verified locally

- PostgreSQL execution, `40001` serialization failures and row-level locks.
- The Prisma Client path; the SQLite mirror is the local proxy.
- Production row counts and plan costs.
