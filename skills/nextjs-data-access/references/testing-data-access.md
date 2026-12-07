# Testing data access

## When to load this reference

Load when the project has no trustworthy test for its repository layer, when tests mock the ORM and miss broken constraints or transactions, when parallel tests share state, or when a data-layer test must run in CI without a production database. Load it before adding a mock of a query builder.

## 1. Test the layer at the level where it can fail

| Level | What it proves | What it must not fake |
|---|---|---|
| Pure unit | DTO mapping, input normalization, error translation | Nothing persistence-related |
| Integration with a real engine | Queries, constraints, transactions, pagination, authorization filters | The database engine and schema |
| Component or action test | The caller uses the repository correctly and handles its errors | The repository may be faked at its public seam |
| End-to-end | The deployed path works through HTTP and the browser | Nothing in the data path you claim to cover |

Mocking the ORM is the usual failure: the test asserts that a mocked method was called, while the real query is invalid, the constraint is missing or the transaction never rolls back. Prefer a real database for the repository layer.

## 2. Choose a disposable database harness

| Harness | Good for | Costs and cautions |
|---|---|---|
| Container per test run (for example Testcontainers) | CI, reproducibility, engine parity | Image pull time; needs a container runtime |
| Dedicated schema or database per worker | Fast integration tests on a shared engine | Must isolate and clean schemas reliably |
| Local engine with a dedicated test database | Developer loop | Drift from CI and production versions |
| Hosted branch database | Managed CI and preview environments | Network latency, cost, cleanup, data residency |
| In-memory substitute | Rare, engine-specific cases | Different SQL, constraints and transaction behaviour; not representative |

Record the engine and major version used by tests. A test suite against a different major version can pass while production fails.

## 3. Migrate once, isolate per test

Apply the real migration chain before the suite. Do not let tests create tables with ad-hoc SQL that drifts from migrations.

Isolation options:

| Strategy | Speed | Tests committed transactions? | Notes |
|---|---|---|---|
| Begin a transaction per test and roll back | Fast | No | The code under test must share the same connection and must not commit |
| Truncate affected tables between tests | Medium | Yes | Respect foreign keys; reset sequences if IDs matter |
| Recreate schema per worker | Slow | Yes | Strong isolation; use a template database where supported |
| Unique data per test without cleanup | Fast | Yes | Requires disciplined unique keys and no global counts |

A rollback wrapper is convenient but cannot prove that a commit path works, because the test never commits. Pair it with a smaller number of commit-and-clean tests for transaction behaviour.

If the repository opens its own transaction, a test-level outer transaction may not wrap it. In that case use truncation or a fresh schema, not a mocked transaction.

## 4. Seed deliberately

- Use factories or builders with explicit required fields; avoid a giant shared fixture that every test mutates.
- Give each test its own tenant or user namespace so a missing filter fails visibly instead of passing by accident.
- Keep seed data minimal. A test that depends on row 47 of a fixture is fragile.
- Freeze time and inject IDs where the assertion depends on ordering or timestamps.
- Do not share mutable objects between parallel workers. Generate unique emails, slugs and idempotency keys per test.
- Clean up in `afterEach`/`afterAll`, including open pools, so the runner can exit.

## 5. Tests that catch the real failures

### Authorization matrix

For each public data function, cover:

1. The owner or member can read or write.
2. A different user in the same tenant cannot, when the resource is private.
3. A user in another tenant cannot, even with a valid ID.
4. An unauthenticated caller cannot.
5. An admin or elevated role follows the documented policy.
6. The error does not reveal whether the row exists when policy requires concealment.

Assert the returned data, not only that a function threw. A filter that returns an empty list is a valid denial for a list query.

### Constraints and conflicts

- Insert a duplicate unique key and assert the mapped `conflict`, not a raw driver error.
- Insert a child with a missing parent and assert `invalid_reference`.
- Attempt an update that violates a check constraint and assert a safe validation or conflict outcome.

### Transactions

- Force the second write to fail and assert the first is absent.
- Commit successfully and assert both rows exist.
- Retry a serialization failure or deadlock and assert one logical result, not duplicates.
- Submit the same idempotency key twice and assert one row and a stable response.

### Query shape

- Count queries for a representative list. A count that grows with row count indicates N+1.
- Assert pagination does not repeat or skip rows when a new row is inserted between pages (or document the accepted drift for offset pagination).
- Assert projection: a sensitive column added to the table does not automatically appear in the DTO.

### Serialization

- `JSON.parse(JSON.stringify(dto))` round-trips without loss for the fields the client uses.
- Dates are strings with the expected format and timezone.
- Decimals are strings or integer minor units, not floating-point approximations.
- No `Map`, `Set`, `Buffer`, ORM proxy or `undefined`-dependent field reaches a Client Component prop.
- The DTO contains none of the redacted fields.

## 6. Faking at the right seam

For a Server Component or action test, fake the repository's public functions, not the ORM:

```ts
vi.mock('@/server/invoices/repository', () => ({
  listInvoicesForOrg: vi.fn().mockResolvedValue({ items: [], nextCursor: null }),
}))
```

This keeps the test about the caller's behaviour. It does not prove the query works; the integration suite owns that. Do not export a test-only bypass that skips authorization in production code. Inject the repository or use module mocking in the test.

## 7. CI and local workflow

- Start the database service before the test command and wait for readiness, not a fixed sleep.
- Run migrations with the same command and role the production migration uses where possible.
- Use a random or isolated database name per run; never point tests at production.
- Keep connection counts low: many parallel workers each with a pool can exhaust a small CI database.
- Cache the container image if the runner supports it; do not cache a dirty database volume.
- Fail the suite if the database is unreachable; a skipped integration test that reports success is a false signal.
- Record the exact command and engine version in the completion report.

## 8. Verification checklist

- The repository is tested against the real engine and migration chain.
- Each authorization case has a positive and a negative test.
- Constraint violations map to domain errors, not raw driver text.
- A forced mid-transaction failure leaves no partial state.
- Query counts are bounded for representative reads.
- Pagination is stable or its drift is documented and accepted.
- DTO tests cover dates, decimals, binary data and redaction.
- Caller tests fake the repository, not the ORM.
- Pools and containers are disposed; CI does not leak schemas or processes.

## Sources

- Testcontainers for Node.js, *Getting started*, accessed 2026-12-07: https://node.testcontainers.org/
- Prisma, *Integration testing*, accessed 2026-12-07: https://www.prisma.io/docs/orm/prisma-client/testing/integration-testing
- PostgreSQL, *TRUNCATE* (current documentation), accessed 2026-12-07: https://www.postgresql.org/docs/current/sql-truncate.html
- PostgreSQL, *Transaction Isolation* (current documentation), accessed 2026-12-07: https://www.postgresql.org/docs/current/transaction-iso.html
- Next.js, *Data Security* (last updated 2026-11-11), accessed 2026-12-07: https://nextjs.org/docs/app/guides/data-security
- Next.js, *Fetching Data* (last updated 2026-09-01), accessed 2026-12-07: https://nextjs.org/docs/app/getting-started/fetching-data
