# Sources and version gates

## When to load this reference

Load this when a testing claim depends on a runner version, a container image, a database behaviour or a date.

## 1. Source list

All pages were opened on 2026-12-07. Versions are those shown by the page at access time; the project's installed versions are authoritative.

| Source | Supports | Version / date | URL |
|---|---|---|---|
| Testcontainers, *Getting Started Guides* | Container lifecycle, wait strategies, per-language setup | Checked 2026-12-07 | https://testcontainers.com/guides/ |
| Testcontainers for Node.js | Node binding, modules and lifecycle | Checked 2026-12-07 | https://node.testcontainers.org/ |
| Martin Fowler, *Test Pyramid* | Layer proportions and the cost of slow tests | Bliki, checked 2026-12-07 | https://martinfowler.com/bliki/TestPyramid.html |
| Martin Fowler, *Contract Test* | Consumer/provider contract verification | Bliki, checked 2026-12-07 | https://martinfowler.com/bliki/ContractTest.html |
| Martin Fowler, *Mocks Aren't Stubs* | Test doubles and coupling to implementation | Article, checked 2026-12-07 | https://martinfowler.com/articles/mocksArentStubs.html |
| 12factor.net, *Dev/prod parity* | Keeping backing services close to production | Checked 2026-12-07 | https://12factor.net/dev-prod-parity |
| Pact, *Introduction* | Consumer-driven contract workflow | Checked 2026-12-07 | https://docs.pact.io/ |
| OpenAPI Initiative, *OpenAPI Specification* | HTTP contract shape and schema assertions | v3.2.1 at access; version-dependent | https://spec.openapis.org/oas/latest.html |
| PostgreSQL 19, *Transaction Isolation* | Isolation levels, serialization failures, read phenomena | PostgreSQL 19 docs at access; version-dependent | https://www.postgresql.org/docs/current/transaction-iso.html |
| Node.js, *Test runner* | Built-in runner, isolation and concurrency | Node.js 26.14.0 at access; version-dependent | https://nodejs.org/api/test.html |
| Vitest, *Getting Started* | Runner configuration and workspace model | Current docs at access; verify installed major | https://vitest.dev/guide/ |
| WireMock, *Simulating Faults* | Deterministic latency, errors and malformed responses | Checked 2026-12-07 | https://wiremock.org/docs/simulating-faults/ |
| Toxiproxy | Network condition and failure simulation | Checked 2026-12-07 | https://github.com/Shopify/toxiproxy |
| Google Testing Blog, *Test Sizes* | Small, medium and large test resource envelopes | Checked 2026-12-07 | https://testing.googleblog.com/2010/12/test-sizes.html |
| IETF, *Idempotency-Key HTTP Header Field* | Duplicate-request and replay test design | draft-ietf-httpapi-idempotency-key-header-09; Internet-Draft, not a standard | https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ |
| Docker, *Dockerfile reference* | Health checks and container startup semantics | Checked 2026-12-07 | https://docs.docker.com/reference/dockerfile/ |

## 2. Version gates to check in the project

| Claim | Check before applying |
|---|---|
| Container module or wait-strategy API | Testcontainers language binding and major version |
| Runner concurrency, isolation and hook names | Installed runner major; APIs differ between Node test runner, Jest, Vitest and pytest |
| Transaction rollback support | Driver and pool: does the code under test join the test transaction? |
| Isolation-level semantics | Database engine and version; PostgreSQL, MySQL and SQL Server differ |
| Contract verification | Pact or OpenAPI tool version and where the provider side runs |
| Fault-injection capability | Proxy or stub version; deterministic rule support |
| Image tag or digest | Registry and CI cache; prefer a digest over a mutable tag |
| Idempotency-key behaviour | Project implementation; the IETF document is a draft, not a standard |

## 3. Citing rules

- Cite the page you opened with the access date; name the version when the page exposes one.
- Attribute a pattern to its source. "Fowler describes the test pyramid" is accurate; "the pyramid requires 70% unit tests" is an invented number.
- Do not cite a benchmark, coverage percentage or flake rate unless the project measured it under stated conditions. This skill contains no measured suite results.
- Mark drafts as drafts, especially the Idempotency-Key header field.
- Prefer the project's own CI configuration and runner documentation over an external example. Record the command and the runner version.
- When a language binding's guide differs from the core Testcontainers documentation, follow the binding for API shape and the core docs for lifecycle semantics, and state which you used.

## 4. Discovery targets for an unfamiliar stack

1. **Runner:** config file, test glob, setup hooks, isolation model, parallelism, retry and reporting options.
2. **Database:** engine and version, migration tool, transaction and DDL behaviour, test-only connection settings.
3. **Container runtime:** availability in CI, image pull policy, memory and CPU limits, port allocation.
4. **Broker or cache:** whether it can run in a container, and which features the tests actually need.
5. **Provider boundary:** sandbox availability, rate limits, test credentials and recorded fixtures.
6. **CI platform:** service containers, caching, sharding, artifact retention and secret injection.

Record the exact versions and commands in the report. A source list without versions cannot support a version-specific test recipe.

## Sources

The table above is the authoritative list for this skill; every row is an official page opened on 2026-12-07. Canonical entry points:

- Testcontainers, *Getting Started Guides*: https://testcontainers.com/guides/
- Martin Fowler, *Test Pyramid*: https://martinfowler.com/bliki/TestPyramid.html
- 12factor.net, *Dev/prod parity*: https://12factor.net/dev-prod-parity
- Pact, *Introduction*: https://docs.pact.io/
- PostgreSQL 19, *Transaction Isolation*: https://www.postgresql.org/docs/current/transaction-iso.html
- IETF, *Idempotency-Key HTTP Header Field* (draft): https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/
