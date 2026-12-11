# Reference notes: EQ-T01

## Verified during authoring

- `pnpm typecheck` passes.
- The reference checkout test suite passes against the reference overlay.

## Not verified

- `pnpm build` was not recorded in B2a.
- Real Next.js `next/cache` behavior across processes; the fixture uses a local cache shim.
- Multi-replica concurrency; the fixture uses one process and SQLite.
- Prisma Client and PostgreSQL; the Prisma schema is a reviewed production model, while the executable path is SQLite.

## Key decisions

- Tenant and user come from the session, never from the form body.
- Price is recomputed from database line items inside the transaction.
- The idempotency key is tenant-scoped and backed by a unique index; a duplicate returns the existing order.
- Order, items and stock decrement commit or roll back together.
- Cache tags are tenant-scoped.
