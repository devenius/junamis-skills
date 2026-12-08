# Regression-testing failure modes

## When to load this reference

Load when a regression test is green but the defect returns, when a test passes before the fix, when CI selection misses a broken module, or when snapshots and suite growth are absorbing change. Use it to classify the defect before editing the test or the product.

## Triage sequence

1. **Was there a red observation?** If the test never failed on the unfixed revision, the reproduction is unproven.
2. **Does the failure message describe the defect?** A setup error is not a red observation.
3. **Is the test at the right level?** An over-mocked unit test may pass while the real boundary is broken.
4. **Would a wrong fix pass?** Re-break the fix and confirm the test fails.
5. **Does the gate run this test?** A good test outside the selected suite protects nothing.
6. **Is the test still relevant?** Removed behavior and duplicated incidents produce permanent noise.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Test passes on the pre-fix revision | Wrong path, over-mocked approximation or test written after the fix | Check out the unfixed revision and rerun | Rewrite at the boundary that fails; observe red |
| Test fails for the wrong reason | Setup error, missing fixture or unrelated assertion | Read the failure stack and message | Fix the setup before judging the assertion |
| Bug returns despite a green test | Assertion cannot fail or does not cover the class | Re-break the fix; inspect the assertion | Strengthen the assertion; add class coverage |
| Fix works only for the reported input | Overfit reproduction | Try a nearby input, role or locale | Add a matrix or property |
| Shared helper still wrong | Symptom patched at the call site | Search other callers | Fix the helper and test it directly |
| Green PR, production regression | Selection skipped the module | Compare selected tests with changed files | Add dependency/risk rule and a full-suite fallback |
| Snapshot diff accepted silently | Update mode or bulk approval | Review the snapshot change | Reject; replace with explicit assertions |
| Suite slows without new detection | Near-duplicate regressions | List tests added per incident | Deduplicate; keep one per class |
| Quarantined test disappears | No owner or expiry | Search for skipped/disabled tests | Assign owner, link issue, set expiry |
| Production data in evidence | Unsafe reproduction | Inspect fixtures, logs, screenshots | Remove, rotate and replace with synthetic data |

## False regressions

A false regression is a test that claims to protect a defect but cannot:

- **Written after the fix without a red run.** It may pass for an unrelated reason, or never exercise the broken path.
- **Assertion matches the buggy output.** The test encodes the current behavior instead of the contract.
- **Over-mocked boundary.** The mock returns the expected result while the real provider, database or serializer differs.
- **Wrong level.** A unit test proves a predicate but not the wiring that failed.
- **Overfit input.** Only the exact reported string, tenant or sequence is covered; the class remains open.
- **Flaky reproduction.** The test sometimes fails for timing or order, not for the defect.
- **Skipped test.** The regression is present but disabled, filtered or excluded from the gate.

Recovery: return to the unfixed revision, reproduce the defect at the boundary that fails, and make the assertion fail for the intended reason before fixing the code.

## Overfitting and bug classes

One incident often represents a class:

| Incident | Class guard |
|---|---|
| One endpoint missed a tenant filter | Parameterized test over all endpoints plus a negative cross-tenant case |
| One parser mishandled Unicode | Property or table over Unicode classes |
| One export mis-escaped an apostrophe | Shared-helper matrix plus one end-to-end export |
| One retry duplicated a write | Fault matrix over duplicate delivery and idempotency keys |
| One locale showed the wrong date | Matrix over supported locales and timezones |

Keep the concrete incident test for readability. Add the class guard where the pattern repeats. Do not explode the suite into every permutation; choose distinct mechanisms.

## Snapshot absorption

Snapshots can hide regressions when a reviewer accepts a diff without reading it.

- Never run update mode automatically in CI. New snapshots should fail and be reviewed in a pull request.
- A large snapshot diff is a review item, not a formality. Check labels, roles, focus targets, error text and removed content.
- Prefer explicit assertions for behavior and accessible names. Use snapshots for small, stable serialization.
- Do not snapshot a whole page when a role, name or text assertion can prove the contract.
- If a snapshot is intentionally updated, record why in the pull request and link the design or copy change.
- Review snapshot deletions; a removed snapshot may mean a removed test.

## Suite bloat

A regression suite grows one incident at a time and can become slow without becoming stronger.

| Smell | Cost | Fix |
|---|---|---|
| Many near-duplicate tests for one incident | Runtime and maintenance | Keep one per mechanism plus boundary examples |
| Tests for removed behavior | False failures and confusion | Delete or rewrite against current behavior |
| Broad end-to-end tests for logic defects | Slow feedback and flake | Move to the lowest level that catches the defect |
| Oversized fixtures copied per test | Slow setup and memory | Build the minimal fixture per test |
| Assertions on internal calls | Refactors break tests without behavior change | Assert the contract outcome |
| Permanent quarantine | Hidden risk | Owner, linked issue and expiry |

Prune during the incident review, not in a separate cleanup nobody owns. A regression test should earn its runtime.

## Selection and gate failures

- **Zero selected tests:** a code change with no matching tests should fail closed or require an explicit override.
- **Stale dependency graph:** generated code, dynamic imports or a build change can hide consumers. Add path rules and periodic full runs.
- **Risk tag drift:** an auth or payment path loses its tag and drops out of the gate. Review tags when critical paths change.
- **Required check bypass:** an override or admin merge skips the gate. Record the exception and add the missing test afterward.
- **Retry-masked flake:** the first failure is lost. Capture it before retry and fix the cause.
- **Quarantine without replacement:** the defect class is no longer covered. Add a lower-level guard or keep a tracked skip.

## Unsafe reproduction

Never reproduce a destructive, privacy-sensitive or authorization defect against production or shared staging. Use a synthetic tenant, sandbox credentials, a reversible environment and redacted evidence. If a secret or personal record was exposed, remove it, rotate the secret and follow the security process; deleting the file is not enough.

## Reporting a blocked regression

Report `blocked` when:

- the failing revision, logs or exact input cannot be obtained;
- a safe environment for the reproduction is unavailable;
- the runner cannot select or run the relevant suite;
- the defect depends on production-only data that cannot be synthesized;
- the fix cannot be reverted to prove sensitivity.

State what is known, what was attempted, what evidence is missing and the highest-confidence fallback. Do not claim the defect is fixed without a failing-then-passing observation.

## Sources

- Martin Fowler, *Eradicating Non-Determinism in Tests* (2011-04-14; flake, isolation and quarantine; checked 2026-12-07): https://martinfowler.com/articles/nonDeterminism.html
- Martin Fowler, *Test Pyramid* (level selection and suite shape; checked 2026-12-07): https://martinfowler.com/bliki/TestPyramid.html
- Google Testing Blog, *Test Sizes* (small/medium/large economics; checked 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- Stryker Mutator, *What is mutation testing?* (assertion strength; checked 2026-12-07): https://stryker-mutator.io/docs/
- Jest, *CLI Options* (30.5; changed-test selection and `--ci` snapshot behavior; checked 2026-12-07): https://jestjs.io/docs/cli
- Vitest, *Running Only Affected Tests* (v5.1.2; selection caveats; checked 2026-12-07): https://vitest.dev/guide/recipes/affected-tests.html
