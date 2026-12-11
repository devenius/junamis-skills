# Provenance: EQ-T01 tenant-safe Next.js checkout

- **Task ID and title:** EQ-T01, Tenant-safe Next.js checkout.
- **Author role and date:** B2a fixture owner (B2a), 2026-12-10.
- **Source:** the EQ-T01 task card in
  the B2a engineering task specification
  (section 2). First-party skill IDs consulted: `nextjs`, `nextjs-backend`,
  `nextjs-caching`, `nextjs-authentication`, `nextjs-testing`, `prisma`,
  `database-transactions`, `authentication-authorization`,
  `backend-validation`, `security-web-security`. No external skill content was
  used or copied.
- **Generator:** authored by hand in this repository. No private application
  code, customer data or third-party fixture was copied.
- **Synthetic-data statement:** two fictional tenants (`tenant-a`,
  `tenant-b`), users at `example.test`, invented products and prices. All rows
  come from `db/seed.sql`.
- **Toolchain versions used for validation:** Node v26.14.0, pnpm 12.26.0,
  Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3, Vitest 5.1.2.
  - Starter: `pnpm typecheck` passed, `pnpm test` passed (1 test),
    `pnpm build` passed.
  - Reference overlay: `pnpm typecheck` passed, `pnpm test` passed (9 tests).
  - Broken overlay: `pnpm typecheck` passed, `pnpm test` failed 3 of 9 tests
    (cross-tenant replay, rollback, tenant tag).
  - `setup.sh` ran twice in a fresh copy with exit 0 both times.
- **Secret scan:** `node scripts/check-secrets.mjs` -> `secrets: ok`.
- **PII statement:** no real personal data. Names, addresses, tenants and
  products are synthetic; addresses use the reserved `example.test` domain.
- **Known limitations / reductions:**
  - The runtime uses a local SQLite file through `node:sqlite` instead of
    PostgreSQL with Prisma Client. `prisma/schema.prisma` is the production
    data-model contract and is not executed; the SQL migrations mirror it.
    Transaction, unique-constraint and foreign-key behaviour is therefore
    SQLite's, not PostgreSQL's.
  - Next.js runs for real (`next build`), but the checkout action is tested by
    direct invocation in Vitest, not through a running server or a browser.
  - `next/cache` is mocked in the test suite. Real data-cache behaviour,
    multi-instance invalidation and CDN caching are not exercised.
  - The concurrency test is two in-process calls, not two processes or two
    replicas.
  - CSRF, cookie flags, rate limiting and a real payment provider are outside
    this fixture; the payment provider is a stub (absent).
