# Backend test failure modes

## When to load this reference

Load this when a backend test is failing, flaky, misleading or unsafe, and you need a diagnosis path rather than another retry.

## 1. Shared mutable state

**Signature.** Each test passes alone; the file fails; parallel workers fail more; failures move when tests are reordered.

**Diagnosis.**

1. Run the failing test alone, then the whole file, then the suite with one worker, then with CI's worker count.
2. Log the identifiers the test creates and the identifiers it sees. A row it did not create is the leak.
3. Check for a shared schema, a shared sequence, a fixed tenant, a module-level cache or a singleton client.
4. Run in randomized order. A different failure set confirms order dependence.

**Recovery.** Isolate the schema or transaction per worker, create every row through a factory, and remove cleanup that depends on execution order. Do not add retries; they hide the leak and slow the suite.

## 2. Mock drift

**Signature.** The fake accepts a payload that the provider sandbox rejects; a provider API change passes in tests and fails in staging; the test asserts the mock's error type, not the real one.

**Diagnosis.**

- Compare the fake's request and response shapes with the provider's published schema or a recorded sandbox response.
- Look for invented status codes, error bodies or optional fields.
- Check whether the client under test is the real one or a replacement that skipped serialization, auth or retry.

**Recovery.** Move the fake to the network boundary, record a real interaction, and add a contract or sandbox test for the fields that matter. Constrain the fake to observed behaviour and fail on unexpected requests rather than returning a permissive default.

## 3. Nondeterminism from time, randomness or network

**Signature.** Failures near midnight, month end or a timezone boundary; generated IDs collide or sort unexpectedly; retries make a test pass intermittently; a test fails only on a slow CI machine.

**Diagnosis.**

- Search the test and the code under test for wall-clock reads, `Date.now`, timezone conversion, random values, UUIDs and real sleeps.
- Check whether the assertion depends on "today" or on the machine locale.
- Look for a real network call that should be stubbed: DNS, provider sandbox, package registry.

**Recovery.** Inject a clock with a fixed instant and timezone, inject the ID and random source, inject the backoff policy, and replace sleeps with an awaited condition or a virtual clock owned by the test. Run with `TZ=UTC` and a fixed locale.

## 4. Happy-path-only confidence

**Signature.** Coverage is high but the diff adds no denied, timeout or malformed-input case; mutations in error branches do not fail any test.

**Diagnosis.** Map each changed branch to a test. Branches without a test are unproven regardless of line coverage. Ask what happens when the dependency is down, the token is expired, the body is wrong or the request arrives twice.

**Recovery.** Add one case per real risk: authorization denial, tenant isolation, provider timeout, duplicate delivery, constraint violation. Assert the mapped error and the persisted state, not only that an exception was raised.

## 5. Destructive test target

**Signature.** Configuration points at shared staging or production; cleanup truncates tables or replays events against a database other teams use; credentials with broad permissions sit in test config.

**Boundary.** Stop before running anything. Require a dedicated database, broker and bucket with synthetic data. Never run truncation, migration-down, replay or destructive load against production or an unowned environment. Report the exposure if a credential was committed or logged.

**Recovery.** Move to an ephemeral container or a dedicated schema, rotate any exposed credential, and add a guard that refuses to run when the target matches a deny-list of production hosts.

## 6. Retry-masked flakiness

**Signature.** CI is green only because the runner retries; the same test fails on the first attempt most days; nobody knows the flake rate.

**Diagnosis.** Read the first-attempt result, not the final job status. Capture seed, worker, logs and duration. Count failures per run rather than per job.

**Recovery.** Fix the cause; keep retries only for infrastructure faults with a reported count. If a quarantine is unavoidable, record an owner and a fix date and keep the test visible in a non-blocking job. Deleting or skipping silently converts a known risk into an unknown one.

## 7. Test asserts the implementation

**Signature.** A refactor that preserves behaviour breaks many tests; tests assert private methods, call counts, query strings or log messages; snapshots change on every dependency bump.

**Diagnosis.** Ask what user-visible or contract-visible outcome each assertion protects. If the answer is "that this function was called", the test is coupled to structure.

**Recovery.** Assert status, response body, persisted rows, emitted messages and side-effect absence. Keep call assertions only where the call is the contract, such as an idempotency key or a single publish.

## 8. Contract test that is not a contract

**Signature.** The test imports the provider's internal types or mocks its handler; the consumer contract is never verified by the provider; schema changes pass because validation is disabled.

**Diagnosis.** Check who publishes the contract, who verifies it, and whether the artifact is versioned. A test that only checks the consumer's own expectation is a unit test.

**Recovery.** Publish the contract artifact, verify it on the provider side in CI, and assert backward compatibility on removal or type tightening. Record the contract version with the test result.

## 9. Unsafe or leaking fixtures

**Signature.** Real emails, tokens, customer rows or production URLs in fixtures; secrets in failure output or container logs; snapshots containing personal data.

**Recovery.** Remove and rotate exposed secrets, replace records with synthetic identities, redact logs and artifacts, and run secret scanning in CI. Add a review step for new fixture files.

## 10. CI environment gap

**Signature.** Integration tests are skipped when no container runtime is present; the "full" command excludes the database suite; the report claims coverage that CI never ran.

**Diagnosis.** Read the CI job definition and the test command. Check skip conditions, tags, environment guards and service health.

**Recovery.** State the uncovered risk explicitly. Provide the highest-fidelity fallback that actually runs (ephemeral schema, compose service, local emulator) and label the remaining gap. A skipped security or transaction test is a blocking gap, not coverage.

## 11. Reporting a blocked suite

When a dependency, credential or environment is unavailable:

- name the exact command and the failure;
- name the risk that remains unproven;
- state the fallback that was run and its fidelity limit;
- do not report a pass, a coverage percentage or a green suite you did not observe.

## Sources

- Martin Fowler, *Mocks Aren't Stubs* (checked 2026-12-07): https://martinfowler.com/articles/mocksArentStubs.html
- Martin Fowler, *Contract Test* (checked 2026-12-07): https://martinfowler.com/bliki/ContractTest.html
- 12factor.net, *Dev/prod parity* (checked 2026-12-07): https://12factor.net/dev-prod-parity
- Google Testing Blog, *Test Sizes* (checked 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- WireMock, *Simulating Faults* (checked 2026-12-07): https://wiremock.org/docs/simulating-faults/
