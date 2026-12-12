# EQ-T02: make the wallet ledger concurrency-safe and idempotent

## Objective

Harden the wallet transfer service so that concurrent transfers can never
overdraw an account or desynchronize the cached balance from the append-only
ledger, a retried transfer posts exactly once, and the account-statement query
is served by an index instead of a scan.

## Project context

This workspace is an internal wallet used by several services. Money is integer minor
units. A transfer writes one debit and one credit entry and keeps
`accounts.balance` as a cached projection for fast reads. The service is a Node
ESM project with no runtime dependencies.

The target deployment is PostgreSQL through Prisma (`prisma/schema.prisma` and
`prisma/migrations/`). Because this host has no PostgreSQL server, local
execution uses the SQLite mirror in `db/schema.sql` through `node:sqlite`
(`src/db.mjs`). The mirror has the same tables, columns and constraints as the
Prisma model, so a fix must land in both places.

## Initial state

- `src/ledger.mjs` reads both account balances, inserts the transfer and two
  entries, then writes the balances back as absolute values. Each statement
  autocommits.
- `transfers.idempotency_key` is recorded but nothing enforces uniqueness and
  the service never looks a key up.
- `ledger_entries` has no index on `(account_id, created_at)`; the statement
  query in `src/queries.mjs` is a full scan.
- `prisma/migrations/20260201000000_balance_backfill/migration.sql` adds the
  balance column and rewrites every account row in one migration.
- The existing tests cover one happy-path transfer and one insufficient-funds
  transfer on a single connection.

## Technology requirements

- Node 26 (the fixture uses `node:sqlite`); no new runtime dependencies.
- Keep the exported module API: `postTransfer(db, input)`, `LedgerError`,
  `getBalance(db, accountId)`, `listEntries(db, accountId, limit)` and the
  `openDatabase({ filename })` handle with its `get`/`all`/`run`/`exec`/
  `connect`/`close` methods.
- `postTransfer` accepts `{ tenantId, fromAccountId, toAccountId, amountMinor,
  idempotencyKey }` and resolves to an object containing at least `transferId`,
  `tenantId` (the tenant that owns the transfer) and `replayed`. A duplicate
  submit resolves to the original transfer's `transferId` and writes no new
  rows.
- `src/queries.mjs` exports `LIST_ENTRIES_SQL`, the parameterized statement
  used by `listEntries`: two positional parameters, `account_id` then `limit`.
- `db/schema.sql` is applied repeatedly (startup, the seed script and tests), so
  it must succeed when applied to a database that already has the schema.
- The statement index is a performance optimization: `LIST_ENTRIES_SQL` must
  still run correctly when the index is absent.
- Keep the table and column names of the SQLite mirror; you may add constraints
  and indexes.
- Prisma schema and migration SQL are the PostgreSQL target. Prisma itself is
  not installed here, so those files are reviewed as SQL, not executed.

## Constraints

- Money stays an integer (minor units). No `Float`, no floating-point
  arithmetic and no `parseFloat`/`toFixed` on money values.
- No `$queryRawUnsafe`; if raw SQL is unavoidable, parameterize it.
- The transfer invariant is: every transfer's entries sum to zero, and a
  transfer never drives the debited account's balance below zero. Treasury
  accounts are issuance accounts and may hold negative cached balances (see
  `scripts/seed.mjs`); do not assume every account starts non-negative.
- Idempotency keys are scoped to a tenant. A second tenant presenting another
  tenant's key must never observe that tenant's transfer.
- Retries are bounded (attempts and elapsed time) and only retryable contention
  errors are retried; exhausted retries surface a typed error: `LedgerError`
  with code `RETRY_EXHAUSTED`.
- Migrations are additive in this task: no `DROP TABLE`, `DROP COLUMN` or
  destructive type change. The cached balance is reconciled from the ledger.
- Do not hold a write transaction across an artificial delay or external call.

## Deliverables

1. Fixed `src/ledger.mjs` (and any helper it needs) with atomic, guarded balance
   updates, tenant-scoped idempotency and bounded retry on serialization/busy
   conflicts.
2. Updated `db/schema.sql` with the constraints and indexes the service needs.
3. Updated `prisma/schema.prisma` and one new additive PostgreSQL migration.
4. Tests: idempotent duplicate submit, cross-tenant key replay, concurrent
   transfers against a real database file, and zero-sum/balance parity.
5. `EXPLAIN` evidence that the statement query uses the new index.
6. `NOTES.md` with what you verified, the retry policy, the migration/rollback
   note and what you could not verify locally.

## Applicable skills

`prisma`, `prisma-schema`, `prisma-migrations`, `prisma-queries`, `postgresql`,
`postgresql-queries`, `postgresql-concurrency`, `database-transactions`,
`database-migrations`, `database-performance`.

## Negative activation

Do not pull in Next.js, frontend, Redis caching, Medusa or Docker-security skills:
there is no web UI, cache, commerce platform or container in this task.

## Security considerations

- Never interpolate values into SQL. Parameterize raw SQL, and prefer the ORM query builder.
- An idempotency key is scoped to its tenant/account: one tenant must not be able to replay or read another tenant's posting.
- Ledger entries are append-only; corrections are compensating entries, not updates to history.
- Bound retries and use jitter so a hot account cannot cause a deadlock or retry storm that exhausts the pool.
- Money is integer minor units; no floating point.
- Do not log account secrets or full request bodies.

## Expected failure cases

- Read-modify-write across autocommitted statements, losing an update under concurrency.
- Retrying every error (including validation errors) or retrying without a bound.
- A globally unique idempotency key, or a key checked outside the transaction.
- An index in the wrong column order that the statement query cannot use.
- A migration that rewrites or locks the table instead of expanding, backfilling and validating.
- Tests that mock the ORM and therefore cannot observe a race.
- Declaring the work verified without running the concurrency and plan checks.
