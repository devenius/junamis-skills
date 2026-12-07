# Failure modes: doubting a suite and recovering

## When to load this reference

Load when a suite is slow, flaky, distrusted, expensive or giving false confidence, and the task is portfolio-level diagnosis rather than one broken test. Use it to classify the failure, choose a recovery and decide what to delete. Single-test debugging belongs with the level skill; runner mechanics belong with the framework skill.

## 1. Diagnosis table

| Symptom | Likely failure mode | First check | Recovery |
|---|---|---|---|
| High coverage, escaped defects | Coverage theater | Do the tests assert the risky outcomes, or only execute lines? | Re-map coverage to risks; add oracles and failure-path cases; stop treating percentage as a target |
| Every small change breaks many tests | Implementation coupling | Are tests asserting private methods, call counts, DOM shape or log strings? | Rewrite at the observable contract; delete assertions that cannot affect a caller or user |
| Suite takes 40 minutes | Inverted portfolio | Where is runtime concentrated by level? | Move rules down, keep only critical journeys at the top, parallelise what is isolated |
| Passes on retry | Retry-to-green | What is the first failure and its seed? | Capture the artifact, fix the cause; keep retries only as a temporary diagnostic |
| Passes alone, fails together | Shared state | Module singletons, shared rows, ports, queues or files | Per-test data and worker-scoped resources; run randomized order |
| Passes locally, fails in CI | Environment drift | Versions, timezone, locale, services, CPU and worker count | Pin the environment, compare the exact versions and reproduce at CI concurrency |
| Tests pass, production fails | False boundary | Is the risky dependency mocked or the production build not used? | Move to integration or a production-like build; assert deployed configuration |
| Nobody trusts the red build | Flake and noise | Flake rate, quarantine age, retry policy | Fix or delete the worst offenders; make failures actionable; report a flake budget |
| Large snapshots change often | Snapshot absorption | Who reviewed the last diff? | Replace with explicit assertions; keep snapshots for small stable artifacts only |
| Missing failure paths | Happy-path confidence | Are denial, timeout, duplicate and partial-failure cases present? | Add the cases tied to the highest-harm risks |
| Test data is unrealistic or unsafe | Fixture debt | Production copy, shared seed, PII | Synthetic per-test data through factories; delete the copy; rotate exposed secrets |
| Load test proves nothing | Wrong oracle | Is the question correctness or capacity? | Use load only for capacity and tail behaviour; keep functional oracles separate |

## 2. Coverage theater

Line coverage records execution, not verification. A line can execute inside a test that asserts nothing about it. A branch can be covered while the wrong value is returned.

Replace coverage targets with a risk trace:

1. Name the risk and the failure.
2. Name the test and the assertion that detects it.
3. Confirm the test has failed for that reason at least once.
4. Mark uncovered risks explicitly.

Coverage remains useful to find dead code, unreachable branches and files with no tests. It is not evidence that a risk is handled. Never lower a threshold silently; if the threshold causes test-shaped noise, propose replacing it with risk-based review.

## 3. Implementation coupling

| Coupling | Why it hurts | Observable replacement |
|---|---|---|
| Asserting a private method | Refactor breaks the test without behaviour change | Assert the public result or side effect |
| Asserting call order of collaborators | Encodes one implementation, not the contract | Assert the final state or the required request |
| Asserting every log string | Log text is not a user contract | Assert the error type or user-visible message; log assertions only for an audited event |
| Asserting internal state variables | Bypasses the boundary the user sees | Assert rendered output, response or persisted state |
| Mocking an internal module | Proves the mock, drifts from the real dependency | Mock at the network, clock or platform boundary |
| Snapshotting a whole object | Hides which field matters | Assert the fields the consumer depends on |

Interaction verification is legitimate when the interaction is the contract: an emitted event, a payment call, an audit record or a debounce. State the reason in the test name or a comment.

## 4. Flake triage sequence

1. **Preserve evidence.** Capture the first failure output, seed, worker, environment and artifact before rerunning.
2. **Classify.** Product bug, test bug, environment, or unknown. A test that exposes a real race is a finding, not an inconvenience.
3. **Reproduce narrowly.** Run the single test repeatedly; then the file; then the suite at CI worker count; then randomized order.
4. **Localise.** Time, randomness, network, order, parallelism, data, resource leak or timeout.
5. **Fix the cause.** Inject the clock, seed the generator, isolate the data, bound the wait, close the pool, pin the version.
6. **Verify.** Repeat under the conditions that failed. A green single run is not proof.
7. **Record.** Add the failure signature to the known-issues list if it can recur.

Do not raise a timeout before measuring where the time goes. Do not serialise the whole suite to hide a shared-resource bug.

## 5. Quarantine and deletion

Quarantine is a controlled exception:

- owner, reason, link to the failure, expiry date and the risk left uncovered;
- excluded from the blocking gate but still run on a schedule if cheap;
- reviewed at the expiry date; extend only with new evidence.

Delete a test when it no longer maps to a risk, duplicates stronger evidence at another level, asserts an implementation that no longer exists, or has been permanently replaced. Deletion is maintenance, not failure. Before deleting, check whether it is the only denial, failure-path or accessibility check for a risk.

Suite bloat signals: tests that always pass together, shared setup larger than the assertions, dozens of near-identical cases with no boundary difference, snapshots nobody reads, and tests whose failure message does not identify the scenario.

## 6. Unsafe or misleading practice

| Practice | Risk | Safer alternative |
|---|---|---|
| Copying production data into a test environment | Privacy breach and legal exposure | Synthesised or masked data with a documented generation method |
| Pointing tests at shared staging | Destructive writes, cross-team interference | Isolated environment or ephemeral resources |
| Load testing production without approval | Outage and cost | Named target, approval, read-only traffic and a stop condition |
| Disabling authorization to make a test pass | Security regression hidden by green | Fix the test identity and permissions; assert the denial |
| Retrying until green | Masks races and data corruption | Fix determinism; report residual flake |
| Skipping a failing test permanently | Silent coverage loss | Quarantine with owner and expiry, or delete with a recorded decision |
| Rubber-stamping snapshots | Accepts broken output | Review the diff or replace with explicit assertions |
| Reporting a run that did not happen | False release confidence | Mark `not run`, state the missing environment and keep the decision open |

## 7. Reporting a blocked suite

When the environment, version, credential or approval is unavailable:

1. Name the exact check that could not run and why.
2. State which risks remain uncovered as a result.
3. Offer the highest-fidelity available fallback and its limits.
4. Keep the release decision open; do not convert a skip into a pass.
5. Record the owner and the condition that would unblock it.

## Sources

- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07; suite cost and feedback): https://martinfowler.com/articles/practical-test-pyramid.html
- Google Testing Blog, *Test Sizes* (accessed 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- Google Testing Blog, *Just Say No to More End-to-End Tests* (accessed 2026-12-07): https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html
- Playwright, *Best Practices* and *Retries* (accessed 2026-12-07; flake and retry guidance): https://playwright.dev/docs/best-practices
- Vitest, *Coverage* (accessed 2026-12-07; coverage limits and provider options): https://vitest.dev/guide/coverage
- Jest, *Snapshot Testing* (accessed 2026-12-07; update and review workflow): https://jestjs.io/docs/snapshot-testing
- OWASP, *Application Security Verification Standard* (accessed 2026-12-07; verification categories): https://owasp.org/www-project-application-security-verification-standard/
- 12factor.net, *Dev/prod parity* (accessed 2026-12-07): https://12factor.net/dev-prod-parity
