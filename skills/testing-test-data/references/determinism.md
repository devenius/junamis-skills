# Determinism

## When to load this reference

Load when a failure cannot be reproduced, when tests behave differently across workers or times of day, or when designing seeded and versioned test data. Factory shape is in [factories](factories.md); cleanup and drift are in [lifecycle](lifecycle.md).

## 1. Sources of nondeterminism

| Source | Symptom | Control |
|---|---|---|
| Random values | Different data or assertion each run | Seeded generator; record the seed |
| Clock | Fails near midnight, month end or DST | Injected clock; fixed time zone |
| Time zone | Timestamps or date labels differ by runner | Set `TZ` explicitly for the run |
| Locale | Number, date and sorting differences | Pin locale; do not assert raw translated text |
| Ordering | List assertions depend on insertion order | Explicit sort; assert set or keyed order |
| Auto-increment IDs | Values shift with test order | Read IDs back; never assert the number |
| Hash or map iteration | Output order changes between runs | Sort before comparing or assert by key |
| Parallel workers | Shared row or key collision | Unique run and worker namespace |
| Network or retry timing | Timeout or duplicate creation | Deterministic stub, idempotency key, bounded wait |
| Floating point | Last-digit differences | Compare with tolerance or integer minor units |
| Database collation | Case or accent ordering differs | Pin collation or sort in the application |
| Environment secrets or flags | Different branch of code | Explicit test configuration |

Fix the source before adding a retry. A retry hides the nondeterminism and leaves the suite untrustworthy.

## 2. Seeding randomness

- Use one seeded pseudo-random generator per test or per dataset, not the global source shared by the process.
- Record the seed with the failure output and in CI metadata.
- Derive related values from the same seed so the graph is stable.
- Prefer explicit values for fields the test asserts; use randomness only for fields the test does not read.
- Do not seed and then assert on a value that the product also transforms; assert the transformation instead.

A common pattern:

```
seed = testSeed()          // fixed for the run, printed on failure
rng = createRandom(seed)
email = `user-${rng.token(8)}@example.test`
```

The exact API belongs to the installed library. The rule is: the seed is data, recorded and replayable.

## 3. Clocks and time zones

| Rule | Detail |
|---|---|
| Inject the clock | Pass a clock or time source into the code under test; do not call the wall clock directly |
| Fix the instant | Choose an instant away from boundaries unless the boundary is the test |
| Fix the zone | Set the process and database time zone explicitly |
| Test boundaries deliberately | Month end, leap day, DST transition and expiry are separate cases |
| Store UTC | Keep timestamps in UTC; format at the edge with the user's zone |
| Avoid sleep | Wait on a condition, not elapsed time |

If the product schedules background work, expose a way to advance the scheduler in tests rather than waiting for real time. A test that waits for a cron interval is slow and flaky.

## 4. Locale and formatting

- Pin the locale for the run and for any formatter under test.
- Do not assert raw currency, date or number strings unless the locale is part of the contract.
- Use Unicode and right-to-left samples deliberately in a small set of cases, not randomly across the suite.
- Ensure sorting and case folding are explicit; database collation may differ from the application's expectation.
- For email, URLs and identifiers, use ASCII-safe values unless the test is about internationalization.

## 5. Ordering

- Sort collections by a stable key before comparing.
- If the product's order is the contract, assert it explicitly and include a tie-breaker.
- Do not rely on insertion order, object key order or database default order.
- For pagination, test the boundary with a stable sort and a unique tie-breaker.
- For sets, compare membership, not array position.

## 6. Identifiers

| Identifier | Strategy |
|---|---|
| Primary key | Let the database generate; read it back |
| Natural key | Prefix with run and worker id |
| Idempotency key | Derive from the run and operation; reuse only to test replay |
| Correlation id | Generate per request; do not assert an exact value |
| File or object key | Run-scoped prefix; clean up the prefix |
| Tenant slug | Run-scoped, lowercase, URL-safe |

Never assert that a newly created entity has `id: 1`. Parallel workers and prior tests make that false.

## 7. Dataset versions

Version the dataset when it is shared or large:

- store a schema version or migration level with the dataset;
- generate it with a script committed alongside the factory or seed;
- record the generator version and seed in the artifact;
- fail when the dataset version does not match the migrated schema;
- keep a small reference dataset for stable values and generate volume separately.

A dataset without a version cannot be reproduced after the generator or schema changes.

## 8. Replay

To replay a failure:

1. Take the recorded seed, dataset version, clock instant, time zone, locale and worker count.
2. Create a clean environment at the same schema version.
3. Run only the failing test with the same seed and configuration.
4. Confirm the same data and failure.
5. Minimize the dataset while the failure persists; record the minimized case.

If the failure disappears with the same inputs, the remaining difference is environmental. Record it rather than declaring the test fixed.

## 9. Determinism checklist

- [ ] Every random source is seeded and the seed is recorded.
- [ ] The clock is injected; boundary cases are explicit.
- [ ] Time zone and locale are fixed for the run.
- [ ] Ordering is explicit and has a stable tie-breaker.
- [ ] Identifiers are unique per run and worker, never asserted as sequence values.
- [ ] Floating-point comparisons use a tolerance or integer units.
- [ ] Dataset and generator versions are recorded.
- [ ] The failing case can be replayed from recorded inputs.

## Sources

- Faker, *Guide* (seeding and locale behavior; verify the installed major; checked 2026-12-07): https://fakerjs.dev/guide/
- Vitest, *Test configuration* (time zone, sequence and test isolation options; verify the installed major; checked 2026-12-07): https://vitest.dev/config/
- Jest, *Timer mocks* (virtual time concepts; version-dependent; checked 2026-12-07): https://jestjs.io/docs/timer-mocks
- Hypothesis, *Data* (reproducibility and generated data; checked 2026-12-07): https://hypothesis.readthedocs.io/en/latest/data.html
- PostgreSQL, *Date/time types* (time zone and precision; version-dependent; checked 2026-12-07): https://www.postgresql.org/docs/current/datatype-datetime.html
