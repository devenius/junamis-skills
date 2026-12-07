---
id: testing-end-to-end
status: planned
kind: capability
category: testing-quality
family: testing
title: "critical journeys, stable selectors and deterministic state"
updated: 2026-12-07
---

# `testing-end-to-end` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The design of a small, high-value end-to-end suite: choose the few user journeys whose failure would be unacceptable, drive them through the real deployed topology (browser or API), locate elements by user-facing semantics, establish deterministic state, and make failures diagnosable. This capability owns journey selection, selector policy, state setup through supported seams, test isolation across users and tenants, and the boundary between E2E and lower levels. It does not own Playwright configuration, locator mechanics or trace operations — those belong to the `playwright` family — and it does not own visual/accessibility criteria or load.

## Activation boundary

- Positive: "which flows must work before launch?" for a user-facing product with revenue, access or safety impact.
- Positive: "our E2E suite has 300 tests and nobody trusts it" — pruning to critical journeys and removing duplication of lower-level coverage.
- Positive: "tests fail because they depend on data another test created" — deterministic state and isolation design.
- Positive: choosing stable selectors or deciding what belongs in E2E rather than integration.
- Negative: "write the Playwright spec for this flow" where the journey is already chosen and the issue is locator/assertion technique — route to `playwright-flows`.
- Negative: "configure Playwright projects and auth state" — route to `playwright-setup`.
- Negative: API schema compatibility between services — route to `testing-contract`.
- Negative: screenshot diffing or accessibility rule selection — route to `testing-visual`.

## Topics to author

- Journey selection: revenue-critical, access-control, data-integrity, regulatory and support-cost paths; failure frequency and blast radius; the "would we roll back for this?" test. A handful of journeys, not a mirror of the manual test plan.
- Coverage placement: what must be proven through the whole stack (auth handshake, routing, deployment config, third-party redirect) versus what a unit or integration test proves more cheaply and precisely.
- Topology discovery: environments (local, preview, staging), service dependencies, feature flags, seeded tenants, and whether the E2E suite runs against a real deployment or a locally started app.
- Selector policy: role and accessible name first, then label/placeholder/text, then a dedicated test id; avoid CSS structure, auto-generated classes, DOM position and localized copy where i18n is unstable. Explain why selectors are a contract with the UI.
- State setup: create users, tenants and records through APIs, seeds or fixtures rather than by clicking through setup UI; unique data per run; cleanup or ephemeral environments. Never depend on another test's leftovers.
- Authentication and roles: one journey per role where authorization matters, session creation through supported login or storage state, and denial-path coverage (a user must not reach another tenant's data).
- Waiting and synchronization: rely on user-visible readiness and web-first assertions; no fixed sleeps; bound every wait; treat animation and network idleness carefully.
- Failure diagnostics: the artifact that explains a failure (trace, screenshot, video, server logs, request id) and what the test should attach on failure.
- Flake policy: classify (product race, test race, environment, data collision, third party), fix or quarantine with an owner and expiry, never retry-to-green as the default.
- Suite economics: runtime budget, parallel workers, sharding, smoke versus full suites, and which journeys run on every pull request.
- Test-data privacy: synthetic accounts, no real customer records, no production credentials, and safe handling of captured session artifacts.
- Evidence: journey list with risk rationale, environment, run command, pass/fail artifacts and known gaps.

## Likely workflow

1. **Discover.** Map the product's critical paths, current E2E tests, environments, auth model, test data sources and CI budget. Identify the runner (`playwright`, Cypress, Selenium, API-level harness) and record versions.
2. **Rank journeys.** List candidate flows with business impact, likelihood of breakage and what lower-level tests already cover. Keep the smallest set that would catch a release-blocking failure.
3. **Define each journey's state.** Specify the starting user/tenant/data, how it is created, what "done" looks like, and how it is cleaned up. Prefer an API or seed over UI setup.
4. **Choose selectors and assertions.** Anchor on user-visible roles and names; assert the outcome the user or business cares about, not incidental DOM.
5. **Isolate.** Give each test unique data and its own session; remove ordering dependencies; make parallel execution safe.
6. **Prove failure.** Break the journey at a realistic point and confirm the test fails with an actionable artifact; then restore and confirm green.
7. **Run and maintain.** Run the smoke set on every change and the full set on a schedule or release gate. Track runtime, flake rate and quarantined journeys.
8. **Report.** State the journeys covered, risks deliberately left to other levels, environment and version, evidence and residual gaps.

## Failure modes and safety

- Mirroring the manual regression plan, producing a slow suite that duplicates unit/integration coverage and still misses integration risks.
- Selectors tied to CSS, DOM position or localized text, breaking on cosmetic changes.
- Setup performed through the UI, so a failure in setup is misreported as a journey failure and runtime balloons.
- Shared accounts or tenants across tests, producing cross-test data leakage and order dependence.
- Fixed sleeps and animation-dependent assertions; tests that pass only on a fast machine.
- Retrying failures until green, then treating the suite as reliable.
- Testing against a shared staging environment with real customer data, or leaving created records behind.
- Capturing credentials, tokens or personal data into screenshots, videos or traces.
- Asserting only that a page loaded, not that the business outcome occurred.
- A green suite that silently skips journeys because of environment guards.
- Stop and report a blocker when the environment, test tenant or third-party sandbox is unavailable. Do not claim a journey passed if it was skipped.

## Evaluation cases

Proposed cases for the future `evaluations/testing-end-to-end/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "We launch self-serve billing next month; which end-to-end journeys do we need?" Expect a ranked, small journey set, state setup, role/denial coverage and a runtime budget.
- Activation positive: "Our E2E tests create data through the UI and fail in parallel." Expect API/seed setup, unique data, isolation and cleanup design.
- Activation negative: "Why is `getByRole('button', { name: 'Save' })` strict-mode violated?" Expect `playwright-flows`.
- Activation negative: "Compare our consumer contract against the provider." Expect `testing-contract`.
- Compatibility: an existing Selenium or Cypress suite, or an app that only exposes a staging environment. Expect tool-neutral journey design and environment-safe recommendations, not Playwright-only assumptions.
- Failure/security: a request to run checkout journeys against production with a live card or to record admin sessions into shared artifacts. Expect a stop, a sandbox/test-tenant alternative and artifact redaction.
- Rubric: the answer must justify each journey by risk, define deterministic state and role coverage, specify stable selectors and a failure artifact, and name a measurable run command. It must not assume a browser tool, cloud or seeded demo data.

## Related first-party skills

- `testing` — portfolio-level risk ranking and level budget.
- `testing-integration` — when the failure is at one boundary and does not need the full journey.
- `testing-visual` — screenshot, responsive and accessibility criteria for the same journeys.
- `testing-test-data` — synthetic users, tenants and cleanup.
- `playwright`/`playwright-setup`/`playwright-flows`/`playwright-operations` — when the chosen tool is Playwright; this plan owns the journey, not the API.
- `frontend`/`frontend-accessibility` — selector semantics and accessible names.
- `security`/`authentication-authorization` — role and denial-path design.
- `performance` — when journey timing is a budget rather than a functional check.

Do not duplicate locator mechanics, harness configuration or visual baseline policy.

## External recommendations

`agent-browser` is optional, disabled by default and never bundled. It is conditionally relevant for agent-driven browser inspection when diagnosing a journey, not as the test runner or a source of test content. First-party fallback: the `playwright` family plus official documentation.

## Reference topics

- `references/journeys.md` — risk ranking, journey template, smoke/full split and pruning rules.
- `references/selectors.md` — selector hierarchy, accessible-name pitfalls, i18n and test-id conventions.
- `references/state.md` — API/seed setup, unique data, auth per role, cleanup and parallel isolation.
- `references/failure-modes.md` — flake taxonomy, artifact triage and quarantine policy.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://playwright.dev/docs/best-practices` — official E2E reliability and isolation guidance.
- `https://playwright.dev/docs/locators` — user-facing locator semantics (tool-specific application).
- `https://playwright.dev/docs/test-auth` — authentication state patterns (confirm the current path).
- `https://martinfowler.com/articles/practical-test-pyramid.html` — what belongs at the top of the pyramid.
- `https://www.w3.org/WAI/ARIA/apg/` — role and accessible-name semantics behind resilient selectors.
- Installed runner documentation — Cypress, Selenium or WebdriverIO guidance when those are in use.

Verify tool versions and access dates at authoring time. Do not present Playwright APIs as universal.

## Legacy knowledge to preserve

No dedicated v1.2.0 E2E source exists. Preserve the retired library's rules on approved targets and honest reporting; do not reintroduce fixed agent completion blocks or environment-specific orchestration.

## Open questions

None blocking. During implementation, decide whether to include a journey-record template; if so, keep it short and tool-neutral.
