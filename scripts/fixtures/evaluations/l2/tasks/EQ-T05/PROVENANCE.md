# Provenance: EQ-T05

- **Task ID and title:** EQ-T05, NestJS sessions, RBAC and ownership.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** the B2a engineering task specification for EQ-T05 and the L2
  fixture contract (`CONTRACT.md`).
  First-party skill IDs consulted: `nestjs`, `nestjs-security`,
  `nestjs-testing`, `authentication`, `authentication-sessions`,
  `authentication-authorization`, `authentication-credentials`,
  `security-web-security`, `backend-validation`. No external skill content was
  read or copied.
- **Generator:** Authored by hand for this repository. All users, tenants,
  invoices and passwords are invented; the domain is `example.test`.
- **Synthetic-data statement:** `alice@example.test`, `bob@example.test` and the
  rest are fictional identities on `tenant-a`/`tenant-b`. The shared fixture
  password `CorrectHorse1!` is a synthetic test string, not a credential for any
  system.
- **Toolchain used to validate the starter:** Node v26.14.0 (`node:sqlite`,
  `node:test`), pnpm 12.26.0. No NestJS, TypeScript or PostgreSQL was installed
  on the host.
- **Secret scan:** `node scripts/check-secrets.mjs` from the repository root →
  `secrets: ok` (no matches in the fixture).
- **PII statement:** No real personal data; synthetic emails and tenant IDs only.
- **Known limitations / reductions:**
  - The card specifies NestJS + Prisma + PostgreSQL. This fixture uses a
    dependency-free Node HTTP service with a NestJS-shaped pipeline
    (`main.mjs` route table, guards/hooks, `invoices.mjs` service, global
    authentication and CSRF steps) on SQLite through `node:sqlite`. The
    authorization, session, CSRF and throttling behaviours are preserved; the
    framework's DI/decorator mechanics and PostgreSQL row behaviour are not.
  - Tests use Node's `fetch` against the real app instead of `supertest`; the
    service is exercised over HTTP, not by calling handlers directly.
  - Rate limiting is per-process (the fixture runs one process); a shared store
    across replicas is documented but not exercised.
  - Refresh-token families, device lists and multi-replica revocation
    propagation are not exercised.
