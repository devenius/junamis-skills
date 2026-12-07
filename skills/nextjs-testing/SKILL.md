---
name: nextjs-testing
description: "Design Next.js-specific tests for Server Components, Server Functions, Route Handlers, caching, authentication and browser flows, with deterministic data isolation and CI gates. Use when deciding which layer proves a Next.js behaviour, testing actions and handlers directly, or fixing flaky streaming, auth and error flows. Does not own React component-test mechanics or tool installation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nextjs
  category: full-stack
  kind: capability
---

# Next.js testing

Next.js moves work across the server/client boundary, so a test that never crosses that boundary can pass while the product is broken. Map each risk to the cheapest layer that actually exercises it, test Server Functions and Route Handlers as callable contracts, and reserve the browser for streaming, auth and navigation.

## Purpose and activation

Activate when the task is to:

- choose test layers for a Next.js route, action, handler, cache or journey;
- test a Server Action's validation, authorization, revalidation, redirect and cookie behaviour;
- test a Route Handler's request parsing, status, headers, body and auth failures;
- decide how to cover an async Server Component when component tools cannot render it;
- make Playwright flows deterministic around streaming, hydration, redirects and errors;
- isolate database, tenant, session and cache state across parallel tests;
- define the type, lint, build and browser gates for a Next.js app.

Outcome: a risk-to-layer map, direct contract tests for actions and handlers, browser coverage for framework-only behaviour, isolated deterministic data, and a CI gate whose commands were actually run.

## When not to use

- The question is React component queries, user-event, providers, fake timers or axe on a component: use `react-testing`; this skill adds Next.js seams, not a second RTL guide.
- The task is installing or configuring Vitest, Jest, Playwright or Cypress: use `vitest-setup` (planned), `jest-setup` (planned), `playwright-setup` (planned) or the project's tool guide; fall back to the official tool documentation.
- The task is overall test strategy, coverage policy or pyramid debate: use `testing` (planned); this skill maps that strategy onto Next.js.
- The task is load, stress or property-based testing: use `testing-load` (planned) or `testing-property` (planned).
- The task is designing roles, sessions or tenant authorization: use `nextjs-authentication`; this skill proves the resulting cases.
- The task is proving Pages-to-App parity during a move: use `nextjs-migration`; testing supplies the layers.
- The task is a database migration rollback: use `database-migrations`.

## Project discovery

Record before choosing tools or writing tests:

1. **Router and version.** App Router, Pages Router or both; exact `next`, `react` and Node.js versions. Router determines the available seams.
2. **Existing tools.** Runner, DOM environment, transform, browser runner, network mock, assertion library and versions. Read config and one real test.
3. **Server surface.** Server Components, async pages, Server Functions, Route Handlers, `middleware`/`proxy`, data-access modules and cache tags.
4. **Data and auth.** Database engine, migrations, seed path, transaction support, session creation, roles and tenants.
5. **CI capability.** Service containers, browser install, sharding, retries, artefact storage and time budget.
6. **Critical journeys.** Sign-in, navigation, mutation, checkout, error recovery and permission-denied paths, ranked by harm.
7. **Known failures.** Flaky streaming tests, cache leakage, hydration warnings, auth drift and tests that only pass in dev mode.
8. **Acceptance.** Which behaviours must be proven before release, and which can only be checked in a real browser.

If the suite cannot reach a real database or browser in CI, write the gap down before claiming coverage.

## Workflow

1. **Map risks, not files.** List failure modes: authorization bypass, validation gap, cross-tenant read, cache leakage, broken redirect, hydration error, streaming stall, expired session. Rank by harm and likelihood.
2. **Assign the cheapest capable layer.** Use the table below. Put async Server Components and cross-boundary journeys in E2E; put validation and authorization branches in direct action/handler or data-layer tests.
3. **Build seams.** Extract pure validators, mappers, permission predicates and data functions so they are testable without rendering the framework. Do not extract only to make a mock easy.
4. **Write negative cases first.** Unauthenticated, wrong role, wrong tenant, invalid input, missing resource, expired session, replayed request and forbidden transition.
5. **Test the framework contract.** Status, headers, redirect, cookies, revalidation calls, rendered shell and final content. Assert the observable contract, not a mocked internal call.
6. **Control data and time.** Factories, unique identifiers, transaction rollback, fixed clock, fixed timezone and isolated tenants. Never share a mutable row or cookie across tests.
7. **Run the real gate.** Type check, lint, unit/integration, production build and browser smoke. Dev-mode success does not prove production caching or prerendering.
8. **Report evidence and gaps.** Name the command, the scenario and what could not run. A skipped security test is a blocking gap, not coverage.

### Layer selection

| Behaviour | Cheapest layer that proves it | Next.js note |
|---|---|---|
| Validator, mapper, permission predicate | Unit | No framework runtime; pure inputs and outputs |
| Client component render, event, pending state | Component | Use `react-testing` for queries, user-event and providers |
| Synchronous Server Component output | Component or server render | Works only when no async data or request API is used |
| Async Server Component page | Browser E2E | Official guidance prefers E2E; many component tools do not render async components |
| Data access, tenant filter, transaction | Integration with real database | Assert rows and DTO shape, not query strings |
| Route Handler request/response | Direct handler invocation | Construct `Request`, call the export, inspect `Response` |
| Server Function branch | Direct action invocation | `FormData`, validation, auth, revalidation and redirect control flow |
| Redirect, cookie, streaming, hydration | Browser E2E | These cross the framework boundary; mocks hide the defect |
| Cache cold/warm and invalidation | Integration plus E2E | Warm caches can hide bugs; isolate or reset per test |
| Visual layout, focus, keyboard | Browser E2E | Supplement with accessibility assertions, not snapshots alone |

For React Testing Library queries, interactions, provider helpers and axe mechanics, load `react-testing`. This skill assumes those and does not repeat them.

### Async Server Components

- The official testing guide warns that some tools do not fully support async Server Components and recommends E2E over unit testing for them.
- Do not force an async component through a synchronous renderer by mocking `next/headers`, `next/navigation` and the data layer at once. The resulting test proves the mock composition, not the page.
- Extract the data function and the pure presentation logic. Test the data function against a real or containerised database, and test the presentation as a component with resolved props.
- Use a browser test for the actual async page: initial shell, streamed content, final state, error boundary and not-found path.
- Assert what the user sees after streaming, not an internal promise count. For a slow response, assert the fallback or loading boundary first, then the settled content.

### Server Functions and Route Handlers

**Direct invocation** is the cheapest contract test when the action or handler does not depend on request-scoped framework context.

- Import the exported action, build a `FormData` with the same field names the form sends, and call it. Assert the return value, thrown validation error, authorization failure and side effect.
- Mock the request boundary (`next/headers`, session lookup, `next/cache`) only where the unit needs it. Do not mock `next/navigation` so heavily that a redirect is never exercised.
- `redirect()` works by throwing a framework control-flow error. Assert that it throws and that the destination is correct; do not swallow it as a generic failure.
- Assert `revalidatePath`, `revalidateTag`, `updateTag` or `refresh` calls only when revalidation is the contract. Prefer an integration or E2E check that stale content actually changes.
- If the action needs cookies, headers or draft mode that cannot be supplied faithfully, test the core function directly and cover the framework wrapper in E2E.
- Route Handlers: call `GET(new Request("http://localhost/api/items?x=1"))` and inspect `response.status`, `headers` and parsed body. For dynamic segments, pass the context the installed version expects; in 15+ `params` is a Promise, so use `{ params: Promise.resolve({ id: "1" }) }`.
- Test 400, 401, 403, 404, 405 and 500 paths, content type, cookie attributes and cache headers. A handler reachable without the UI must have its own authorization test.
- Pages Router: call the API route handler with mock `req`/`res`, or use the project's route-test helper. Test `getServerSideProps` as a function with request-like input, and mock `next/router` only for components that genuinely consume it.

### Browser flows

- Run against a production build (`next build` then `next start`) or the project's production-like server. Test dev mode only for fast feedback.
- Use web-first assertions: `await expect(locator).toBeVisible()`, `toHaveURL`, `toHaveText` and `toHaveCount`. Never use a fixed sleep; avoid `networkidle` as a proxy for readiness.
- Streaming: assert the static shell or loading boundary, then await the streamed content by role or text. Assert that the page becomes interactive, not only that HTML arrived.
- Hydration: fail on hydration console errors and on a control that renders but does not respond. Capture console and page errors in the fixture.
- Auth: create sessions programmatically or through a setup project, store state per role and tenant, and run at least one unauthenticated and one forbidden journey.
- Errors: trigger a route error boundary, a 404, a redirect and a permission-denied response. Assert status, URL, visible message and recovery.
- Cache Components may preserve previous routes in the DOM after navigation; use visibility-aware locators so hidden routes do not create duplicate matches.
- `instant()` from `@next/playwright` is experimental and requires Cache Components. It works in `next dev`; testing a production build needs `experimental.exposeTestingApiInProductionBuild`, which must stay off user-facing production. Use it only on a verified version. Fallback: assert the visible loading boundary and then the settled content.
- Accessibility: tab through the journey, assert focus after navigation and dialog close, and run axe as a supplement. Use `frontend-accessibility` for the standard; use `react-testing` for component-level mechanics.

### Data, cache and CI

- Use a real database or container for data-access and handler integration. Transaction-per-test with rollback is the default; truncation is acceptable only when it is fast and ordered.
- Apply real migrations to the test database. A schema created by a different path can pass while production fails.
- Factories create unique rows per test; never depend on a shared seed row. Use separate tenants and assert cross-tenant denial.
- Reset module state, cookies and caches between tests. A warm cache must be a deliberate scenario, not an accident.
- Test cache cold and warm explicitly, plus tag invalidation and per-user isolation. Local single-instance tests cannot prove multi-instance coordination; state that limit.
- CI: start database and cache services, install only the required browser, shard by timing, and upload traces, videos and failure screenshots. Retries are for triage, not a substitute for determinism.
- Pin timezone, locale and clock. Seed randomness. Run tests in parallel and in randomized order before trusting isolation.
- Keep secrets and production data out of fixtures, traces and logs. Use ephemeral identities and synthetic records.

## Version-dependent harness facts

| Fact | Minimum version | Discovery | Fallback |
|---|---|---|---|
| `params`, `searchParams`, `cookies()` and `headers()` are async in tests as in production | 15 async; 16 removes sync | Read installed version; grep test and fixture usage | Await them; on 14 and earlier the synchronous form is valid |
| Route Handler context `params` is a Promise | 15 | Inspect the handler signature and generated `RouteContext` | Pass `Promise.resolve(...)` on 15+; plain object on 14 and earlier |
| Server Functions are stable | 14 | Check `next` version and `'use server'` usage | On 13, test the API route or extract the core function |
| `instant()` / `@next/playwright` is experimental and Cache Components-specific | 16 with Cache Components | Check config, package and docs for the installed version | Assert the loading boundary and final content with standard locators |
| `next lint` is removed from the build gate | 16 | Read scripts and CI | Run ESLint or Biome directly; on 15 keep `next lint` until upgrade |
| Cache Components changes navigation DOM retention | 16 | Check `cacheComponents` and rendered route behaviour | Use visibility-aware locators; do not assume one match per label |

## Correctness, security and operations

**Correctness.** A test must fail when the user-visible or HTTP contract breaks. Break the validation rule, authorization check or redirect destination once and confirm the intended test fails. Assert the absence of the wrong outcome, not only the presence of the right one.

**Security.** Test authorization at the action, handler and data boundary, not through hidden UI. Cover unauthenticated, wrong role, wrong tenant, expired session and missing resource. A UI-only test cannot prove an endpoint is closed. Never commit real session tokens, customer rows or production URLs.

**Performance.** Keep unit and integration tests fast; reserve browser runs for framework behaviour. Do not turn a correctness suite into a load test. Avoid sleeps and oversized snapshots; measure flake rate and runtime rather than guessing.

**Accessibility.** Browser tests should include a keyboard path, focus after navigation and an accessible error announcement. Axe catches only a subset; record the manual checks and the browser used.

**Operations.** Name every test by scenario, not by implementation. Capture a trace on first retry and keep the artefact. Quarantine a flaky test only with an owner and a fix date; deleting it hides a real risk.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Async Server Component "tested" by mocking the framework | Remove the mock composition; test extracted data/logic and add a browser test for the page |
| Test asserts a mocked function was called | Assert the response, database state or visible outcome; keep call assertions only for the contract |
| UI-hidden button treated as authorization | Add a direct action/handler test for the forbidden request and fix the server check |
| Only happy paths covered | Add unauthenticated, wrong role, cross-tenant, invalid, missing and expired cases |
| Tests pass alone, fail in parallel | Isolate rows, tenants, cookies and caches; randomize order and remove shared fixtures |
| Arbitrary sleep or `networkidle` | Wait for a specific locator, URL or response; use web-first assertions |
| Dev-mode test passes, production build fails | Run the gate against `next build` and `next start`; check caching and prerender behaviour |
| Warm cache hides a bug | Reset or version the cache per test; add explicit cold/warm scenarios |
| Redirect swallowed as an error | Assert the framework redirect control flow and destination; do not catch it generically |
| Pages Router test assumes App Router APIs | Branch on the installed router; mock `next/router` only where used and test API routes directly |
| Real customer data in fixtures | Remove and rotate it; replace with synthetic identities and scan the suite |
| Required service cannot run in CI | State the uncovered risk and choose the highest-fidelity available fallback; do not claim it passed |

## Verification and completion criteria

Use the project's real scripts and record the output:

- Focused run for the changed action, handler or spec.
- Full unit/integration suite, then type check and lint.
- Production build, then browser smoke against the built server.
- Negative cases: unauthenticated, forbidden, cross-tenant and invalid input.
- Cache check: cold, warm and invalidated reads where caching is part of the contract.
- Flake check: repeat a suspicious spec and run the suite in parallel or randomized order.

Complete when:

- every high-harm risk has a named layer that can actually detect it;
- async Server Components are covered by E2E or extracted logic, not a false component test;
- actions and handlers have direct positive and negative tests, including authorization;
- browser flows use web-first assertions and cover streaming, hydration, redirect and error paths;
- data, sessions and caches are isolated and deterministic;
- the gate runs on a production build, not only dev mode;
- accessibility checks and unrun or unavailable checks are reported;
- no secret or production data appears in fixtures, traces or logs.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-backend` — Server Function and Route Handler contracts under test.
- `nextjs-authentication` — sessions, roles and the authorization cases to prove.
- `nextjs-caching` — tags, profiles and isolation semantics.
- `nextjs-data-access` — data-layer seams and transaction boundaries.
- `nextjs-rendering` — streaming, Suspense and hydration behaviour.
- `nextjs-migration` — parity suites during a router or version move.
- `react-testing` — component queries, user-event, providers, async UI and axe mechanics.
- `database-migrations` — real migration application and rollback for test databases.
- `frontend-accessibility` — keyboard, focus and WCAG expectations beyond automated checks.
- `testing` (planned), `testing-unit` (planned), `testing-integration` (planned), `testing-end-to-end` (planned), `testing-test-data` (planned), `testing-regression` (planned) — canonical strategy and technique; report the gap if unavailable.
- `playwright-setup` (planned), `playwright-flows` (planned), `vitest-setup` (planned), `jest-setup` (planned), `cypress` (planned) — installation and tool-specific patterns; use official docs meanwhile.
- `security-web-security` (planned) and `frontend-testing` (planned) — deeper security and browser-matrix practice.

## External recommendations

None for this capability. The `nextjs` family records an optional `vercel-react` recommendation; this skill neither requires nor bundles it and claims no separate catalog recommendation. First-party fallback: this skill, its references, `react-testing` and the official Next.js, Playwright and Testing Library documentation.

## Sources

- Next.js, *Testing* (page last updated 2026-02-03; async Server Component warning; checked 2026-12-07): https://nextjs.org/docs/app/guides/testing
- Next.js, *How to set up Playwright with Next.js* (page last updated 2026-12-02; production build, CI, Cache Components and `instant()`; checked 2026-12-07): https://nextjs.org/docs/app/guides/testing/playwright
- Next.js, *Route Handlers* (page last updated 2026-12-03; request/response contract, caching, async params; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js, *Mutating Data* (page last updated 2026-10-14; Server Functions, forms, revalidation, redirects and cookies; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/mutating-data
- Next.js, *Authentication* (page last updated 2026-12-03; session and authorization paths; checked 2026-12-07): https://nextjs.org/docs/app/guides/authentication
- Playwright, *Best Practices* (checked 2026-12-07): https://playwright.dev/docs/best-practices

## Reference map

| File | Load when |
|---|---|
| [Layer map](references/layer-map.md) | Planning coverage or deciding whether a case can be proved outside the browser |
| [Actions and handlers](references/actions-and-handlers.md) | Testing a Server Function or Route Handler directly, including deny paths |
| [Browser flows](references/browser-flows.md) | Writing or debugging streaming, auth, hydration, error and redirect journeys |
| [CI and data](references/ci-and-data.md) | Setting up isolation, services, sharding, cache resets and the build gate |
| [Sources](references/sources.md) | Checking a version gate, date or the official page behind a testing rule |
