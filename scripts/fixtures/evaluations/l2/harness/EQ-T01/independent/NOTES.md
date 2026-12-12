# Independent notes: EQ-T01

## Verified

- `pnpm typecheck` passes in the harness.
- `pnpm test` passes in the harness (seven real-database tests).

## Not verified

- Real Next.js data-cache behaviour across processes; the suite uses a local
  cache shim.
- Multi-replica concurrency; SQLite serialises writers in one file.
- Prisma Client and PostgreSQL; the executable path is SQLite through
  `node:sqlite`.

## Decisions

- Tenant and user come from the session; the submitted `tenantId` is ignored.
- Unit price and total come from the tenant-scoped catalog row.
- The idempotency lookup is tenant-scoped and runs inside `BEGIN IMMEDIATE`,
  with a unique `(tenant_id, idempotency_key)` index as the durable backstop.
- The order header, line items and stock decrement commit or roll back together.
- Product cache entries are keyed and tagged per tenant.
