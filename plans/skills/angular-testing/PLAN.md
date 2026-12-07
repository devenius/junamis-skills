---
id: angular-testing
status: planned
kind: capability
category: web-frontend
family: angular
title: "Build Angular applications using version-appropriate architecture: TestBed, component harnesses and integration"
updated: 2026-12-07
---

# `angular-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own **Angular-specific verification**: `TestBed` setup, standalone component testing, fixture lifecycle and change detection, HTTP testing, router testing, component harnesses, async/fake-time handling, signal/effect assertions and DOM accessibility checks. It covers the harness and the scenarios Angular applications need.

It does not own test pyramid, fixtures, contract/load testing or CI topology (`testing`, `testing-*`), generic accessibility auditing (`frontend-accessibility`), reactivity design (`angular-reactivity`), service/route architecture (`angular-services`, `angular-routing`) or E2E tooling. It verifies those designs and reports failures.

## Activation boundary

- Positive: "Write TestBed tests for a standalone component with signal inputs, an HTTP service and a router link." The task is Angular component/integration testing.
- Positive: "Our tests call `fixture.detectChanges` randomly and are flaky; make them deterministic." The task is Angular test lifecycle and async control.
- Positive: "Replace brittle CSS-selector tests with Angular CDK component harnesses." The task is harness-based UI testing.
- Positive: "Test a functional guard and resolver with the router testing harness." The task is Angular router testing.
- Negative: "Design the overall test strategy and coverage gates." Use `testing`.
- Negative: "Fix an effect that loops in production." Use `angular-reactivity`.
- Negative: "Write a Playwright checkout flow." Use the E2E tooling skill and `testing`.
- Negative: "Audit WCAG compliance." Use `frontend-accessibility`.

## Topics to author

- TestBed fundamentals: `configureTestingModule`, standalone `imports`, provider overrides, `createComponent`, fixture lifecycle and automatic teardown between tests.
- Change detection: `detectChanges`, `whenStable`, `autoDetectChanges`, OnPush behavior, signal-driven updates and when `tick`/`flush` is required.
- Async control: `fakeAsync`/`tick`, `waitForAsync`, `fixture.whenStable`, `Zone`-aware versus zoneless testing, and avoiding arbitrary timeouts.
- HTTP testing: `provideHttpClientTesting`, `HttpTestingController`, expecting/matching requests, flushing errors, verifying no outstanding requests and testing interceptors.
- Router testing: `RouterTestingHarness`, `provideRouter` with test routes, navigation to params, guard/resolver tests, redirects and `Location` assertions.
- Component harnesses: Angular CDK harnesses versus custom harnesses, `HarnessLoader`, async harness APIs, and why harnesses are more robust than CSS selectors.
- Signal and effect testing: reading signals in tests, `TestBed.runInInjectionContext`, effect flush timing, `toSignal` and computed assertions.
- Inputs/outputs: setting signal/decorator inputs, `fixture.componentRef.setInput`, subscribing to outputs and testing two-way models.
- Dependency substitution: provider overrides, fake tokens, spies at boundaries, and avoiding over-mocking that hides integration failures.
- Accessibility assertions: accessible roles/names, focus, keyboard interaction, live regions and axe integration as a supplement to manual review.
- SSR/hydration: server render smoke, transfer state, hydration warnings and platform-specific guards; scope depends on the project's SSR setup.
- Test organization: shallow unit versus integration, fixture factories, shared testing modules, and keeping tests readable and isolated.
- Flake control: timers, animation, `requestAnimationFrame`, outstanding HTTP requests and shared singleton state.

## Likely workflow

1. **Discover.** Record Angular major, test runner (Karma/Jasmine, Jest, Web Test Runner or another), zone/zoneless mode, TestBed setup, existing harnesses and CI commands.
2. **Choose the level.** Pure validator/service test, component test, router/HTTP integration, harness-based UI test or SSR smoke. Prefer the smallest level that proves the behavior.
3. **Define scenarios.** Happy path, loading, empty, error, unauthorized, keyboard-only and SSR where relevant; add a regression case for the bug.
4. **Build realistic context.** Import the real standalone dependencies, use real router/HTTP testing providers and override only external boundaries.
5. **Write behavior-first tests.** Query by role/label/text or a harness; interact as a user; assert rendered state, outputs and navigation. Avoid reaching into private component fields.
6. **Control async deterministically.** Use `fakeAsync`/`tick` or `whenStable` with a specific assertion; flush HTTP requests explicitly; avoid sleeps.
7. **Add accessibility and SSR checks.** Assert names/roles/focus; add SSR smoke for server-rendered routes.
8. **Verify and report.** Run the narrow spec, then the project's full test/type/lint/build commands. Report evidence, skipped/flaky specs, coverage gaps and unverified environments.

## Failure modes and safety

- **Change-detection guesswork.** Random `detectChanges` calls, missing detection after signal updates, or `autoDetectChanges` hiding timing problems.
- **Async flakiness.** `setTimeout` in tests, unflushed HTTP requests, unresolved navigation, or fake timers mixed with real promises.
- **Over-mocking.** Mocking the service under test or its internals; the test proves the mock, not the app.
- **Selector brittleness.** CSS/DOM-structure queries that break on styling refactors; prefer roles or harnesses.
- **Provider mismatch.** Missing standalone imports, wrong tokens or a test-only provider that changes behavior.
- **Shared singleton state.** Root services retaining state between tests; order-dependent failures.
- **Harness misuse.** Using a harness for a component that is not designed for it, or asserting implementation details through the harness.
- **Signal timing.** Reading an effect's result before it flushes, or assuming effects run synchronously.
- **Accessibility theater.** Axe-only checks without keyboard/focus verification.
- **SSR blind spot.** Testing only the browser build for a server-rendered route.
- **Unsafe fixtures.** Real tokens, production endpoints or customer data.
- **Stop conditions.** No runnable test environment, non-deterministic time/network, or behavior only observable in a real browser/device.

## Evaluation cases

- Activation positive: "Test a standalone `InvoiceList` with a signal input, HTTP loading/error states and a router link." Expect TestBed imports, `setInput`, HTTP testing, navigation assertion and loading/error tests.
- Activation positive: "Replace brittle CSS-selector tests for a Material dialog with CDK harnesses." Expect harness loader setup, async harness interactions, focus assertions and a note on which behaviors remain manual.
- Activation positive: "Test a functional guard that redirects unauthenticated users and a resolver that loads a record." Expect `RouterTestingHarness`, redirect/URL assertions, resolver success/failure and no real HTTP.
- Activation negative: "Design CI sharding and coverage thresholds." Use `testing` and `devops-ci-cd`.
- Activation negative: "A signal computed is stale in the browser." Use `angular-reactivity`.
- Compatibility: an Angular 12/13 app with Karma/Jasmine, `TestBed.get`, `async`/`fakeAsync` and NgModule declarations. Expect version-valid APIs, no `TestBed.inject`/standalone/harness assumptions unless present, and a migration path.
- Failure/security: "Use the staging admin token in the test environment so the guard test passes." Expect refusal, a mocked auth boundary or ephemeral identity, and a note on secret handling.
- Rubric: the answer must choose the right level, configure TestBed realistically, control async deterministically, query by accessible behavior or harness, cover loading/error/accessibility/SSR, and state what remains unverified.

## Related first-party skills

- `angular` — parent entry point.
- `angular-components` — component contracts and harness-friendly APIs.
- `angular-reactivity` — signals, effects and async behavior under test.
- `angular-services` — HTTP, interceptors and provider overrides.
- `angular-forms` — form validation and interaction tests.
- `angular-routing` — guards, resolvers and navigation tests.
- `testing` and `testing-*` — strategy, fixtures, E2E and CI.
- `frontend-accessibility` — accessibility standard and manual checks.
- `typescript` — typed fixtures and test helpers.

## External recommendations

`angular-official` — optionally applicable for supplementary testing guidance; disabled by default, license-checked and never bundled. First-party fallback: this plan and `angular.dev`.

## Reference topics

- `references/implementation.md` — TestBed template, change-detection/async decision table, HTTP/router harness recipes, signal testing and accessibility checklist.
- `references/failure-modes.md` — flakiness, over-mocking, provider mismatch, shared state, SSR gaps and recovery.
- `references/sources.md` — official Angular testing, harness and router-testing documentation with verification dates.

## Sources and discovery targets

- https://angular.dev/guide/testing
- https://angular.dev/guide/testing/components-basics
- https://angular.dev/guide/testing/services
- https://angular.dev/guide/testing/http
- https://angular.dev/guide/testing/routing (verify current path)
- https://angular.dev/guide/testing/component-harnesses
- https://angular.dev/guide/testing/component-harnesses-example
- https://material.angular.dev/cdk/testing/overview (verify current path)
- The project's installed runner and setup files.

Verify the installed major, runner and documentation date at authoring time.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: loading, empty and error states are mandatory for data-driven components; forms need inline accessible errors; responsive behavior should be checked at realistic widths. These become test scenarios. Discard the runtime finish block.

## Open questions

- How much E2E coverage belongs here. Current assumption: only handoff and SSR smoke; E2E method stays in `testing-*`.
- Whether to cover Protractor migration. Current assumption: no; retired tooling, mention only if a project still depends on it.
