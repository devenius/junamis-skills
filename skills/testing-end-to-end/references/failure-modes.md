# E2E failure modes

## When to load this reference

Load when an E2E test is flaky, slow, skipped or green for the wrong reason, or when deciding whether to retry, quarantine or delete it. Setup design is in [state](state.md); selector choices are in [selectors](selectors.md).

## 1. Triage before retry

1. **Read the first failure.** Retries can replace the evidence with a later, different failure.
2. **Classify.** Product race, test race, environment, data collision, third party or assertion defect.
3. **Reproduce locally or in the same CI image.** Use the same commit, browser, worker count and environment.
4. **Inspect the artifact.** Trace timeline, screenshot, video, console, network and server log.
5. **Fix the cause.** Add a wait on a user-visible condition, isolate data, pin the environment or correct the assertion.
6. **Re-run at CI parallelism.** Repeat the test several times, not once.
7. **Record.** Note the class, fix, remaining flake rate and owner.

Never close a flake because a retry passed.

## 2. Flake taxonomy

| Class | Typical symptom | Usual cause | Fix |
|---|---|---|---|
| Product race | Fails only under load or rapid clicks | UI updates after an unguarded async response | Fix the product ordering, cancellation or pending state |
| Test race | Passes with a sleep, fails without | Assertion runs before the UI settles | Wait on a specific visible condition or response |
| Environment | Fails on one runner or shard | Browser, font, timezone, locale or version drift | Pin image, browser and locale; run the same artifact |
| Data collision | Passes alone, fails in parallel | Shared account, tenant or business key | Unique data per run and worker |
| Order dependence | First test in a file passes, later fail | Leftover mutable state or a global flag | Independent setup and teardown |
| Third party | Intermittent redirect or timeout | Sandbox quota, network or rate limit | Isolate, serialize, stub where honest or mark the dependency |
| Assertion defect | Fails on a valid outcome | Over-specific text, position or generated ID | Assert the business outcome or a pattern |
| Artifact/environment guard | Test silently skipped | Missing tenant, flag or credential | Fail or report the skip; do not count as pass |
| Clock/time zone | Fails near midnight or month end | Server and browser time zones differ | Fix the clock and time zone per run |
| Resource leak | Suite slows until timeout | Connections, contexts or files not closed | Close per test; bound the worker count |

## 3. Reading an artifact

| Artifact | Look for |
|---|---|
| Trace | The action timeline, pending network requests, console errors and the state at failure |
| Screenshot | What the user saw, including overlays, loading states and error banners |
| Video | The sequence that led to failure, especially for animation or navigation races |
| Network log | Status, latency, retries, redirects, failed requests and the response body shape |
| Server log | Unhandled exception, authorization denial, timeout or validation rejection |
| Request id | Correlation between browser, gateway, service and database |
| Environment record | Commit, image, browser, locale, time zone, flags and worker count |

If the artifact cannot explain the failure, improve instrumentation before adding more retries. A trace with no server correlation is often not enough for a cross-service journey.

## 4. Retry policy

Retries are acceptable for:

- collecting a trace from a first failure;
- a known external dependency with an owner and a bounded rate;
- a migration window with a documented reason.

Retries are not acceptable as:

- the default path to green;
- a substitute for isolation;
- a way to hide a product race;
- a permanent setting nobody reviews.

Record the retry count and the first failure. A suite that needs retries to pass is flaky even if the dashboard is green.

## 5. Quarantine

Quarantine is a temporary containment, not a fix.

| Requirement | Detail |
|---|---|
| Owner | A team or person accountable |
| Reason | The failure class and evidence link |
| Expiry | A date, not "later" |
| Visibility | Clearly marked and excluded from release claims |
| Follow-up | A ticket or issue with the reproduction |
| Removal | Fix and unquarantine, or delete with a recorded decision |

Do not quarantine a release-blocking journey without an explicit risk acceptance. A quarantined checkout test is an untested checkout.

## 6. False green

A green E2E run can be wrong when:

- the test asserts only that a page loaded;
- the environment guard skipped the journey;
- the test ran against a mock or a stale build;
- the assertion matches a hidden or duplicate element;
- the test retried until a transient condition passed;
- the business outcome was never checked in persistence or email;
- the test data was never actually created and the UI showed a cached view.

Check the run report for skips, retries, test counts and the build under test. A smaller number of executed tests is not a pass.

## 7. Slow suite

| Cause | Fix |
|---|---|
| Setup through the UI | Move to API or seed |
| Repeated login | Reuse storage state per role |
| Oversized journeys | Split by outcome; keep one representative flow |
| Shared environment startup per test | Start once per run; isolate data instead |
| Browser install on every job | Cache the browser and dependencies |
| Serial execution | Isolate data, then raise workers |
| Screenshots and videos always on | Capture on failure or first retry |
| Deep end-to-end for low-risk behavior | Move to integration or component tests |

Measure before and after. Do not trade isolation for speed.

## 8. Environment and third-party failures

- Pin the browser, runner, OS image and locale used by CI.
- Record whether the app ran from a production build or a dev server.
- Make feature flags explicit per run; a shared flag change is an environment failure, not a test failure.
- For third parties, use a sandbox with documented quotas; serialize the section if the sandbox has one account.
- A stub is acceptable only when the third party is not the behavior under test; say so in the journey record.
- If the environment is unavailable, report the journey as not run, not passed.

## 9. Blame-free report

For a failing journey, include:

- journey name, environment and commit;
- first failing step and the expected versus actual outcome;
- failure class and supporting artifact;
- data and role used, with secrets removed;
- whether lower-level tests cover the same risk;
- owner, quarantine status and next action.

Avoid "flaky test" as a diagnosis. Name the race, collision or environment condition.

## Sources

- Playwright, *Best Practices* (isolation, web-first assertions and debugging; checked 2026-12-07): https://playwright.dev/docs/best-practices
- Playwright, *Trace viewer* (artifact interpretation; checked 2026-12-07): https://playwright.dev/docs/trace-viewer
- Playwright, *Retries* (retry behavior and trace on first retry; checked 2026-12-07): https://playwright.dev/docs/test-retries
- Google Testing Blog, *Test Flakiness* (causes and mitigation; checked 2026-12-07): https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html
- Martin Fowler, *The Practical Test Pyramid* (suite shape; checked 2026-12-07): https://martinfowler.com/articles/practical-test-pyramid.html
