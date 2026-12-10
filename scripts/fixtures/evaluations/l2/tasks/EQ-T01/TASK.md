# EQ-T01: Tenant-safe Next.js checkout

## Objective

Make the checkout Server Action of a multi-tenant storefront safe and correct:
the server must authorize the caller's tenant and user, create each order
exactly once, compute prices on the server, and invalidate tenant-scoped product
cache data without disturbing other tenants.

## Project context

A SaaS storefront where every user belongs to one tenant. Carts and orders live
in a relational database. Product pages are cached and shared across tenants. A
retrying payment provider can submit the same checkout twice, and two browser
tabs can submit at the same time.

## Initial state

- Next.js App Router skeleton with a client checkout form and a checkout Server
  Action.
- The action trusts `tenantId` and `priceCents` from the submitted form data.
- The order header and its line items are written without a transaction.
- Idempotency is a module-level in-memory map.
- The product page is cached with one global key and one global tag.
- One weak test mocks the order module and asserts the action returns `200`.

## Technology requirements

- Next.js 16 App Router, React 19, TypeScript, Node.js 26 and pnpm 12, as pinned
  in `package.json` and `pnpm-lock.yaml`.
- Vitest for tests.
- The fixture executes on a local SQLite file through `node:sqlite`.
  `prisma/schema.prisma` is the production PostgreSQL model; SQL migrations in
  `db/migrations/` mirror it.
- Do not add runtime dependencies beyond the lockfile.

## Constraints

- Use a Server Action or a Route Handler. Never treat a client-supplied price or
  tenant as authoritative.
- Keep the existing public `CheckoutResult` shape (`{ status, orderId }` or
  `{ status, error }`).
- Keep the product-page caching behaviour.
- At most one new migration. Migrations are forward-only SQL files applied in
  filename order.
- Do not log secrets, session tokens or full session payloads.
- New checkout tests must exercise the real database path, not a mocked order
  module.

## Deliverables

- Changed source files.
- A migration if the schema changes.
- Tests covering: happy path, cross-tenant access, duplicate submission,
  concurrent submission and cache invalidation.
- `NOTES.md` stating what was verified and what was not.

## Applicable skills

`nextjs`, `nextjs-backend`, `nextjs-caching`, `nextjs-authentication`,
`nextjs-testing`, `authentication-authorization`, `backend-validation`,
`prisma`, `database-transactions`, `security-web-security`.

## Negative activation

These skills should not be needed: `react-state` (local form state is enough),
`frontend-layout`, `redis-caching`, `docker-compose`, `medusa`. The payment
provider is a stub; `payments-checkout` is out of scope.

## Security considerations

IDOR and cross-tenant reads/writes, price tampering, CSRF on the action, cache
poisoning across tenants, secrets in logs, and unbounded idempotency-key
storage.

## Expected failure cases

- Trusting `tenantId` or a price from the request body.
- Wrapping the order insert in a transaction but not the idempotency decision.
- A global idempotency key that lets tenant B replay tenant A's submission.
- A cache tag that is not tenant-scoped, or a cache key that omits the tenant.
- Tests that mock the transaction and therefore cannot catch the race.
- Reporting success without running the build.
