# Journeys

## When to load this reference

Load when selecting which user journeys deserve end-to-end coverage, pruning an existing suite, writing a journey record, or splitting smoke from full runs. Selector design is in [selectors](selectors.md); state and isolation are in [state](state.md).

## 1. What E2E is for

Use E2E for behavior that only the assembled system can prove:

- the authentication handshake, redirects and session expiry;
- routing, middleware, deployment configuration and base paths;
- a real browser capability such as file upload, clipboard, download or keyboard navigation;
- a third-party redirect or sandbox integration;
- persistence across the real API, database and cache;
- a release-blocking business outcome that spans several services.

Do not use E2E to prove a validation branch, a pure mapping, a component state or an API status code. Those are cheaper and more precise below the browser.

## 2. Candidate inventory

Write candidates in user language and score them. Keep the scoring simple enough to defend.

| Candidate | Harm | Likelihood | Lower-level coverage | E2E verdict |
|---|---|---|---|---|
| Returning customer pays an invoice | High: revenue | Medium: payments changed | Cannot prove redirect and persistence | Include |
| Admin removes a member from another tenant | High: access | Low | Authorization unit tests exist, but not the route | Include one denial journey |
| User edits display name | Low | Medium | Component and API tests cover it | Exclude |
| Marketing page renders | Low | High | Static build check | Exclude |
| Password reset via email link | High: access | Medium | Token logic unit-tested; redirect not | Include with sandbox mail |
| CSV export downloads | Medium | Medium | API test covers body | Include only if browser download is the risk |

Scoring dimensions:

| Dimension | Question | Weight |
|---|---|---|
| Harm | What happens if this fails in production? | Highest |
| Blast radius | One user, one tenant, all users? | High |
| Likelihood | Recent change, third party, flag, history? | Medium |
| Detectability | Would lower-level tests catch it? | Negative weight |
| Frequency | Every session or once a year? | Medium |
| Cost | Runtime, environment and data complexity? | Tie-breaker |

The "would we roll back for this?" question is the strongest single filter. If the answer is no, the journey probably belongs lower.

## 3. Journey record

Keep one short record per journey. It is the contract for the test and the review artifact.

| Field | Content |
|---|---|
| Name | User outcome, not endpoint |
| Risk | Harm, blast radius and why E2E is required |
| Preconditions | User, role, tenant, records, flags and environment |
| Setup seam | API, seed, fixture or admin tool used to create state |
| Steps | User-visible actions, not implementation calls |
| Outcome | Persisted state and visible confirmation asserted |
| Denial path | Which forbidden action or cross-tenant read is covered |
| Cleanup | Delete, expire or disposable environment |
| Runtime budget | Expected seconds and shard placement |
| Artifacts | Trace, screenshot, video, server log or request id |
| Owner | Team accountable for the journey |

If the setup seam or cleanup cannot be described, the journey is not ready to automate.

## 4. Coverage placement

| Behavior | Best level | Reason |
|---|---|---|
| Field validation, formatting, pure rules | Unit | Fast and exhaustive |
| Component states, keyboard, focus | Component or browser component test | Precise and cheap |
| API status, error envelope, persistence | Integration or contract | Real boundary without the UI |
| Auth handshake, redirect, cookie | E2E | Crosses framework and browser |
| Cross-service checkout | E2E | Composition is the risk |
| Tenant isolation | Integration plus one E2E denial journey | Prove the filter and the route |
| Visual layout, responsive, theme | Visual regression | Baseline policy |
| Capacity and saturation | Load test | Different question and model |

A journey that duplicates an integration test adds runtime and flake without adding detection. Delete the duplicate, not the cheaper test.

## 5. Pruning an existing suite

1. List every test with its runtime, last failure and owner.
2. Mark tests that assert only page load, internal calls or static copy.
3. Mark tests whose failure is already caught by a lower-level test.
4. Mark tests that have been quarantined or retried for weeks.
5. Keep the smallest set that covers each high-harm outcome and each role boundary.
6. Replace several narrow flows with one representative journey where it does not hide the failure.
7. Re-run the pruned suite and record the runtime and coverage change.

Do not keep a test because "it might catch something". Name the risk or remove it.

## 6. Smoke and full suites

| Suite | Trigger | Contents | Budget |
|---|---|---|---|
| Smoke | Every pull request or merge | Sign-in, one revenue path, one denial path, health of critical integrations | Minutes, not tens of minutes |
| Full | Nightly, release candidate or pre-deploy | All ranked journeys, role matrix, slower third parties | Bounded by the release window |
| Diagnostic | On failure or incident | The failing journey with traces and server logs | One run, retained evidence |

Tag journeys so the split is explicit in code, not in a wiki. A skipped smoke journey is a release risk, not a pass.

## 7. Runtime budget

Set the budget before writing tests:

- measure the current wall-clock time at the CI worker count;
- subtract environment startup and browser install;
- allocate per journey and per shard;
- reserve time for one retry only if the retry is for evidence, not for passing;
- alert when the suite exceeds the budget for a sustained period.

Runtime grows through setup repetition, oversized journeys and shared environments. Fix those before adding workers.

## 8. Review cadence

- After an incident: add or adjust the journey that would have caught it.
- After a feature launch: check whether the journey set still reflects the highest harm.
- Quarterly: retire journeys for removed features and re-score the rest.
- On runner or environment change: re-verify the smoke set and artifact retention.
- On flake review: decide fix, quarantine with expiry, or delete with a reason.

## Sources

- Playwright, *Best Practices* (isolation, user-facing assertions; checked 2026-12-07): https://playwright.dev/docs/best-practices
- Martin Fowler, *The Practical Test Pyramid* (checked 2026-12-07): https://martinfowler.com/articles/practical-test-pyramid.html
- Google Testing Blog, *Test Sizes* (small, medium, large; checked 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- W3C, *WAI-ARIA Authoring Practices Guide* (user-facing semantics; checked 2026-12-07): https://www.w3.org/WAI/ARIA/apg/
