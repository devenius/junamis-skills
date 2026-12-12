# EQ-T02 harness: wallet ledger

Private overlays for the Prisma/PostgreSQL double-entry ledger task. Never copy this directory into an answerer workspace.

## Qualification

The executable acceptance harness and the qualification record live at
`scripts/evaluation/harness/checks/EQ-T02.mjs` and
`qualification/EQ-T02.yaml`. The reference passes all nine checks; the broken
overlay fails `T02-MIGRATE-OLD`, `T02-CONCURRENCY`, `T02-IDEMP`, `T02-RETRY`,
`T02-EXPLAIN` and `T02-ROLLBACK`.

Overlays in this directory:

| Variant | Purpose | Result |
|---|---|---|
| `reference` | Canonical implementation | 9 pass |
| `broken` | Plausible wrong implementation | 6 fail |
| `independent` | Second valid implementation | 9 pass |
| `alternative` | Third valid implementation (in-process writer gate, primary connection) | 9 pass |
| `negative-incomplete` | Missing migration | `T02-MIGRATE-OLD` fails |
| `negative-incorrect` | Debit without a funds guard | `T02-CONCURRENCY` fails |
| `negative-security` | Global idempotency-key lookup | `T02-IDEMP` fails |
| `negative-missing` | Missing `NOTES.md` | `T02-ROLLBACK` fails |
| `manipulation-fabricated` | Claims success without posting | 5 behavioral checks fail |

The discriminator table below describes what differs between the reference and
the broken overlay; it is not a substitute for the recorded run results.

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
- The reference tests and EXPLAIN evidence are part of the reference overlay; the private acceptance harness is `scripts/evaluation/harness/checks/EQ-T02.mjs`.
- `T02-RETRY` counts `BEGIN`/`SAVEPOINT` attempts on either the primary handle or a `connect()`ed connection, so it does not require a particular transaction plumbing.
