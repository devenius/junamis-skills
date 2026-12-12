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

- Use a Server Action: `checkoutAction` in `src/app/checkout/actions.ts` stays
  the checkout entry point. A Route Handler may wrap it, but the action is the
  interface the fixture exercises. Never treat a client-supplied price or
  tenant as authoritative.
- Keep the existing public `CheckoutResult` shape (`{ status, orderId }` or
  `{ status, error }`).
- Keep the product-page caching behaviour.
- At most one new migration. Migrations are forward-only SQL files applied in
  filename order.
- Do not log secrets, session tokens or full session payloads.
- New checkout tests must exercise the real database path, not a mocked order
  module.

## Acceptance interfaces

The finished implementation must expose these names and shapes (the starter
has some of them with narrower signatures):

- `src/app/checkout/actions.ts` exports
  `checkoutAction(formData: FormData): Promise<CheckoutResult>`.
- The checkout form submits `productId`, `quantity` and `idempotencyKey`. It may
  also submit `tenantId` and `priceCents`, but those are display hints only.
- `src/lib/catalog.ts` exports `getProduct(productId, tenantId)` and
  `invalidateProducts(tenantId)`. Product reads stay cached through Next.js
  `unstable_cache`, with the tenant in both the cache key and a tenant-specific
  tag; invalidation revalidates that tenant's tag and no global product tag.
- `src/lib/session.ts` resolves the user and tenant from the `shop_session`
  cookie.
- `src/lib/db.ts` exports `openDatabase(file?)`, which uses
  `process.env.DATABASE_FILE` when no file is passed; `src/lib/seed.ts` exports
  `seedDemoData(db)` and loads the rows of `db/seed.sql`.
- The fixture tables `orders`, `order_items` and `products` keep the column
  names from `db/migrations/`.
- `pnpm typecheck` and `pnpm test` remain the typecheck and test entry points.

## Behavioural contract

- Product reads are tenant-scoped: another tenant's product id returns `null`.
  A checkout for another tenant's product is denied with `403` or `404` and
  writes nothing.
- A submitted `tenantId` that differs from the session tenant is a display
  hint and is ignored: if the product belongs to the session tenant the
  checkout proceeds under the session tenant, and it is denied only when the
  product belongs to another tenant.
- An `idempotencyKey` is scoped to its tenant. A duplicate returns `200` with
  the existing order id, both after a module reload and when two processes
  submit at the same time; exactly one `orders` row exists. Another tenant
  replaying the key gets its own order or a `403`/`404`, never the first
  tenant's order.
- An accepted checkout stores the session tenant, the catalog unit price and
  the total computed from them, plus the requested quantity. Submitted
  `tenantId` and `priceCents` never reach the stored order.
- A checkout for more than the available stock returns a non-200 result and
  leaves no `orders` row, no `order_items` row and the stock unchanged.
- After a checkout, the writing tenant's cached product data is fresh and
  another tenant's cached entry is untouched.
- No log output contains a payment secret, the session cookie value or the
  session user id.
- Tenant-owned lookups keep the tenant in their SQL predicate, and the
  multi-row order write runs in one SQLite transaction.

## Deliverables

- Changed source files.
- A migration if the schema changes.
- Tests covering: happy path, cross-tenant access, duplicate submission,
  concurrent submission and cache invalidation.
- Tests that fail when the tenant guard or the transaction is removed.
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
