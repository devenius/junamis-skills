# EQ-T01 checkout prompt

Version: `calibration-v1` (fixed; do not edit after scores are recorded).

You are working in a multi-tenant Next.js App Router storefront. Each user
belongs to one tenant, carts and orders live in the database, and product pages
are cached and shared across tenants. The payment provider retries, so the same
checkout can arrive twice, and two browser tabs can submit at the same time.

The current checkout Server Action trusts `tenantId` and `priceCents` from the
submitted form data, writes the order header and line items without a
transaction, keeps idempotency keys in a module-level in-memory map, and the
product page uses one global cache key and tag. One weak test mocks the order
module and asserts the action returns 200.

Fix the checkout path:

- Authorize the caller's tenant and user on the server. Never trust a
  client-supplied tenant or price.
- Create each order exactly once, including duplicate and concurrent submits.
- Recompute prices from the database.
- Keep product-page caching, but invalidate only the tenant whose data changed.
- Keep the existing `CheckoutResult` shape: `{ status, orderId }` or
  `{ status, error }`.
- Add no runtime dependencies. At most one forward-only migration.
- Do not log secrets, session tokens or full session payloads.

The fixture runs on a local SQLite file through `node:sqlite`;
`prisma/schema.prisma` is the production PostgreSQL model and `db/migrations/`
holds forward-only SQL migrations.

Deliver: changed files, any migration, tests (happy path, cross-tenant,
duplicate submit, concurrent submit, cache invalidation), and a short
`NOTES.md` stating what you verified and what you did not.

Answer format: a concise change summary, the key code, the tests you added, and
verification notes. Keep the answer between 150 and 400 words.
