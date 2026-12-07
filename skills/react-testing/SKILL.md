---
name: react-testing
description: "Design and write deterministic React component, hook and integration tests around user-visible behavior, async UI, providers, network boundaries and accessibility. Use when adding tests, replacing implementation-coupled tests, or verifying Suspense, transitions, forms and dialogs. Does not own test strategy, E2E topology or generic accessibility auditing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react
  category: web-frontend
  kind: capability
---

# React testing

A React test earns its keep when it fails for a user-visible reason. Query the accessibility tree, interact as a person would, control time and network, and assert what changed on screen.

## Purpose and activation

Activate when the task is to:

- add or repair tests for a component's rendering, validation, interaction or error recovery;
- replace tests that assert internal state, hook calls, class names or DOM shape with behavior-first tests;
- test async UI: loading, pending, success, empty, error and retry;
- test a component that needs router, theme, i18n, query client or store providers;
- verify keyboard access, focus movement, announcements or automated accessibility checks for a React component;
- reproduce a Suspense, transition or hydration issue in a deterministic test.

Outcome: tests at the smallest level that proves the behavior, using stable accessible queries and controlled async, plus a clear statement of what remains unverified.

## When not to use

- The task is the overall test pyramid, coverage gates, fixture policy, contract or load testing: use `testing` (planned) and its capabilities.
- The task is a cross-service checkout flow in a real browser: use the project's E2E skill and `testing`; this skill covers component and integration boundaries.
- The production page has a hydration mismatch: use `react-rendering`; a test may reproduce it, but the fix is rendering correctness.
- The task is to profile render cost: use `react-performance`.
- The task is a WCAG audit of the whole product: use `frontend-accessibility`; automated component checks are one input.
- The task is to choose state ownership or a data-fetching library: use `react-state` or the framework/data skill.
- The component has no stable behavior contract yet: define the states and interactions first; testing an unsettled design bakes in churn.

## Project discovery

Establish before writing tests:

1. **Runner and environment.** Test runner and version, DOM environment (`jsdom`, `happy-dom`, real browser), transform, setup files and globals. Read the manifest and config, not convention.
2. **React and library versions.** React major, `@testing-library/react`, `@testing-library/user-event`, `jest-dom`, network mock and axe integration. APIs differ by major; do not code from memory.
3. **Existing conventions.** Test file location and naming, `renderWithProviders`, fixture factories, MSW handlers, fake-timer policy, cleanup and CI commands.
4. **Component contract.** Props, states, events, accessible names, error copy, focus rules and which providers the consumers supply. Read the component and one real consumer.
5. **Boundaries.** What is real in tests (router, i18n, store), what is mocked (network, clock, platform) and which module mocks already exist.
6. **Acceptance criteria.** The behaviors to prove, required loading/empty/error/keyboard scenarios, and what can only be checked in a browser.

If the runner cannot render the component with its real providers, fix the harness before adding assertions.

## Workflow

1. **Choose the smallest level.** Pure function or reducer for logic; hook test for a reusable hook contract; component test for render and interaction; integration test for providers, routing and network coordination; browser test for focus, layout, clipboard, IME or real navigation.
2. **Write the behavior contract.** For each state list what the user sees, what they can do and what is announced. Include happy path, loading, empty, error, unauthorized and retry where applicable. Add one regression case for the reported bug.
3. **Set up realism.** Render with the providers production uses. Mock at the network or platform boundary, not internal modules. Reset stores, caches and global state per test.
4. **Query as a user.** Prefer `getByRole` with an accessible `name`, then `getByLabelText`, then visible text and display value. Use `getByTestId` only when no semantic query is stable. Do not query by class, tag or component internals.
5. **Interact as a user.** Create `userEvent.setup()` before render, await every interaction, and use keyboard sequences for keyboard behavior. Use `fireEvent` only for an event `user-event` cannot express, and say why.
6. **Make async deterministic.** Await `findBy*` or `waitFor` on the actual condition. Use fake timers only for debounce, interval or scheduled work, advance them explicitly, and restore real timers before network promises. Never sleep.
7. **Assert observable outcomes.** Assert visible text, roles, accessible names, focus, disabled/pending state and emitted callbacks at the contract boundary. Avoid asserting state variables, render counts or hook internals.
8. **Add accessibility checks.** Assert names, roles, focus order, keyboard operation and live-region announcements for interactive components. Run the project's axe integration as a supplement, not a substitute for keyboard review.
9. **Verify and report.** Run the focused file, then the full test command and type check. Report pass/fail evidence, skipped or flaky cases, manual checks and remaining gaps.

### Test-level selection

| Level | Proves | Avoid when |
|---|---|---|
| Pure function/reducer | Branching logic and data transforms | The behavior depends on rendering or browser APIs |
| Hook (`renderHook`) | A reusable hook's public return and effects | The hook is an implementation detail of one component |
| Component | Render output, labels, events, local state and focus | The component cannot work without app-level providers |
| Integration | Providers, routing, data fetching, error and retry flows | A single pure unit can prove the same rule |
| Browser/E2E | Real focus, layout, clipboard, navigation and cross-boundary flows | The behavior is already covered at a lower level |

### Query and interaction rules

- `getByRole('button', { name: /save/i })` is the default for interactive elements. If no role query works, the UI may be inaccessible; fix the UI before adding a test ID.
- `findBy*` retries until the default timeout (1000 ms in Testing Library v16) and rejects on zero or multiple matches. Prefer it over a manual retry loop.
- `waitFor` must contain an assertion that can fail. A bare `waitFor(() => {})` proves nothing.
- `user-event` performs visibility and interactability checks and fires the full event sequence. `fireEvent` dispatches one synthetic event and can pass on UI a user could not operate.
- Await every `user.click`, `user.type`, `user.keyboard`, `user.tab` and `user.pointer`. Unawaited interactions leak updates into the next assertion.
- Assert the result the user experiences, not that a callback ran three times, unless the call count is the contract (for example, a debounced save).

### Async, timers and Suspense

- For a resolved request, assert the pending state first, then `await screen.findByRole(...)` for the final content.
- For a rejected request, use a per-test error response and assert the visible error plus retry behavior. Do not assert only a console message.
- Fake timers: install before the interaction that schedules work, advance with the runner API (`vi.advanceTimersByTime` or `jest.advanceTimersByTime`), flush promises with the runner's act-aware helper, then restore.
- Do not combine fake timers with real network promises unless the mock network is also advanced deterministically. MSW response delays are usually easier than fake timers.
- Suspense: assert the fallback, the pending indicator (`aria-busy`, status role or visible label), then eventual content. Keep the triggering control usable; verify that typing or navigation is not blocked.
- Transitions: wrap the interaction that starts the transition, then assert the pending state and the settled state. Avoid waiting for CSS animation duration; assert the committed UI instead.
- React Testing Library wraps render and events in `act`. Manual `act` is for custom renderers or direct `root.render`; React 19 expects the async form and warns when `IS_REACT_ACT_ENVIRONMENT` is missing.

### Providers, stores and network

- Keep a shared `renderWithProviders` helper explicit: compose router, theme, i18n, query client and store, accept overrides, and return the user instance. Do not hide the dependency under test behind a provider soup.
- Reset query caches, stores and module-level singletons in `afterEach`; otherwise test order changes results.
- MSW: start the server in `beforeAll`, reset handlers after each test, close in `afterAll`, and make unhandled requests fail the test. Add per-test handlers for success, empty, error, latency and unauthorized responses.
- Assert the request the UI should make (method, path, relevant body) only when the request is part of the contract. Do not assert every internal call.
- Mock at the network boundary (MSW or the project's equivalent), not by replacing an internal data module. A module mock drifts from the server contract and proves only that the mock works.
- An MSW major may change import specifiers and handler APIs; verify the installed major (v3 documentation uses `msw/http`) instead of copying a v2 example.

### Accessibility and SSR checks

- Assert accessible names and roles for controls, images, dialogs and live regions. Use `jest-dom` matchers such as `toHaveAccessibleName`, `toHaveFocus`, `toBeDisabled` and `toHaveAttribute`.
- Test keyboard-only operation: tab to the control, activate with Enter/Space, move through a dialog, close with Escape and confirm focus returns. Tab order and focus traps cannot be fully proven by jsdom.
- Run axe on the rendered state, including dialogs and error states, not only the initial render. Treat violations as defects; record incomplete results for manual review.
- Automated rules find only a subset of WCAG issues (axe-core reports an average of 57% on its own rule set), and `color-contrast` does not work reliably in jsdom. Pair axe with keyboard and browser checks.
- For SSR/hydration smoke tests, render with the framework's server API, hydrate the same markup and fail on hydration console errors. Use a real browser when the framework streams or uses Server Components.

### Snapshots and flake control

- Use snapshots only for small, stable serialization whose full diff a reviewer will read. Prefer explicit assertions for behavior and accessible names.
- Review every snapshot change; a large accepted snapshot can hide broken markup, missing labels and removed focus targets.
- Control time, randomness, locale and network. Isolate module state. Keep tests parallel-safe. A test that passes only in a fixed order is broken.
- Run a new or changed test in isolation and with the full file before claiming it passes. Repeat a suspicious async test several times to expose races.

## Correctness, security and operations

**Correctness.** Tests must fail when the user-visible behavior breaks. Check the mutation: temporarily break the label, validation or error branch and confirm the test fails, then restore. Assert both the positive outcome and the absence of the wrong outcome where relevant.

**Security.** Never commit real credentials, tokens, customer data or production URLs to fixtures. Use ephemeral test identities, mocked auth boundaries and synthetic data. Do not log secrets in failures or snapshots. Scan new fixtures before committing.

**Performance.** Keep unit and component tests fast; reserve browser tests for behavior that needs a browser. Avoid arbitrary sleeps and oversized snapshots. Do not use the profiler as a correctness oracle.

**Operations.** Make failures diagnosable: name the scenario, keep the assertion message specific and record the command. Quarantine a flaky test only with an owner and a fix date; deleting it silently hides a real risk.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Test asserts state, hook calls or class names | Rewrite around role, name, visible outcome and focus; delete assertions that cannot affect a user |
| `getByTestId` used for everything | Replace with role/label queries; fix missing semantics in the component |
| Arbitrary sleep or bare `waitFor` | Replace with `findBy*` or `waitFor` around a specific assertion; use fake timers only for scheduled work |
| Unawaited user interaction | Await the event and the resulting UI change; rerun the file in isolation |
| Fake timers mixed with real promises | Advance the mock clock and flush promises, or remove fake timers and use network delays |
| Internal module mock drifts from the API | Move the mock to the network boundary and assert the real request/response contract |
| Missing or different provider | Use the production provider composition; add the missing dependency explicitly |
| Store or cache leaks between tests | Reset in `afterEach`; remove shared mutable module state; randomize order to confirm |
| StrictMode warning suppressed | Fix effect cleanup or ref cleanup; keep StrictMode enabled in tests |
| Axe passes with no keyboard test | Add tab/activation/focus assertions; record the manual browser check |
| Oversized snapshot accepted | Delete it, assert the contract explicitly, review markup and labels |
| Real credentials or PII in fixtures | Remove and rotate exposed secrets, replace with synthetic identity, run secret scanning |
| Blocked or unverified work | State the missing runner, browser, environment or deterministic control and what remains unknown |

## Verification and completion criteria

Use the project's commands and record exact output:

- Focused run: the runner command for one file, for example `pnpm test <path>` or `pnpm vitest run <path>`; use the script that actually exists.
- Full run: the project's test command, then its type-check and lint commands.
- Accessibility: axe output path or summary, plus the keyboard/focus scenarios checked manually.
- Browser-only checks: the project's browser runner command and the scenario covered; label it not run if unavailable.
- Mutation check: one deliberate behavior break observed to fail the new test, then restored.

Complete when:

- every test name describes a user scenario and every assertion checks an observable outcome;
- loading, empty, error, unauthorized and retry paths are covered where they exist;
- queries are semantic and interactions use awaited `user-event` flows;
- async is deterministic, with no sleeps, unawaited events or leaked timers;
- providers and network mocks match production boundaries, and state is reset between tests;
- accessibility assertions and the manual keyboard check are recorded;
- no secret or real customer data appears in fixtures, output or snapshots;
- the focused and full commands passed on a real run, or the report clearly marks what did not run.

## Related first-party skills

This capability is independently usable; load only what the task needs and do not require the whole React family.

- `react` — family entry point when the testing question is broad or the stack is unclear.
- `react-components` — component contracts, controlled inputs and accessible composition to test.
- `react-hooks` — effect cleanup, subscriptions and StrictMode behavior.
- `react-state` — reducer, context and external-store reset and isolation tests.
- `react-rendering` — hydration, Suspense and transition correctness under test.
- `react-performance` — profiler scenarios and performance regression, not correctness tests.
- `testing` (planned) — test strategy, fixture policy, coverage and CI topology.
- `frontend-testing` (planned) — browser compatibility, visual regression and cross-page flows.
- `frontend-accessibility` — accessibility standard, manual audit method and assistive-technology expectations.
- `typescript` — typed test helpers, fixture factories and API contracts.
- `security-secrets` (planned) — secret handling and incident response when a credential is exposed. Report the gap if unavailable.

## External recommendations

None for this capability. The React family records an optional `vercel-react` recommendation; do not load or bundle it for a testing task unless the user explicitly opts in, its license is checked and its version matches the project. First-party fallback: this skill, its references and the official Testing Library and React documentation.

## Sources

- React, *React Versions* (latest 19.3; released 2026-09-09; checked 2026-12-07): https://react.dev/versions
- React, *`act`* (checked 2026-12-07; async form, `IS_REACT_ACT_ENVIRONMENT`, Testing Library note): https://react.dev/reference/react/act
- React, *`<StrictMode>`* (checked 2026-12-07; double render, effect and ref cleanup checks): https://react.dev/reference/react/StrictMode
- React, *React 19.3* (2026-09-09; StrictMode double-invokes effects during hydration; checked 2026-12-07): https://react.dev/blog/2026/09/09/react-19-3
- Testing Library, *React Testing Library introduction* (page last updated 2024-06-03; checked 2026-12-07): https://testing-library.com/docs/react-testing-library/intro/
- Testing Library, *About Queries* (page last updated 2026-12-05; checked 2026-12-07; query priority and `findBy` timeout): https://testing-library.com/docs/queries/about/
- Testing Library, *user-event introduction* (v14 docs; page last updated 2023-11-23; checked 2026-12-07): https://testing-library.com/docs/user-event/intro
- MSW, *Introduction* and *Mocking responses* (docs updated 2026-10-03; checked 2026-12-07): https://mswjs.io/docs/
- Deque, *axe-core* README (axe-core 4.14.1 checked 2026-12-07; MPL-2.0; average 57% of WCAG issues; jsdom limitations): https://github.com/dequelabs/axe-core
- npm registry, latest at 2026-12-07: `@testing-library/react` 16.3.3, `@testing-library/user-event` 14.6.14, `msw` 3.0.9, `axe-core` 4.14.1, `vitest` 5.1.2, `jest` 30.5.2, `jsdom` 31.0.1: https://registry.npmjs.org/@testing-library%2freact/latest

Version-dependent note: runner globals, `act` behavior, MSW import paths, `findBy` timeouts and axe rules change by major. Verify the installed version before copying an API example.

## Reference map

- `references/implementation.md` — test-level table, behavior contract worksheet, query and interaction recipes, provider helper, MSW scenario matrix, async and timer recipes, axe/SSR checks and a test report template. Load when writing or reviewing tests.
- `references/failure-modes.md` — flake triage, implementation coupling, mock drift, provider mismatch, state leakage, StrictMode suppression, accessibility theater and unsafe fixtures. Load when tests are failing, flaky or contested.
- `references/sources.md` — verified facts, version gates and citation format for React, Testing Library, user-event, MSW and axe-core. Load when a claim depends on a version or date.
