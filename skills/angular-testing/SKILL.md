---
name: angular-testing
description: "Use when writing or fixing Angular tests: TestBed setup for standalone or NgModule components, fixture lifecycle and change detection, fakeAsync/waitForAsync/whenStable, signal and effect assertions, HttpTestingController, RouterTestingHarness navigation and guard/resolver tests, CDK component harnesses, input/output and provider-override testing, accessibility assertions, SSR/hydration smoke checks, and choosing between Vitest, Karma/Jasmine or Jest. Covers unit versus integration boundaries and flake control. Discovers the installed Angular major and test runner first because TestBed APIs and the default runner are version-gated."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: angular
  category: web-frontend
  kind: capability
---

# Angular testing

## Purpose and activation

Own Angular-specific verification: the TestBed harness, the scenarios an Angular app needs, and the line between a unit test, an integration test and an end-to-end test. The outcome is a deterministic spec that proves user-visible behavior through real Angular dependencies, with a stated level and a stated set of unverified cases.

Activate when:

- writing TestBed specs for a standalone component, directive, pipe or service;
- tests are flaky because `detectChanges`, timers, HTTP requests or navigation are uncontrolled;
- replacing CSS-selector tests with CDK component harnesses;
- testing a functional guard, resolver or param-driven route with the router harness;
- asserting signals, computed values or effect timing;
- testing an interceptor, provider override or HTTP error path;
- choosing or migrating a runner (Vitest, Karma/Jasmine, Jest).

## When not to use

- Overall test strategy, coverage gates, sharding or CI topology: use `testing` and `devops-*`.
- An effect loops or a signal is stale in production: use `angular-reactivity`; testing only observes it.
- Designing the service or route architecture: use `angular-services` or `angular-routing`.
- Browser end-to-end flows: use the E2E tooling skill (`testing-end-to-end`) and `testing`.
- WCAG audit and manual accessibility review: use `frontend-accessibility`; this skill covers test assertions.
- Typed fixture or helper design: use `typescript`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | `ng version`, lockfile for `@angular/core`, `@angular/cli`, `@angular/common/http`, `@angular/router`. Note Angular 22 (current), 21 (LTS) or 20 (end of life). |
| Runner | Vitest (CLI default for new Angular projects), Karma/Jasmine (still supported, deprecated), or Jest via community tooling such as `jest-preset-angular` or Nx. The project's `angular.json` test target decides. |
| Zone | Zone.js versus zoneless change detection; what the setup file enables. |
| TestBed setup | `configureTestingModule` per spec, shared testing module, `setupZoneTestEnv`/test setup file, `teardown` config. |
| Existing harnesses | CDK harnesses from Angular Material/CDK or custom `ComponentHarness` classes. |
| Conventions | Fixture factories, test doubles, file naming, `HttpTestingController` usage, router test helpers. |
| Quality gates | Exact `ng test`, type-check, lint and build commands; watch versus single-run in CI. |

If the major or runner cannot be established where the advice depends on it, say so and give the conditional branches.

## Workflow

1. **Discover** the major, runner, zone mode and TestBed setup.
2. **Choose the level.** Pure validator/service unit, component test, router/HTTP integration, harness UI test, SSR smoke. Prefer the smallest level that proves the behavior.
3. **Define scenarios.** Happy path, loading, empty, error, unauthorized, keyboard-only, and a regression case for the reported bug.
4. **Build realistic context.** Import the real standalone dependencies; use real HTTP/router testing providers; override only external boundaries.
5. **Write behavior-first tests.** Query by role, label or text, or a harness; interact as a user; assert rendered state, emitted outputs and navigation. Avoid private fields.
6. **Control async deterministically.** `fakeAsync`/`tick`/`flush`, or `waitForAsync`/`whenStable`, with a specific assertion. Flush HTTP explicitly. Never `sleep`.
7. **Add accessibility and SSR checks** where relevant: roles, names, focus, live regions; a server-render smoke test.
8. **Verify and report.** Run the narrow spec, then the project's full commands. Report evidence, skipped or flaky specs, coverage gaps and unverified environments.

## Correctness, security and operations

- **Version before API.** `TestBed.inject` replaced `TestBed.get`; standalone `imports` in TestBed, `fixture.componentRef.setInput`, `RouterTestingHarness`, `provideHttpClientTesting`, CDK harnesses and zoneless helpers are all version-gated. In older projects, `TestBed.get`, NgModule `declarations` and `HttpClientTestingModule` are correct for that version. State the minimum version and the fallback.
- **The runner is not the framework.** Jasmine is an assertion/spy framework; Karma, Vitest and Jest are runners with different environments. Angular 22's CLI defaults to Vitest with jsdom; Karma is supported but deprecated; Jest is community-maintained for Angular. Do not present one runner's config as universal.
- **Determinism over sleeps.** Unflushed HTTP requests, unresolved navigation, real timers and animation are the usual flake sources. Prefer `fakeAsync` with explicit `tick`, or await a specific `whenStable`, and always drain the HTTP backend with `verify()`.
- **Integration over mock theater.** Import real dependencies and fake the network boundary. Mocking the service under test proves only the mock.
- **Accessibility is behavior.** Assert accessible names and roles, focus movement and keyboard interaction; axe is a supplement, not a replacement.
- **State isolation.** Root services retain state between specs; reset or provide fresh instances so tests are order-independent.
- **Secrets.** Never use real tokens or production endpoints. Use mocked auth boundaries or ephemeral test identities.
- **SSR blind spots.** A browser-only spec does not prove a server-rendered route. Add a server smoke test when SSR is enabled.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Random `detectChanges` calls | Identify the trigger (event, signal, HTTP flush, navigation) and assert after a specific one; use `autoDetectChanges` only with a reason. |
| Flaky async spec | Replace `setTimeout` with `fakeAsync`+`tick` or `whenStable`; flush HTTP; resolve navigation; remove animation. |
| Outstanding HTTP request error | `http.verify()` at the end; `expectOne`/`match` each request and flush it. |
| Over-mocking | Import the real component/service; fake only the network or external boundary. |
| CSS-selector brittleness | Query by role/label/text or use a CDK harness. |
| Missing standalone imports | Add the real dependency to `imports`; read the null-injector error. |
| Shared singleton state | Provide fresh instances per spec or reset in `beforeEach`; run specs in random order to confirm. |
| Signal/effect timing | Read after the effect flushes; use `TestBed.tick()` (`flushEffects` is deprecated) as the version requires; do not assume synchronous effects. |
| Harness misuse | Use a harness only for a component that supports it; assert user-visible behavior, not internals. |
| Axe-only accessibility claim | Add keyboard, focus and live-region assertions; state what remains manual. |
| Real token in a test | Refuse; mock the auth boundary or use an ephemeral identity; report the secret risk. |

When blocked, report `blocked`, name the missing evidence (runnable environment, deterministic time/network, real device) and the smallest next step.

## Verification and completion criteria

Run the narrow spec, then the project's commands; mark each **passed**, **failed** or **not run**:

```bash
ng test --watch=false
# or the project's runner command, e.g. npx vitest run / npx jest
ng build
# type-check and lint per project config
```

Task-specific evidence:

- a failing-then-passing regression spec for the report;
- an HTTP test that ends with `verify()`;
- a router test asserting the redirected URL;
- a harness test asserting focus and accessible name;
- a note on which behaviors remain manual or unverified.

Complete when the level is justified, TestBed imports the real dependencies, async is deterministic, loading/error/unauthorized/accessibility paths are covered, and results are reported honestly.

## Runner selection

The runner is a project decision, not a universal one; confirm it in `angular.json`.

| Starting point | Reasonable choice | Why |
|---|---|---|
| New Angular CLI project | The CLI default (Vitest in the current major) | Zero setup; shares the build graph. |
| Existing Karma/Jasmine suite | Stay until a slice is proven, then migrate | Karma is supported but deprecated; migrations are easier in slices. |
| Existing Jest via `jest-preset-angular` or Nx | Stay if healthy | It still works; move only for a concrete benefit. |
| Real-browser behavior needed | Browser mode provider or an E2E tool | jsdom does not prove layout, focus paint or real events. |

Never copy config between runners: globals, spies (`jasmine.createSpy`, `vi.fn`, `jest.fn`) and fake timers differ.

## Related first-party skills

Load on demand; none is mandatory.

- `angular` — family entry for broad work.
- `angular-components` — component contracts and harness-friendly APIs.
- `angular-reactivity` — signals, effects and async behavior under test.
- `angular-services` — HTTP, interceptors and provider overrides.
- `angular-forms` — form validation and interaction tests.
- `angular-routing` — guards, resolvers and navigation.
- `testing` and `testing-*` — strategy, fixtures, E2E and CI.
- `frontend-accessibility` — accessibility standard and manual checks.
- `typescript` — typed fixtures and helpers.

## External recommendations

- `angular-official` (selector `angular-developer`, repository `github.com/angular/skills`) — optional and conditional. Use only when the team has opted into external recommendations, the per-skill license is checked, and the installed Angular version is supported. Never bundled or required. First-party fallback: this skill plus `angular.dev`.

No other external skill is recommended for Angular testing.

## Sources

- Angular documentation, Testing guides at `angular.dev/guide/testing`, including components, services, HTTP, routing and component harnesses; current setup notes Vitest as the CLI default and Karma as supported. Living, versioned per release. Accessed 2026-12-08.
- Angular releases, `github.com/angular/angular/releases`; 22.3.2 current (2026-12-01), 21.x LTS, 20 end of life 2026-11-28. Checked 2026-12-08.
- npm package pages for `vitest` (5.1.2), `jest` (30.5.2), `karma` (6.4.4, deprecated) and `jasmine-core` (7.0.2). Checked 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Test levels](references/test-levels.md) | Choosing unit versus integration, structuring TestBed, controlling change detection and async, and testing signals |
| [HTTP, router and harnesses](references/http-router-harness.md) | `HttpTestingController`, `RouterTestingHarness`, CDK component harnesses and accessibility assertions |
| [Failure modes](references/failure-modes.md) | Diagnosing flakiness, over-mocking, provider mismatch, shared state, harness misuse and SSR gaps |
| [Sources](references/sources.md) | Checking the exact source, version or date behind a testing claim |
