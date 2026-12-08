# Determinism for unit tests

## When to load this reference

Load when a unit test depends on time, randomness, environment, locale or module state, or when a test passes alone but fails in the suite. It gives controls and cleanup recipes at unit level. Container and database isolation belong to `testing-integration`.

## 1. Inputs to control

| Input | Default risk | Control |
|---|---|---|
| Clock | Midnight, DST, expiry and "today" logic | Inject a clock or freeze time at the test boundary |
| Timezone | Date formatting and day boundaries | Pin `TZ` in the test command or runtime config |
| Randomness | IDs, sampling, shuffling | Inject a seeded generator; print the seed on failure |
| Locale | Number, currency, casing and sort order | Pin locale in configuration; avoid implicit formatting |
| Environment | Branch names, credentials, feature flags | Set and restore explicitly in the test |
| Filesystem | Temp paths, permissions, leftover files | Unique temp directory per test; clean up |
| Network | Latency, errors, third-party availability | Fake or stub at the boundary; fail unhandled calls |
| Module state | Caches, registries, singletons | Reset in setup/teardown; avoid mutable module globals |
| Order | Tests sharing a fixture or counter | Independent data per test; run randomized order |

A hidden input is still part of the interface. If the test cannot name and control it, it is not a unit test you can trust.

## 2. Clock recipes

### Inject the clock

Prefer an explicit dependency:

```text
quote(subtotal, coupon, member, clock.now())
```

The test supplies a fixed instant. The production caller supplies the real clock. No global patching, no restore step.

### Freeze at the boundary

When the platform clock cannot be injected, use the runner's timer controls around the smallest scope:

1. Install the fake clock before the unit reads time.
2. Advance explicitly to the boundary under test.
3. Flush scheduled work using the runner's helper before asserting.
4. Restore the real clock in teardown, even if the test fails.

### Boundaries worth testing

- Exactly at expiry and one unit before/after.
- A DST transition in the product's timezone.
- Month end and leap day for billing or reporting.
- A date-only value compared with a timestamp.
- A deadline that uses a monotonic clock versus wall time.

Do not assert a formatted date without pinning locale and timezone. The same instant renders differently across environments.

## 3. Randomness and IDs

- Replace `Math.random`, UUID and sequence generators with an injected source.
- Seed the source per test and record the seed in failure output.
- Assert the shape (`uuid v4`, prefix, length) or a fixed recorded value, not an unpredictable string.
- Do not rely on auto-increment IDs or insertion order; create explicit identifiers.
- Shuffle collections with a seeded source when order is not the contract, and assert order separately when it is.
- For property tests, retain the failing seed and replay it before changing the generator.

## 4. Module and process state

| State | Leak | Cleanup |
|---|---|---|
| Module-level cache | A prior test warms it; another sees stale data | Reset in `beforeEach`/`afterEach` or create a new instance per test |
| Singleton client | Connections, listeners or auth state persist | Close and recreate; expose a reset hook |
| Environment variables | Mutations leak across files or workers | Save, set, restore in teardown |
| Working directory | File writes land in the wrong place | Use a unique temp directory; restore the original |
| Global configuration | A test changes a default others rely on | Snapshot and restore, or inject configuration |
| Event listeners | Duplicate handlers fire across tests | Remove listeners; assert listener count once |
| Timers and intervals | Open handles, delayed assertions | Clear in teardown; avoid real intervals |
| Static counters | Values depend on execution order | Reset or derive from per-test data |

If the runner isolates modules per test file but not within a file, a module-level mutation still leaks between tests in that file. Reset explicitly.

## 5. Async at unit level

- Await every promise the assertion depends on. A floating promise can update state after the test ends.
- Prefer a deterministic completion signal over a timeout. If a timeout is unavoidable, bound it and fail with a diagnostic.
- Do not sleep. Advance a fake clock or resolve a controlled promise.
- For retry logic, script the sequence (fail, fail, succeed) rather than relying on real delays.
- For concurrency, use explicit barriers or deferred promises; do not depend on scheduler timing.
- Close queues, streams and clients in teardown so the runner exits cleanly.

## 6. Test data

- Build per-test data with a builder that has named defaults.
- Make identifiers unique per test or derive them from the test name.
- Do not share a mutable object between cases; a mutation in one case changes the next.
- Keep dates relative to an injected clock, not to the author's "today".
- Avoid production data and real personal data; use synthetic values with the same shape.
- Freeze the shape of external payloads in one fixture and validate it where the shape is published.

## 7. Verification

- [ ] The test passes alone, with its file and in reverse or randomized order.
- [ ] The test passes on a clean environment with no local variables.
- [ ] No real clock, randomness, network or filesystem dependency remains.
- [ ] Module state and environment changes are restored in teardown.
- [ ] Failure output includes the scenario and the controlled input.
- [ ] A deliberate break fails the intended assertion, not a timeout.
- [ ] The file leaves no open handles or temp files.

## Sources

- Vitest, *Mocking timers* and *Test API* (accessed 2026-12-07; fake timer APIs and restore behaviour, anchor 5.1.2): https://vitest.dev/api/vi.html
- Jest, *Timer Mocks* (accessed 2026-12-07; modern versus legacy timers by major, anchor 30.5.2): https://jestjs.io/docs/timer-mocks
- Node.js, *Test runner* (accessed 2026-12-07; isolation and concurrency flags are version-dependent): https://nodejs.org/api/test.html
- fast-check, *Introduction* (accessed 2026-12-07; seeds and replay): https://fast-check.dev/docs/introduction/
- 12factor.net, *Dev/prod parity* (accessed 2026-12-07; environment parity): https://12factor.net/dev-prod-parity
- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07; fast, isolated tests): https://martinfowler.com/articles/practical-test-pyramid.html
