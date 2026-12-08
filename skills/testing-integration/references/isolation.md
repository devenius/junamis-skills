# Isolation and parallelism

## When to load this reference

Load when integration tests share a database or broker, fail only in parallel, or leave state that breaks the next run. It compares isolation strategies, shows how to make data and resources worker-scoped, and explains the limits of each choice. Provisioning is covered in `provisioning.md`.

## 1. Isolation contract

Each test must start from a known state, create everything it depends on, and leave no state that changes another test's verdict. Isolation applies to:

- rows, documents and sequences;
- schemas, tables and extensions;
- queues, topics, subscriptions and consumer groups;
- caches, buckets and object keys;
- ports, temp directories and files;
- sessions, cookies, tenants and feature flags;
- clocks and generated identifiers.

Name the strategy for each category. "The database is shared but tests are careful" is not a strategy.

## 2. Strategy comparison

| Strategy | Speed | Handles commits | Handles DDL | Parallel | Main limit |
|---|---|---|---|---|---|
| Transaction rollback per test | Fast | No; a commit escapes | No; DDL may commit | Yes with a connection per worker | Code opening its own connection or pool |
| Truncate between tests | Medium | Yes | Yes | Requires unique data and ordering | Locks, foreign keys, sequence reset |
| Delete by test ID | Medium | Yes | Yes | Yes with unique IDs | Cascades and forgotten tables |
| Schema per worker | Medium | Yes | Yes | Yes | Migration cost and search path |
| Database per worker | Slow | Yes | Yes | Yes | Provisioning and cleanup cost |
| Template database | Fast after clone | Yes | Yes | Yes with a clone per worker | Template drift and engine support |
| Container per worker | Slow start | Yes | Yes | Yes | Memory and startup budget |
| Read-only fixtures | Fast | No writes | No | Yes | Only proves reads |

Rollback is the fastest default for read-mostly code, but it is not isolation if the production path commits or uses a second connection. Verify the actual connection and transaction boundary before relying on it.

## 3. Transaction rollback

Use when:

- the code under test participates in the test's transaction;
- no independent connection or pool is used;
- no DDL or explicit commit occurs.

Watch out for:

- an ORM or client that checks out a different connection from the pool;
- retries or background jobs that commit outside the test transaction;
- advisory locks, sequences and `nextval` that are not rolled back;
- code that opens a new connection for a listener or worker;
- truncation or DDL inside the transaction that the engine treats as non-transactional.

Verify by inserting a row, committing it deliberately and confirming that another test sees it. If it does, rollback is not your isolation boundary.

## 4. Truncation and deletion

- Truncate in dependency order or use `CASCADE` only within an isolated schema you own.
- Reset sequences where the test depends on a starting value; do not assume auto-increment is stable.
- Delete by a unique test ID or tenant prefix; never delete by a broad predicate on a shared table.
- Account for foreign keys, soft deletes, audit triggers and outbox tables.
- Measure truncation cost at realistic data volume; it grows with the schema.
- Do not disable foreign keys globally. It hides ordering bugs and can corrupt shared data.

Deletion by ID is often safer than truncation when the database is shared read-only data plus per-test writes.

## 5. Schema and database per worker

- Create one schema or database per worker, named from the worker identifier.
- Apply migrations once per worker; reuse the template or clone where the engine supports it.
- Set the connection search path or database name explicitly; do not rely on a global default.
- Drop the schema or database in teardown, including objects created by extensions.
- Record the migration revision applied to each worker.
- Watch connection limits: workers × pool size can exceed the server's maximum.

Schema-per-worker keeps a single engine instance while giving each worker its own namespace. It is the usual compromise for parallel database tests.

## 6. Unique data

| Data | Unique strategy |
|---|---|
| Primary key | UUID or test-prefixed identifier from the test |
| Email or username | Prefix with the test or worker ID |
| Tenant | One tenant per test or worker; assert cross-tenant denial |
| Queue or topic | Worker-scoped name; delete after the run |
| Object key | Test-prefixed path in a bucket or temp directory |
| Cache key | Test-prefixed namespace with a TTL |
| File | Unique temp directory, removed in teardown |
| Sequence-dependent value | Do not assert the raw value; assert the relationship |

Use factories or builders that accept overrides. Do not insert a shared "seed user" that every test reads and some test mutates.

## 7. Parallelism

| Resource | Parallel design | Failure if ignored |
|---|---|---|
| Database | Schema or database per worker; unique rows | Unique-key collisions, phantom reads |
| Connection pool | Pool per worker sized to the database limit | Connection exhaustion and timeouts |
| Broker | Worker-scoped topic or queue; unique consumer group | Messages consumed by the wrong test |
| Cache | Namespaced keys or a cache per worker | Stale values and eviction interference |
| HTTP server | Ephemeral port per worker | Port already in use |
| Filesystem | Unique temp directory | Overwritten fixtures |
| External sandbox | Unique account or resource prefix | Cross-test data and rate limits |
| Global singleton | Avoid; inject an instance per test | Order-dependent behaviour |

Some tests genuinely need serial execution: migrations, global configuration, a single shared external resource. Mark them explicitly, keep the serial set small, and record why. Serialising the whole suite hides the isolation defect.

## 8. Data lifecycle

1. **Arrange.** Create only the rows and resources the case needs, with unique identifiers.
2. **Act.** Perform the operation through the real boundary.
3. **Assert.** Check the response and the persisted state, including absence where relevant.
4. **Clean.** Remove what the test created, or roll back or drop the worker scope.
5. **Verify.** On failure, the harness still cleans up; the next run must not depend on manual repair.

Prefer cleanup scoped to the test's own identifiers. A global truncate is acceptable only in a dedicated, isolated database that the suite owns.

## 9. Residue checks

After a full run, verify:

- no containers, volumes or networks remain from the suite;
- no schemas or databases beyond the expected base;
- no rows with test prefixes in shared tables;
- no queues, topics or subscriptions left behind;
- no processes listening on test ports;
- no temp files or buckets with test objects;
- the next run passes without manual cleanup.

Make the check part of the harness or CI job, not a manual step. A suite that requires a fresh environment to pass is not isolated.

## 10. Anti-patterns

- A shared schema with "unique enough" data and no worker boundary.
- Assuming rollback covers code that commits or opens its own connection.
- Disabling foreign keys or authorization to make setup easy.
- A global truncate against a database someone else also uses.
- One shared queue or consumer group across parallel workers.
- Test-order dependence hidden by a fixed execution order.
- Cleaning up only on success.
- Raising the timeout instead of finding the leaked connection or lock.

## Sources

- PostgreSQL 19, *Transaction Isolation* (accessed 2026-12-07; isolation levels and read phenomena): https://www.postgresql.org/docs/current/transaction-iso.html
- PostgreSQL 19, *Concurrency Control* (accessed 2026-12-07; locks, MVCC and transaction behaviour): https://www.postgresql.org/docs/current/transaction-iso.html
- Testcontainers for Node.js, *Containers* (accessed 2026-12-07; per-worker lifecycle and networking): https://node.testcontainers.org/features/containers/
- Docker, *Control startup and shutdown order in Compose* (accessed 2026-12-07): https://docs.docker.com/compose/how-tos/startup-order/
- Vitest, *Test Isolation* and *Concurrency* (accessed 2026-12-07; runner isolation is not data isolation, anchor 5.1.2): https://vitest.dev/guide/
- Jest, *Configuration* (accessed 2026-12-07; worker and setup behaviour, anchor 30.5.2): https://jestjs.io/docs/configuration
- Martin Fowler, *IntegrationTest* (accessed 2026-12-07; boundary definition): https://martinfowler.com/bliki/IntegrationTest.html
