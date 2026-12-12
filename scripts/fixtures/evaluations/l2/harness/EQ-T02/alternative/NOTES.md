# Notes: EQ-T02 (alternative implementation)

## Retry policy

Transfers are serialized in-process with an async gate, so the single primary
connection never runs two transactions at once. `transaction` uses
`BEGIN IMMEDIATE` and retries only SQLite contention (`SQLITE_BUSY*`,
`SQLITE_LOCKED`, "database is locked"), bounded by `MAX_TRIES = 5` and a 1200 ms
deadline with jittered backoff. Other errors surface immediately; exhaustion
raises `LedgerError('RETRY_EXHAUSTED')`.

## Migration and rollback

The migration only creates the unique and statement indexes. Rollback drops
those indexes; transfers and ledger entries are untouched. No table rewrite or
backfill is performed in this migration.

## Verified

- Duplicate submissions return the original transfer; the key is tenant-scoped.
- Twenty concurrent calls on one SQLite file leave no overdraft, no lost update
  and cached balances equal to the ledger.
- The statement query plan uses `ledger_entries_account_statement` on
  `account_id`.

## Not verified locally

- PostgreSQL serialization failures, row locks and production plans.
- The Prisma Client path (the fixture uses the hand-written SQLite adapter).
