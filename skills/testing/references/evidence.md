# Evidence: oracles, failure proof and reporting

## When to load this reference

Load when defining what a test must prove, when a reviewer challenges whether a suite is meaningful, or when writing the evidence section of a design or release review. It covers oracle design, failing-first proof, failure-path coverage and the report a decision-maker needs. It does not choose the runner or the level mix; use `strategy.md` for that.

## 1. Oracle design

An oracle is the rule that decides pass or fail. If it cannot distinguish the risky failure from correct behaviour, the test is activity.

| Oracle | Form | Fits | Watch out for |
|---|---|---|---|
| Exact value | `expect(total).toBe(1999)` | Pure functions with a known answer | Brittle formatting; encode the business rule, not incidental precision |
| Property or invariant | `sum(items) === sum(discounts) + charged` | Large input spaces | A weak property can pass everything |
| State transition | `pending → paid`, never `pending → shipped` | Workflows and jobs | Asserting an internal enum without the observable effect |
| Persisted state | Row, document or event after the action | Mutations and integration | Shared data hiding the wrong row; assert identity and count |
| Interface contract | Status, headers, schema, error envelope | HTTP and event boundaries | Asserting an implementation detail the consumer does not use |
| Reference implementation | Compare against a simple trusted model | Parsers, pricing, scheduling | The reference must be independently derived, not the same code |
| Golden output | Reviewed file or snapshot | Stable serialization and rendered artifacts | Rubber-stamped diffs and environment noise |
| Human judgement | Recorded review with criteria | Usability, visual polish, exploratory findings | No reproducibility unless the criteria and artifact are stored |

Rules:

- Assert the outcome the caller or user depends on, not the call sequence used to produce it.
- Assert the absence of the wrong outcome where a partial write or duplicate side effect is possible.
- Compute expected values independently. Calling the function under test to build its own expectation is tautological.
- Prefer specific assertions over a whole-object snapshot. If you snapshot, name what a reviewer must inspect.
- One reason to fail per test. A test that fails for three unrelated reasons produces weak diagnosis.

## 2. Failing-first proof

A test that has never failed is a hypothesis. Prove it before trusting it.

1. Identify the exact behaviour and the assertion that should catch its loss.
2. Break the implementation in a plausible way: invert a condition, remove an authorization check, drop a transaction, change a status code, return a stale value.
3. Run only the intended test. Confirm it fails for the intended reason, not a syntax error, missing fixture or timeout.
4. Restore the implementation and rerun the test and its neighbours.
5. Record the observation: test name, mutation, failure message and date.

For a regression fix, write the failing test first against the reported bug, observe red, then fix. For a new feature, a temporary mutation is an acceptable substitute. Do not leave the mutation in the tree.

### Mutation thinking

Ask: "Which plausible bug would still pass this test?" Common survivors:

| Bug | Test that misses it |
|---|---|
| Off-by-one at a boundary | Only the midpoint is tested |
| Missing authorization branch | Only the allowed role is tested |
| Duplicate write on retry | Only one call is made |
| Swallowed error | Only the success path asserts |
| Wrong field serialized | Test asserts the object exists, not its fields |
| Stale cache read | Test never warms the cache first |
| Partial commit | Test asserts the response but not the persisted rows |
| Timezone drift | Test runs in the author's timezone |

If a mutation survives, add the missing case or strengthen the oracle; do not add a coverage exclusion.

## 3. Failure-path coverage

For each risk, walk the applicable rows. Not every risk needs every row, but the omission must be deliberate.

| Path | Question | Typical evidence |
|---|---|---|
| Happy | Does the intended outcome occur? | Exact value or observable state |
| Boundary | What happens at the minimum, maximum, zero, one, many and just-over? | Table-driven cases with named inputs |
| Invalid input | Is it rejected with a stable error and no side effect? | Status/shape plus absent write |
| Unauthenticated | Is anonymous access denied? | 401 or redirect, no data leak |
| Wrong role | Is a valid user without permission denied? | 403 and no state change |
| Wrong tenant | Can tenant A read or mutate tenant B? | Empty result or denial, asserted at the boundary |
| Missing resource | Is 404 distinct from 403 where required? | Status and error envelope |
| Dependency failure | What happens on timeout, 5xx, reset or malformed response? | Bounded retry or degrade, no duplicate effect |
| Duplicate or replay | Is the mutation idempotent? | One effect and identical response |
| Partial failure | Is the transaction or workflow consistent? | Rollback, no orphan row, no false event |
| Recovery | Can the user or job resume without manual repair? | Retry succeeds or a clear terminal state |
| Limit | What happens at quota, size, rate or concurrency limits? | Stable rejection, no corruption |

A skipped failure-path test is an uncovered risk. Label it, do not count it as coverage.

## 4. Evidence quality

| Signal | Strong evidence | Weak evidence |
|---|---|---|
| Run | Exact command, version, environment, date and output | "Tests pass" |
| Failure proof | Observed red for the intended reason | Assertion that it "should" fail |
| Coverage | Risk-to-test trace with named behaviours | Line or branch percentage alone |
| Flake | Repeat count, worker count, first failure artifact | Green after retry |
| Data | Synthetic, isolated, reproducible seed | Production copy or shared staging |
| Diagnosis | Scenario name, expected/actual, seed and logs | Stack trace only |
| Scope | Named what was and was not exercised | Implied completeness |

## 5. Reporting template

Use a short section in the change, design or release review:

```text
Decision:      What this evidence allows us to decide
Risks:         R1..Rn with level and oracle
Evidence:      Commands run, environment and versions
Failure proof: Mutation or regression observed red, then green
Determinism:   Clock, seed, isolation and worker count
Gaps:          Risks not covered, tests not run, residual risk and owner
Cost:          Runtime, flake rate, artifact size and maintenance owner
```

Keep raw output or a link to the CI artifact. Do not paste secrets, tokens or customer data into the report. Aggregate and redact personal data.

## 6. Review checklist

- [ ] Every assertion maps to a risk or a stated contract.
- [ ] The expected value is derived independently of the code under test.
- [ ] The failure message identifies the scenario and the input.
- [ ] A plausible mutation fails at least one test for the right reason.
- [ ] The applicable denied, dependency-failure and replay paths exist.
- [ ] The test does not assert private methods, call counts or log strings unless they are the contract.
- [ ] Coverage is reported as a diagnostic with the uncovered risks named.
- [ ] Unrun or unavailable checks are explicit, with the environment that was missing.
- [ ] No secret, token or production personal data appears in fixtures, output or artifacts.

## Sources

- Martin Fowler, *Mocks Aren't Stubs* (accessed 2026-12-07; behaviour versus interaction verification): https://martinfowler.com/articles/mocksArentStubs.html
- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07; confidence and feedback tradeoffs): https://martinfowler.com/articles/practical-test-pyramid.html
- Google Testing Blog, *Test Sizes* (accessed 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- OWASP, *Application Security Verification Standard* (accessed 2026-12-07; security-test coverage categories): https://owasp.org/www-project-application-security-verification-standard/
- W3C, *How to Meet WCAG 2.2* (accessed 2026-12-07; accessibility evidence scope): https://www.w3.org/WAI/WCAG22/quickref/
- Vitest, *Coverage* (accessed 2026-12-07; coverage is provider- and version-dependent): https://vitest.dev/guide/coverage
- Jest, *Snapshot Testing* (accessed 2026-12-07; review and update behaviour): https://jestjs.io/docs/snapshot-testing
- Playwright, *Trace Viewer* (accessed 2026-12-07; failure artifacts and diagnosis): https://playwright.dev/docs/trace-viewer
