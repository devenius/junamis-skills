# Assertions, fault injection and failure paths

## When to load this reference

Load when a regression test is green but the bug class keeps returning, when reviewers question whether an assertion can fail, when a fix needs failure-path coverage, or when considering mutation testing. It covers assertion strength, deliberate fault injection and the failure-path matrix.

## The assertion-strength question

For every regression assertion, ask:

> If a competent developer introduced the defect again in a plausible way, would this test fail?

If the answer is no, the test documents behavior but does not protect it. Coverage, snapshot presence and a green run do not answer this question; only a deliberate break does.

| Weak assertion | Why it is weak | Stronger assertion |
|---|---|---|
| `expect(result).toBeDefined()` | Almost any wrong result passes | Assert the exact value or contract shape |
| `expect(response.ok).toBe(true)` on a 200-only test | Does not check the body or persistence | Assert status, body and stored state |
| `expect(fn).toHaveBeenCalled()` | Proves the call, not the effect | Assert the observable outcome or the contract argument |
| `expect(container).toMatchSnapshot()` | A large diff is rarely read | Assert roles, names, text and focus |
| `expect(error).toBeTruthy()` | Any thrown value passes | Assert error class, code and message contract |
| `expect(logs).toContain("error")` | Log text is not the user contract | Assert the returned error and side effects |
| `expect(length).toBeGreaterThan(0)` | Wrong content passes | Assert the exact set or a structural invariant |

Assert the contract at the boundary: HTTP status and body, persisted row, emitted message, visible text, focus, accessible name or state transition. Avoid asserting internal call counts unless the count itself is the contract, such as a debounced save or a retry budget.

## Failing-first sensitivity check

1. Run the regression on the unfixed revision and capture the failure.
2. Apply the smallest correct fix; run the same test and capture the pass.
3. Re-break the fix deliberately: invert a guard, remove a condition, return a wrong value or skip a write.
4. Confirm the test fails for the intended reason, not an unrelated setup error.
5. Restore the fix and confirm green.

If step 4 fails, the test is not protecting the defect. Rewrite the assertion or move it to a level where the defect is observable.

## Fault injection

Fault injection is not only for backend services; use it wherever the defect class lives. Inject at the boundary the production code actually uses.

| Fault | Inject at | Assert |
|---|---|---|
| Timeout | Client/proxy delay above the deadline | Deadline error, bounded retry, no partial commit |
| 5xx / 429 | Provider stub or sandbox | Retry or degrade path, budget respected, no duplicate effect |
| Malformed body | Provider returns invalid JSON or schema | Stable parse/validation error, no crash |
| Connection reset | Proxy or dependency stop | Reconnect or fail fast, pool recovers, no leak |
| Duplicate delivery | Send the same event or idempotency key twice | One effect, stable response, key stored |
| Commit failure | Constraint violation or injected database error | Rollback, no orphan row, event not published |
| Slow dependency | Deterministic delay via proxy | Timeout shorter than the client deadline; queue bounded |
| Partial write | Fail after the first write | Transaction rollback or a documented repair path |
| Permission failure | Request as the wrong role or tenant | Documented denial, no data leak |

A mock that returns an error type you invented tests the mock. Prefer a sandbox, proxy or real dependency that produces the failure in the same shape as production.

## Failure-path matrix

Build a small matrix per risk area. Each row should represent a distinct mechanism, not a permutation for its own sake.

| Dimension | Example values | Assert |
|---|---|---|
| Identity | anonymous, wrong role, wrong tenant, expired session | Denial and no data leakage |
| Input | empty, malformed, maximum size, Unicode, duplicate | Stable validation or correct handling |
| Dependency | success, timeout, 5xx, reset, slow | Bounded behavior and no partial state |
| Concurrency | sequential, duplicate, out-of-order, retry | One effect or explicit conflict |
| Persistence | commit, rollback, constraint violation | Consistent stored state |
| UI state | loading, empty, error, retry, success | Expected visible and announced state |

Prefer three realistic cases that exercise different code paths over thirty near-duplicates.

## Bug-class coverage

When one defect represents a class, cover the class:

- **All endpoints missing a tenant filter:** a parameterized test over the endpoint list, plus a negative case that asserts no cross-tenant row is returned.
- **All parsers mishandling Unicode:** a property or table over representative Unicode classes, not one emoji.
- **All exports mis-escaping a character:** a matrix over the shared escaping helper, plus one end-to-end export.
- **All retries duplicating a write:** a property or fault matrix over idempotency keys.

A bug-class guard should fail for a new member of the class, not only for the reported value. Keep the concrete incident example for readability and add the class guard for breadth.

## Mutation testing

Mutation testing introduces small changes (mutants) into production code and checks whether tests fail. A mutant that survives indicates an assertion or coverage gap; a killed mutant gives evidence that the suite can detect a change.

Use it as a diagnostic:

- run it on a high-risk module or a changed area, not the whole repository by default;
- treat surviving mutants as review questions, not automatic failures;
- ignore equivalent mutants that do not change behavior;
- do not use mutation score as a substitute for a regression that reproduces the actual defect;
- record the tool, version, scope and surviving mutants in the report.

```bash
# Example only: use the project's installed mutation tool and config.
npx stryker run
```

The command and config are tool-specific. Verify the installed package and its current documentation before running.

## Assertion review checklist

- [ ] The assertion names the user-visible or contract outcome.
- [ ] A plausible wrong implementation would fail it.
- [ ] The test fails on the pre-fix revision for the intended reason.
- [ ] Negative cases assert the absence of the wrong outcome, not only an error code.
- [ ] Failure paths cover at least one denied, one dependency-failure and one partial-state mechanism where relevant.
- [ ] Mocks do not replace the boundary under test.
- [ ] No assertion depends on log text, internal call order or a class name.
- [ ] Snapshots are small, reviewed and not the only assertion.
- [ ] The test is deterministic and independent of order.

## Sources

- Stryker Mutator, *What is mutation testing?* (mutants, killed/survived, coverage limitation; checked 2026-12-07): https://stryker-mutator.io/docs/
- PIT Mutation Testing (JVM mutation testing; checked 2026-12-07): https://pitest.org/
- Martin Fowler, *Mocks Aren't Stubs* (test doubles and coupling; checked 2026-12-07): https://martinfowler.com/articles/mocksArentStubs.html
- Google Testing Blog, *Test Sizes* (test-level economics; checked 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- Vitest, *Snapshot Testing* (v5.1.2; snapshot review and update behavior; checked 2026-12-07): https://vitest.dev/guide/snapshot.html
