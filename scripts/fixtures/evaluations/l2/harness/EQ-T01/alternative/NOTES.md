# Alternative notes: EQ-T01

## Verified

- `pnpm typecheck` passes in the harness.
- `pnpm test` passes in the harness (eight real-database tests).

## Not verified

- Multi-replica concurrency and real Next.js cache invalidation; the fixture is
  one process per worker on a SQLite file with a cache shim.
- Prisma Client against PostgreSQL.

## Decisions

- A dedicated `checkout_requests` table stores `(tenant_id, idempotency_key)`
  with an optional `order_id`; the idempotency decision and the order write
  share one transaction.
- The transaction retries a lost writer race (busy or duplicate request row)
  instead of catching a unique violation in the action.
- The catalog read uses named SQL parameters and a tenant-specific tag; the
  action re-reads the authoritative price inside the transaction.
- Stock is reserved with a conditional update, so an oversell rolls the whole
  transaction back.
