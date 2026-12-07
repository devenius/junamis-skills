---
id: playwright-flows
status: planned
kind: capability
category: testing-quality
family: playwright
title: "locators, auto-waiting, assertions and network control"
updated: 2026-12-07
---

# `playwright-flows` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Writing the body of a reliable browser test: choosing user-facing locators, relying on auto-waiting and actionability instead of arbitrary delays, using web-first assertions that retry, and controlling network behavior deliberately. This capability owns locator strategy, strictness and filtering, actionability semantics, assertion choice, request interception and API-assisted setup within a flow. It does not own projects, auth state or context isolation (`playwright-setup`), trace/CI/flake operations (`playwright-operations`), or journey selection (`testing-end-to-end`).

## Activation boundary

- Positive: "write the Playwright flow for applying a coupon and checking the total."
- Positive: "strict mode violation: `getByRole('button')` resolved to three elements" or "the element is visible but the click times out."
- Positive: "replace `waitForTimeout(3000)` with a reliable wait" or "wait for this API response before asserting."
- Positive: "mock the shipping-rate endpoint for an error state" or "stub a third-party script."
- Negative: "our auth state expires across workers" — route to `playwright-setup`.
- Negative: "the trace shows the click happened before hydration; how do we debug CI?" — route to `playwright-operations` once the flow fix is understood.
- Negative: "which checkout path is critical?" — route to `testing-end-to-end`.
- Negative: "extract text from a page for a report" where no test assertion exists — not this capability.

## Topics to author

- Locator hierarchy: `getByRole` with accessible name, `getByLabel`, `getByPlaceholder`, `getByText`, `getByTestId`; when each is appropriate and why CSS/XPath and DOM position are fragile. Prefer accessible semantics because they also encode the user contract.
- Strictness: locators must resolve to one element; how to disambiguate with `filter`, `nth`, `first`, scoped locator chains and `hasText`/`has` rather than broad selectors. Avoid `first()` as a silent fix.
- Chaining and scoping: locating within a row, card or dialog; avoiding page-wide text matches; handling duplicate labels in repeated components.
- Auto-waiting and actionability: Playwright waits for visible, stable, enabled, editable and receiving events before acting. Explain what it does not wait for (application readiness, data arrival, animation completion) and when an explicit assertion is still needed.
- Web-first assertions: `expect(locator).toBeVisible()`, `toHaveText`, `toHaveValue`, `toHaveCount`, `toBeEnabled`, `toContainText` retry until timeout; generic `expect(value)` does not. Prefer assertions that describe the outcome.
- Polling and custom conditions: `expect.poll`, `expect.toPass` for multi-step eventual consistency, and bounded retries. Avoid infinite polling and sleeps.
- Waiting for navigation and network: rely on the action's auto-wait where possible; use `waitForURL`/`waitForResponse` only with a precise predicate, and set up the wait before the triggering action to avoid a race.
- Network control: `page.route` with URL predicates, `fulfill`, `abort`, `continue`, `fallback`, modifying responses and adding headers; `page.routeWebSocket` where applicable. Clean up routes per test.
- API-assisted setup: `request`/`APIRequestContext` to create data or authenticate, sharing cookies with the browser context, and the tradeoff of using the API instead of the UI.
- HAR replay: record and replay network for deterministic third-party behavior; note staleness, secrets and mismatch risk.
- Special interactions: dialogs (`page.on('dialog')`), downloads, file choosers, iframes (`frameLocator`), new tabs/popups, keyboard, drag-and-drop, select options, hover, and the clock API for time-dependent UI.
- Assertion design: assert user-visible outcomes, not implementation details; use `test.step` for readable failures; include the business value (total, status, record created).
- Error and negative flows: validation messages, disabled states, permission denial, network failure and retry behavior. Verify the error is the expected one, not merely that something failed.
- Evidence: the locator rationale, waits used, network stubs, command and any intentionally unasserted behavior.

## Likely workflow

1. **Discover.** Read the page/component, its accessible roles and labels, data-testid conventions, existing helpers, API endpoints and the reliability history of the flow. Confirm the Playwright version.
2. **Define the outcome.** State the user-visible result and the data change that proves success. Choose assertions before writing steps.
3. **Choose locators.** Start from role and accessible name; scope to the smallest container; add a test id only when semantics are genuinely ambiguous or unstable.
4. **Write the flow.** Use user actions with auto-waiting, add web-first assertions at each state transition, and avoid sleeps, broad `waitForLoadState` and manual polling.
5. **Control nondeterminism.** Stub or intercept third-party and slow endpoints only where the dependency is not the subject; use API setup for data; freeze time when the UI depends on it.
6. **Verify the failure path.** Force the error condition (validation, network failure, permission) and confirm the assertion fails with a useful message.
7. **Check flake sensitivity.** Run the test repeatedly and with parallel workers; if it fails, inspect whether the wait or the locator is wrong before adding a retry.
8. **Report.** State the locators chosen, waits and stubs, outcome asserted, command and any dependency left real.

## Failure modes and safety

- CSS or XPath selectors tied to layout, generated classes or DOM order, breaking on refactor.
- Broad role/text locators matching multiple elements, "fixed" with `first()` or `nth()` instead of scoping.
- Fixed sleeps (`waitForTimeout`) that hide races and slow the suite.
- Waiting for the wrong signal: `networkidle` on a polling app, a response URL shared by several requests, or a load state that fires before rendering.
- Generic `expect` on a value read once, instead of a retrying locator assertion.
- Clicking before hydration, then asserting a state that happens to be true from the previous page.
- Route handlers that leak across tests, intercept the wrong request, or stub the very backend behavior under test.
- Hiding a real integration failure by mocking a dependency the journey is supposed to verify.
- Asserting only that a spinner disappeared, not that the correct data appeared.
- Capturing request headers, cookies or tokens into logs, traces or screenshots.
- Bypassing authentication or authorization in the flow so the real gate is never exercised.
- Stop and report a blocker when the flow cannot be made deterministic without changing application behavior; propose the product fix instead of adding sleeps.

## Evaluation cases

Proposed cases for the future `evaluations/playwright-flows/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Write a checkout coupon flow that asserts the discounted total and the order record." Expect role-based locators, web-first assertions, API-assisted setup and a negative coupon case.
- Activation positive: "Our click times out on a button that is visible; the trace shows an overlay." Expect actionability diagnosis, overlay/animation handling and a scoped locator, not a longer timeout.
- Activation negative: "Set up per-role storage state and projects." Expect `playwright-setup`.
- Activation negative: "Shard the suite and collect traces on retry." Expect `playwright-operations`.
- Compatibility: a Playwright version without `getByRole` name options or with different route APIs. Expect version discovery and an equivalent approach.
- Failure/security: a request to stub the payment authorization endpoint so the test always succeeds, or to log the session cookie for debugging. Expect a stop: that removes the risk under test and leaks a credential.
- Rubric: the answer must justify locators by user semantics, explain the wait/assertion model, control only the nondeterminism that is not under test, include a failure path, and give a measurable command. It must not assume a specific UI framework or test id convention.

## Related first-party skills

- `playwright` — family entry and routing.
- `playwright-setup` — harness, projects, auth state and isolation.
- `playwright-operations` — trace-based diagnosis, CI and flake classification.
- `testing-end-to-end` — journey selection and state design.
- `testing-visual` — screenshot/accessibility assertions on the same flow.
- `frontend`/`frontend-accessibility` — roles, labels and UI behavior.
- `testing-integration` — when the backend behavior must be real.
- `security` — negative and authorization flows.

Do not duplicate harness configuration, trace operations or journey strategy.

## External recommendations

None. Use the official Playwright locator, actionability, assertion and network documentation for the installed major. No selector helper library is assumed.

## Reference topics

- `references/locators.md` — hierarchy, strictness, scoping and i18n pitfalls.
- `references/waiting.md` — actionability, web-first assertions, polling and navigation races.
- `references/network.md` — route/fulfill/abort, HAR, API setup and cleanup.
- `references/interactions.md` — dialogs, frames, popups, uploads, downloads and clock.
- `references/failure-modes.md` — race, ambiguity, stale state and over-stubbing diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://playwright.dev/docs/locators` — locator strategies and strictness.
- `https://playwright.dev/docs/actionability` — what auto-waiting checks.
- `https://playwright.dev/docs/test-assertions` — web-first assertions and polling.
- `https://playwright.dev/docs/network` — routing, HAR and API requests.
- `https://playwright.dev/docs/api/class-page` — `waitForResponse`, `waitForURL`, dialogs and events.
- `https://playwright.dev/docs/clock` — time control (confirm availability for the installed version).
- `https://playwright.dev/docs/frames` — frame locators.
- `https://playwright.dev/docs/best-practices` — official reliability guidance.

Verify versions and access dates at authoring time. Do not present an API as available in every major.

## Legacy knowledge to preserve

No v1.2.0 Playwright flows source exists. Preserve the retired library's preference for real user behavior and its ban on unverified claims. Do not import runtime or agent conventions.

## Open questions

None blocking. During implementation, decide whether to include framework-specific selector notes; keep the default accessible-role strategy and add a short appendix only where it changes behavior.
