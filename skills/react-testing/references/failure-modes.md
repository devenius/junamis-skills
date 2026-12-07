# React testing failure modes

## When to load this reference

Load when a React test is failing, flaky, order-dependent, contested in review, or passing while the feature is broken. Use it to separate a real defect from a test defect before changing the component or the assertion.

## Triage sequence

1. Run the single test in isolation, then the whole file, then the suite. A pass in isolation and a failure in the suite points to shared state or ordering.
2. Repeat the test several times. A flake that disappears on rerun is still a race; record the run count.
3. Read the failure from the user's point of view: which role, name or text was missing, and why would a user not see it?
4. Check the async boundary: was the interaction awaited, was the query a `findBy*`, did a timer or promise leak?
5. Classify the cause in the table below before editing. Changing the assertion to match the current DOM often hides the regression.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Test breaks when a variable is renamed | Assertion on state, hook calls or internals | Search the test for `result.current`, call counts or class selectors | Rewrite around role, name and visible outcome |
| Test passes but the feature is broken | Assertion cannot fail for the user-visible reason | Mutate the label or error branch and confirm the test fails | Strengthen the assertion; delete assertions with no user effect |
| `getByTestId` everywhere | No stable semantic query, or inaccessible UI | Try `getByRole` with a name and see what fails | Fix semantics first; keep a test ID only with a reason |
| Passes locally, fails in CI | Timezone, locale, clock, network or test order | Freeze time and locale; run in random order | Control time, locale and randomness; isolate module state |
| `waitFor` times out | No assertion inside, or a condition that never becomes true | Replace with `findBy*` on the expected element | Assert the actual condition; do not extend the timeout blindly |
| Assertion runs before the update | Unawaited `user` interaction | Check every `user.*` call is awaited | Await the interaction and the resulting UI change |
| Error text missing | Mock returns a different shape or status | Print the request and response in the handler | Align the handler with the real contract |
| Provider error on render | Missing router, theme, i18n, query or store provider | Render with the production provider composition | Add the missing provider explicitly; do not mock the component |
| Second test fails only after the first | Store, query cache or module singleton not reset | Run the failing test alone | Reset in `afterEach`; remove shared mutable module state |
| Warning appears only in tests | StrictMode effect cleanup bug, suppressed instead of fixed | Keep StrictMode on; read the warning | Make setup idempotent and cleanup symmetric |
| axe passes but keyboard fails | Automated rules cover only part of WCAG | Tab through the component manually | Add keyboard and focus assertions; record the manual check |

## Implementation coupling

- Asserting `useState` values, `result.current`, render counts or hook order couples the test to an implementation the user never sees. Rewrite around visible outcomes.
- Asserting a callback ran three times is only valid when the count is the contract, such as a debounced save. Otherwise assert the effect.
- Class names, tag names, DOM depth and component names change during refactors. They are not behaviour.
- Snapshotting a whole page hides missing labels and removed focus targets. Replace it with explicit assertions.

## Query anti-patterns

- `container.querySelector` and `document.getElementById` bypass the accessibility tree. If no role query exists, the UI may be inaccessible; fix that before adding a test ID.
- Text queries that break under translation are a sign the control lacks an accessible name. Add a name and query by role.
- `getByText` for a button returns the element but does not prove it is operable. Prefer `getByRole("button", { name })`.
- Duplicate matches are usually a real ambiguity for assistive technology. Scope with `within(region)` or tighten the name rather than using `getAllBy*[0]`.
- Querying a loading spinner by class makes the test depend on styling. Assert the status role or visible label.

## Async and timer flake

- Sleeping with a real timeout is nondeterministic and slow. Use `findBy*` or `waitFor` around a specific assertion.
- `waitFor(() => {})` proves nothing. It must contain an assertion that can fail.
- Mixing fake timers with unresolved real network promises deadlocks. Use MSW delays, or advance the mock clock consistently.
- Configure `user-event` with the same clock (`advanceTimers`) or interactions hang.
- Restore real timers in `finally` or `afterEach`, including on failure.
- Assert a spinner by timing only when it is part of the contract and reachable.

## Mock drift

- Mocking an internal data module proves the mock works, not that the server contract holds. Move the mock to the network boundary.
- A handler that returns a hand-written shape drifts from the API. Derive fixtures from the contract or keep a small, reviewed schema check.
- Asserting every internal call makes refactors fail for no user reason. Assert method, path and required body only when the request is part of the contract.
- An MSW major may change import specifiers and handler APIs. Verify the installed major before copying an example.
- Unhandled requests should fail the test; otherwise a missing handler silently reaches the network.

## Provider mismatch and state leakage

- A test that renders without the production router, theme, i18n, query client or store proves a component that users never see.
- A helper that always wraps the full app shell hides which dependency is under test. Accept overrides and render the smallest realistic composition.
- Query caches, stores and module singletons persist between tests. Reset them in `afterEach`; remove shared mutable module state.
- Test order changes results when state leaks. Run the file in random order to confirm isolation.
- A provider default that silently works in development hides a missing provider. Fail loudly in the component and test the failure.

## StrictMode, Suspense and hydration

- Removing StrictMode or suppressing its warning hides an effect cleanup or ref cleanup defect. Fix the effect and keep StrictMode enabled.
- React 19 expects the async form of `act`; a missing `IS_REACT_ACT_ENVIRONMENT` produces warnings and unreliable updates.
- A Suspense test that only awaits the final content does not prove the fallback or pending state. Assert both, and keep the trigger usable.
- Waiting for a CSS animation duration is flaky. Assert the committed UI and `aria-busy` changes.
- A hydration smoke test must fail on console errors. Suppressing hydration warnings defeats it.

## Accessibility theater

- axe is a supplement. It finds only a subset of WCAG issues and cannot prove keyboard operation, focus order or announcements.
- Running axe only on the initial render misses dialogs, error states and empty states. Run it on each meaningful state.
- `color-contrast` is unreliable under jsdom. Verify contrast in a real browser or with design tokens.
- A focus-trap test must assert that Tab past the last control stays inside and Shift+Tab from the first stays inside.
- Record the browser and assistive-technology checks that were done manually; do not present an axe pass as a full audit.

## Unsafe fixtures and secrets

- Never commit real credentials, tokens, customer data or production URLs. Use ephemeral identities and synthetic data.
- Do not log secrets in failure output or snapshots.
- Scan new fixtures before committing. If a secret was exposed, remove it and rotate it; deleting the file is not enough.
- Mock the auth boundary instead of using a staging admin account in a test.

## Quarantine and reporting

Quarantine a flaky test only with an owner, a linked failure and a fix date. Deleting it silently removes the risk signal. Report `blocked` when the runner, DOM environment, browser or deterministic control is unavailable, and state the scenario that remains unverified.

## Sources

- React, *`act`* (checked 2026-12-07): https://react.dev/reference/react/act
- React, *`<StrictMode>`* (checked 2026-12-07): https://react.dev/reference/react/StrictMode
- Testing Library, *About Queries* (page last updated 2026-12-05; checked 2026-12-07): https://testing-library.com/docs/queries/about/
- Testing Library, *user-event introduction* (v14 docs; page last updated 2023-11-23; checked 2026-12-07): https://testing-library.com/docs/user-event/intro
- MSW, *Introduction* and *Mocking responses* (docs updated 2026-10-03; checked 2026-12-07): https://mswjs.io/docs/
- Deque, *axe-core* README (axe-core 4.14.1 checked 2026-12-07; jsdom limitations): https://github.com/dequelabs/axe-core
