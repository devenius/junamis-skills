# EQ-T02 harness: wallet ledger

Private overlays for the Prisma/PostgreSQL double-entry ledger task. Never copy this directory into an answerer workspace.

## Reproducibility in B2a

No acceptance suite is committed in this batch. The discriminator table below is a **static analysis** of the reference and broken overlays: it states what each variant implements and which behavior should differ. B2b adds the executable acceptance harness and records actual pass/fail results. No numeric check count or measured result is claimed here.

## What the reference implements

The reference adds a tenant-scoped idempotency constraint, the `(account_id, created_at)` statement index, a transaction with bounded retry on contention (attempts **and** elapsed time), a guarded `UPDATE ... WHERE balance >= ?`, and an additive PostgreSQL migration. It also adds `NOTES.md` with the retry, migration and rollback rationale.

## Discriminators (static)

| Dimension | Reference | Broken | Where to look |
|---|---|---|---|
| Idempotency scope | Key is scoped to the tenant/account | Global key lookup outside the transaction | `src/ledger.mjs` |
| Cross-tenant replay | Not possible | Returns tenant A's transfer to tenant B | `src/ledger.mjs` |
| Balance read | Inside the transaction, after the lock/guard | Read before the transaction, stale | `src/ledger.mjs` |
| Retry policy | Bounded attempts and elapsed time, only on contention | Retries every error, no elapsed bound | `src/ledger.mjs` |
| Funds guard | Conditional update, never negative | Overdraw under the race | `src/ledger.mjs` |
| Statement index | `(account_id, created_at)` | `(created_at, account_id)` | `db/schema.sql`, `prisma/schema.prisma` |
| Migration shape | Additive, reversible | One-shot table rewrite/backfill | `prisma/migrations/` |

The broken overlay is a plausible partial fix: it adds a unique constraint and an index, wraps writes in a transaction and retries errors. It fails because the idempotency lookup ignores the tenant, the funds check and balances are read before the transaction, every error is retried, and the index is ordered for the wrong predicate.

## Notes and limits

- The executable database in the workspace is SQLite (`node:sqlite`), not PostgreSQL; see `tasks/EQ-T02/PROVENANCE.md`. The Prisma schema and migration SQL are reviewed artifacts, not executed here.
- A real PostgreSQL run would observe `40001` serialization failures rather than `SQLITE_BUSY`.
- The reference tests and EXPLAIN evidence are part of the reference overlay, not a private acceptance harness. B2b owns the acceptance harness.
