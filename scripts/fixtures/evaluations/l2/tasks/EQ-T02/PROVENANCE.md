# Provenance: EQ-T02

- **Task ID and title:** EQ-T02, Prisma/PostgreSQL double-entry ledger.
- **Author role and date:** L2 fixture author (B2a), 2026-12-10.
- **Source:** the B2a engineering task specification for EQ-T02 and the L2
  fixture contract (`CONTRACT.md`).
  First-party skill IDs consulted: `prisma`, `prisma-schema`, `prisma-migrations`,
  `prisma-queries`, `postgresql`, `postgresql-queries`, `postgresql-concurrency`,
  `database-transactions`, `database-migrations`, `database-performance`. No
  external skill content was read or copied.
- **Generator:** Authored by hand for this repository; no private application
  code, customer data or external skill text is included. All identifiers,
  tenants, accounts and amounts are synthetic.
- **Synthetic-data statement:** Accounts use `tenant-a` / `tenant-b` and invented
  names; amounts are arbitrary minor units. There are no real people, companies
  or financial records.
- **Toolchain used to validate the starter:** Node v26.14.0 (`node:sqlite`),
  pnpm 12.26.0. Prisma and PostgreSQL were not available on the host, so the
  Prisma schema and PostgreSQL migration SQL were reviewed but not executed.
- **Secret scan:** `node scripts/check-secrets.mjs` from the repository root →
  `secrets: ok` (no matches in the fixture).
- **PII statement:** No real personal data. Emails are absent; names are
  fictional labels attached to synthetic tenant identifiers.
- **Known limitations / reductions:**
  - The executable ledger runs on SQLite through `node:sqlite`, not PostgreSQL.
    The Prisma schema and PostgreSQL migrations are the documented target; the
    SQLite mirror keeps the same tables, columns and constraints so the
    transaction, idempotency and index reasoning still applies.
  - Prisma Client is not installed, so the ORM layer itself is not exercised;
    `src/ledger.mjs` is a small hand-written data-access layer with the same
    transaction and constraint semantics.
  - SQLite serializes writers, so the concurrency harness models contention with
    `SQLITE_BUSY` retries rather than PostgreSQL `40001` serialization failures.
  - Row-level locking (`SELECT ... FOR UPDATE`) and expand/contract at production
    row counts are not exercised; they are documented deliverables.
