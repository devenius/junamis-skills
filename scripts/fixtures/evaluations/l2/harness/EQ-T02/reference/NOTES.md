# Reference notes: EQ-T02

## Retry policy

`withImmediateTransaction` retries only contention (`SQLITE_BUSY`, `SQLITE_BUSY_SNAPSHOT`, `SQLITE_LOCKED`, or a "database is locked" message). It is bounded by both `MAX_ATTEMPTS` (8) and `MAX_ELAPSED_MS` (2000), with capped exponential backoff plus jitter. Non-retryable errors propagate immediately. Exhaustion raises `LedgerError('RETRY_EXHAUSTED')`; the original error message is kept in the message for diagnosis.

## Migration and rollback

The migration is additive: it creates the tenant-scoped unique index and the statement index without rewriting the table. The rollback drops the new indexes only; no data is removed. Production backfill and validation are out of scope for this fixture and must follow expand/contract.

## Verified

- The reference test suite runs on `node:sqlite` (see `test/ledger.test.mjs`).
- Duplicate idempotency keys post once; a key is tenant-scoped; a concurrent duplicate converges.

## Not verified

- Real PostgreSQL execution, `40001` serialization failures, row-level locks and production row counts.
- The Prisma Client path (the fixture uses a hand-written data-access layer with the same transaction semantics).
- The `EXPLAIN` plan on real PostgreSQL data; the SQLite index plan is the local proxy.
