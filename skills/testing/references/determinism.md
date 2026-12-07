# Determinism: controls, detection and policy

## When to load this reference

Load when tests pass locally and fail in CI, when a suite is order-dependent or flaky, or when defining the determinism policy for a new portfolio. Use it to find the uncontrolled input, not to justify retries. It applies across levels; the mechanism differs by runner and language.

## 1. Determinism contract

A test is deterministic when the same code, inputs, data and environment produce the same verdict. Every uncontrolled input is part of the test's hidden interface. Name the inputs the test depends on and control them explicitly:

| Input | Control | Failure it prevents |
|---|---|---|
| Wall clock | Inject a clock or freeze time at the boundary | Midnight, DST, token-expiry and timeout flakiness |
| Timezone | Pin `TZ` or the runtime zone in the test command | Date formatting and scheduling differences |
| Randomness | Inject a seeded generator or fixed IDs | Non-reproducible data and occasional collisions |
| Network | Mock at the boundary or use a local sandbox | Latency, rate limits and third-party outages |
| Execution order | Independent setup and teardown; random order check | State leaking through module singletons or rows |
| Parallelism | Worker-scoped resources and unique identifiers | Port, schema, queue and file collisions |
| Locale and language | Pin locale and data format in fixtures | Number, currency and sort differences |
| Feature flags | Explicit per-test flag state | Behaviour changes while the suite is green |
| Shared state | Per-test data, no module-level mutable cache | Intermittent cross-test contamination |
| Environment variables | Set and restore explicitly; no dependency on developer shell | CI/local divergence |
| Filesystem | Unique temp directory, cleaned after the test | Leftover files and permission errors |
| Database residue | Isolated schema, transaction rollback or truncation | Unique-key failures and stale reads |
| Container image | Pinned tag or digest | Silent dependency upgrades |
| Dependency version | Lockfile and pinned client versions | API and serialization drift |

## 2. Time

- Prefer injecting a clock interface over monkey-patching the global clock. If the runner's fake timers are used, install them before the code schedules work, advance explicitly, flush pending promises with the runner's helper, and restore afterwards.
- Freeze time only around the assertion that depends on it. A test that freezes the clock for the whole run can hide timeout and retry behaviour.
- Test at least one boundary: expiry exactly at the deadline, the day before DST, month-end and leap day when those are real product rules.
- Capture the clock value in failure output. "Token expired" is not diagnosable; "now=2026-12-07T00:00:00Z, exp=2026-12-06T23:59:59Z" is.
- Do not sleep to wait for time to pass. Advance the controlled clock or await a condition.

## 3. Randomness and identifiers

- Seed the generator and print the seed on failure. A property-test failure without its seed cannot be replayed.
- Inject ID generators, UUID sources, nonces and correlation IDs. A test that asserts a generated value should assert the shape or a recorded value, not an unpredictable string.
- Do not rely on auto-increment values or insertion order. Create explicit identifiers and relationships.
- Sort collections before comparing when order is not the contract; assert order separately when it is.
- Avoid random data that occasionally violates a real constraint (reserved words, maximum length, Unicode normalisation). Generate from a constrained domain.

## 4. Order and parallelism

| Symptom | Likely cause | Fix |
|---|---|---|
| Passes alone, fails in the file | Shared module state or a prior test's data | Reset in setup/teardown; create per-test state |
| Passes in the file, fails with the suite | Global registry, cache, singleton or port | Remove global mutation; worker-scope the resource |
| Fails only at high worker count | Shared database, queue, bucket or temp path | Unique schema, queue name, prefix and temp directory per worker |
| Fails only in random order | Order-dependent fixture or leaked transaction | Make each test self-contained; run randomized order to confirm |
| Fails only on the second run | Leftover containers, volumes, rows or files | Fix teardown and add a residue check |

Run at least once with the worker count CI uses. For async suites, repeat the suspicious test several times in a loop and capture the failure. Randomised order is evidence, not a fix; the fix is removing shared state.

## 5. Network and third parties

- Prefer a local fake or sandbox at the network boundary over a module mock. The boundary preserves the serialization and HTTP semantics the product uses.
- Make unhandled requests fail the test instead of silently reaching the internet.
- Control latency and errors explicitly. A default zero-latency mock hides timeout and retry bugs.
- Bound every wait: readiness, polling and retries need a deadline, an interval and a diagnostic on expiry.
- Never require a live third party for the default gate. Mark sandbox tests with the credentials and network they need, and state when they did not run.

## 6. Environment pinning

- Pin the runtime, package manager, lockfile, browser build and container images. Record the versions in the failure output or CI summary.
- Set locale, timezone, encoding and file-system case sensitivity in the test configuration, not in a developer's shell.
- Keep test configuration in version control; do not depend on a local `.env` that CI does not have.
- Use the production build for build-sensitive behaviour; dev mode changes caching, minification and error handling.
- Treat a dependency upgrade as a change to the test environment: run the suite before and after and record the delta.

## 7. Flake policy

| Observation | Classification | Action |
|---|---|---|
| Fails once, cannot reproduce with logs | Unknown | Keep the artifact, add diagnostics, repeat under load before closing |
| Fails on retry then passes | Test or system defect | Capture the first failure; fix the cause; do not accept retry-green |
| Fails at a known time or date | Time control or product bug | Freeze/inject time; if the product is wrong, fix the product |
| Fails only in CI | Environment drift | Compare versions, resources, locale, services and worker count |
| Fails only under parallelism | Shared resource | Isolate per worker; reduce concurrency only as a temporary diagnostic |
| Consistently slow near timeout | Budget or leak | Measure setup and teardown; raise the timeout only after removing the cause |

Quarantine requires an owner, a linked failure, a reason and an expiry date. A quarantine list is a debt register, not a green light. Deleting a test is valid when it no longer maps to a risk; record why.

## 8. Verification checklist

- [ ] New test passes alone, with its file, with the full suite and at CI worker count.
- [ ] Test passes on a clean checkout with no local environment variables.
- [ ] Failure message names the scenario and includes the controlled inputs.
- [ ] No sleep, unbounded poll, live third party or real wall-clock dependency.
- [ ] Randomness and IDs are seeded or injected; the seed is printed on failure.
- [ ] Data and resources are unique per test or worker and cleaned up.
- [ ] A deliberate break produces the intended failure, not a timeout or an unrelated error.
- [ ] The retry policy is documented and the first failure is captured.

## Sources

- Vitest, *Mocking* and *Fake Timers* (accessed 2026-12-07; verify the installed major, anchor 5.1.2): https://vitest.dev/api/vi.html
- Jest, *Timer Mocks* (accessed 2026-12-07; modern fake timers and legacy behaviour by major, anchor 30.5.2): https://jestjs.io/docs/timer-mocks
- Playwright, *Best Practices* and *Retries* (accessed 2026-12-07; isolation, web-first assertions and retry caveats): https://playwright.dev/docs/best-practices
- MSW, *Introduction* (accessed 2026-12-07; network-boundary mocking, anchor 3.0.9): https://mswjs.io/docs/
- fast-check, *Introduction* (accessed 2026-12-07; seeds and shrinking): https://fast-check.dev/docs/introduction/
- 12factor.net, *Dev/prod parity* and *Build, release, run* (accessed 2026-12-07; environment parity): https://12factor.net/dev-prod-parity
- Node.js, *Test runner* (accessed 2026-12-07; concurrency and isolation flags are version-dependent): https://nodejs.org/api/test.html
