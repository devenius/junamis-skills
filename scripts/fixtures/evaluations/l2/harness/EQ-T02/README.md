# EQ-T02 harness: wallet ledger

Private overlays for the Prisma/PostgreSQL double-entry ledger task. Never copy
this directory into an answerer workspace.

## How to run

```sh
# reference run
./run.sh reference

# broken run
./run.sh broken
```

`run.sh` copies `tasks/EQ-T02/` into a disposable directory, applies the chosen
overlay, and runs `check.mjs` (Node 26, no dependencies). A run exits `0` only
when every check passes.

## What the reference proves

The reference adds a tenant-scoped idempotency constraint, the
`(account_id, created_at)` statement index, a `BEGIN IMMEDIATE` transaction with
bounded retry on contention, a guarded `UPDATE ... WHERE balance >= ?`, and an
additive PostgreSQL migration. It passes all 18 behavioral checks: duplicate
submits post once, a key from another tenant is not replayed, five concurrent
duplicates converge on one transfer, twenty racing transfers cannot overdraw,
balances stay equal to the ledger sums, the ledger stays zero-sum and the
statement query is an index search.

## Discriminators

| Check | Reference result | Broken result |
|---|---|---|
| Duplicate submit stores one transfer | pass | pass (constraint exists) |
| Cross-tenant key does not replay tenant A | pass | fail: returns tenant A's transfer |
| Cross-tenant key moves tenant B money | pass | fail: tenant B is untouched |
| Concurrent duplicate reports no contention errors | pass | fail: `ERR_SQLITE_ERROR` surfaced |
| Race: exactly ten transfers succeed | pass (10) | fail (fewer succeed, the rest surface contention errors) |
| Race: source fully spent, never negative | pass (0) | fail (stale balance left on the source) |
| Every cached balance equals its ledger sum | pass | fail |
| Statement query searches by index | pass | fail: `SCAN ... USING INDEX ledger_entries_created` |
| Statement query does not scan | pass | fail |

The broken overlay is a plausible partial fix: it adds a unique constraint and
an index, wraps the writes in a transaction and retries errors. It fails because
the idempotency lookup ignores the tenant, the funds check and balance values are
read before the transaction, every error is retried, and the index is ordered
`(created_at, account_id)`.

Starter baseline: 12 of 17 checks fail (5 conditional checks are skipped), so
the task is not already solved.

## Notes and limits

- The executable database is SQLite (`node:sqlite`), not PostgreSQL; see
  `tasks/EQ-T02/PROVENANCE.md`. The Prisma schema and migration SQL are reviewed
  artifacts, not executed by this harness.
- The retry check observes `SQLITE_BUSY` contention rather than PostgreSQL
  `40001` serialization failures.
- The check owns its own seed data; it does not rely on the answerer's tests or
  on `scripts/seed.mjs`.
