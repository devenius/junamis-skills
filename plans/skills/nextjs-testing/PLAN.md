---
id: nextjs-testing
status: planned
kind: capability
category: full-stack
family: nextjs
title: "Plan Next.js testing: Server Components, actions, route handlers and browser flows"
updated: 2026-12-07
---

# `nextjs-testing` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Choosing and building the test layers that actually exercise Next.js behaviour: pure logic, client components, Server Components, Server Actions, Route Handlers, data access, caching and full browser flows, plus the framework-specific harness and mocking decisions each requires.

It owns:
- A layer map for Next.js: unit, component, integration, contract, E2E, visual and load, with what each can and cannot cover.
- The async Server Component problem: many component-test tools do not render them, so E2E or extracted-logic tests are required.
- Route Handler tests: constructing a `Request`, invoking the handler, asserting status/headers/body, and testing auth failure paths.
- Server Action tests: invoking the action directly in a server-like environment, asserting validation, authorization, revalidation calls and redirect behaviour.
- Data access tests: real database or container, transaction rollback, seed isolation and DTO serialization.
- Caching tests: cold versus warm, tag invalidation, tenant isolation and multi-instance assumptions.
- Browser tests: navigation, forms, streaming, hydration, error boundaries, redirects and accessibility.
- Mocking policy: mock the network boundary and third-party services, not the framework internals; avoid asserting implementation details.
- Test data: factories, per-test isolation, authenticated sessions and seeded tenants.
- Deterministic checks: type checking, lint, build, route manifest and bundle checks as part of the gate.
- CI shape: parallelisation, browser installation, database services, flake control and artefact capture.
- Pages Router equivalents: API route tests and `getServerSideProps` tests.

It does not own general test strategy or pyramid debates (`testing`), tool installation (`playwright-setup`, `vitest-setup`, `jest-setup`, `cypress-*`), property-based or load testing (`testing-property`, `testing-load`) or authorization design (`nextjs-authentication`). It maps the strategy onto Next.js and specifies the cases that matter.

## Activation boundary

- Positive: "Add tests for an invoice Server Action that validates input, checks tenant membership and revalidates a tag." Expect direct action tests for each branch and an E2E for the form.
- Positive: "Our async Server Component tests fail to render." Expect an explanation of tool limits and a move to E2E or extracted data/logic tests.
- Positive: "Set up Playwright for login, navigation and checkout." Expect `playwright-setup` for installation and this plan for the Next.js-specific flows and assertions.
- Negative: "Compare Jest and Vitest for a new project." Use the tool setup skills; this plan only states Next.js constraints.
- Negative: "Load-test the checkout API." Use `testing-load` and `performance-capacity`.
- Negative: "Design the tenant role model." Use `authentication-authorization`.

## Topics to author

- Layer selection matrix: behaviour → cheapest layer that can catch it; what must be E2E.
- Unit tests for pure functions, validators, mappers and permission predicates.
- Client component tests: rendering, events, form state, pending and error states; provider setup and `"use client"` isolation.
- Server Component limits: async rendering support, the recommendation to prefer E2E for async components, and extracting testable pure logic.
- Route Handler tests: request construction, params, headers, cookies, body parsing, status and error envelope; unauthenticated and forbidden cases.
- Server Action tests: direct invocation, `FormData`, validation failures, authorization, `revalidatePath`/`revalidateTag`/`updateTag`, redirect throwing and cookies.
- Data access integration: real engine, transaction-per-test, migrations, factories and cross-tenant isolation.
- Cache tests: cold/warm reads, tag invalidation, per-user isolation, and the limits of testing multi-instance behaviour locally.
- E2E flows: sign-in, navigation, form submission, streaming content, error boundary, 404, redirect and permission-denied.
- Hydration assertions: console errors, interactivity after streaming, and no mismatch warnings.
- Network mocking: MSW or equivalent at the HTTP boundary; avoid mocking `next/*` internals.
- Authentication in tests: programmatic session creation, storage state, and separate users/tenants.
- Test data hygiene: unique identifiers, cleanup, no production data or credentials.
- Accessibility checks in the browser: keyboard path, labels and focus after navigation.
- Deterministic gates: type check, lint, build, route compile and a smoke test against the built app.
- CI: service containers, browser caching, sharding, retries with flake reporting, trace and video artefacts.
- Pages Router: API route handler tests, `getServerSideProps` tests and `next/router` mocking policy.

## Likely workflow

1. **Discover.** Record the router and version, existing test tools, CI capabilities, database availability and the critical user journeys.
2. **Map risks.** List the failure modes that matter: authorization bypass, validation gap, cache leakage, broken navigation, hydration error, redirect loop.
3. **Assign layers.** For each risk, choose the cheapest layer that can detect it. Put async Server Components and full journeys in E2E.
4. **Build seams.** Extract pure logic and data functions so they are testable without rendering the framework.
5. **Write negative cases first.** Unauthenticated, wrong role, wrong tenant, invalid input, missing resource, replay and expired session.
6. **Test the framework contract.** Assert status codes, headers, redirects, revalidation calls and rendered output where the contract matters.
7. **Control data and time.** Use factories, fixed clocks and isolated tenants; never depend on shared mutable fixtures.
8. **Run the gate.** Type check, lint, unit/integration, build, E2E smoke. Record failures with traces and state what could not be covered.

## Failure modes and safety

- **Testing the mock.** Asserting that a mocked function was called rather than that the behaviour is correct.
- **Framework internals mocked.** Mocking `next/navigation`, `next/headers` or the router so heavily that real redirects and cookies are never exercised.
- **Async Server Component gap.** Assuming a component test covers a page when the tool cannot render async components.
- **Happy-path bias.** No tests for unauthenticated, forbidden, cross-tenant, invalid or expired-session paths.
- **Shared state.** Tests passing alone but failing in parallel because they share a database row, cookie or cache.
- **Flaky timing.** Arbitrary sleeps instead of waiting for network idle, visible state or a specific response.
- **Production data.** Copying real user data or credentials into fixtures.
- **Cache contamination.** A warm cache hiding a bug, or a test invalidating a shared cache used by other tests.
- **Build drift.** Tests run against dev mode while production build behaviour differs (especially caching and prerendering).
- **Coverage theatre.** High line coverage with no assertion on authorization or error behaviour.
- **Stop conditions.** No test database, no browser in CI, or a required third-party service that cannot be sandboxed.

## Evaluation cases

- Activation positive: "Test `updateInvoice` for validation, ownership, revalidation and redirect." Expect direct action tests for each branch, a real or containerised database where needed, and an E2E for the form.
- Activation positive: "Our Playwright suite is flaky around streaming pages." Expect deterministic waits on visible content, hydration checks and trace capture, not arbitrary sleeps.
- Activation positive: "Prove tenant A cannot read tenant B's invoices through the page or the action." Expect a data-layer test plus an E2E with two authenticated sessions.
- Activation negative: "Configure Vitest with React Testing Library." Use `vitest-setup`; this plan only adds Next.js-specific constraints.
- Activation negative: "Test the database migration rollback." Use `database-migrations` and `testing-integration`.
- Compatibility: a Pages Router app using Jest and `next/router`. Expect `next/router` mocking and API route tests, with no App Router or Server Action assumptions.
- Failure/security: "Skip the unauthorized test because the UI never shows the button." Expect refusal, a direct action/handler test and an explanation that the endpoint is reachable without the UI.
- Rubric: the answer must map risks to layers, explain the async Server Component limitation, cover negative and cross-tenant paths, keep tests isolated and deterministic, and name the gate commands actually run.

## Related first-party skills

- `nextjs` — family context and version discovery.
- `nextjs-backend` — owns action and handler contracts under test.
- `nextjs-authentication` — owns the authorization cases that must be tested.
- `nextjs-caching` — owns cache semantics; tests must prove isolation and invalidation.
- `nextjs-data-access` — owns the data layer and its test seams.
- `nextjs-rendering` — owns streaming and hydration behaviour under test.
- `testing`, `testing-unit`, `testing-integration`, `testing-end-to-end`, `testing-contract`, `testing-test-data`, `testing-regression` — canonical strategy and technique.
- `playwright`, `playwright-setup`, `playwright-flows`, `cypress`, `vitest`, `jest` — tool-specific setup and patterns.
- `frontend-testing` and `react-testing` — component testing practice.
- `security-web-security` — for the security cases worth asserting.

## External recommendations

None. Test tooling is project-selected; no optional external skill is required.

## Reference topics

- `references/layer-map.md` — planned behaviour-to-layer matrix, including async Server Components.
- `references/actions-and-handlers.md` — planned direct invocation and assertion patterns.
- `references/browser-flows.md` — planned deterministic E2E for streaming, auth and errors.
- `references/ci-and-data.md` — planned isolation, services, sharding and flake control.

## Sources and discovery targets

Consulted while writing this plan (fetched 2026-12-07):

- `https://nextjs.org/docs/app/guides/testing` — page lastUpdated 2026-02-03. Used for the test-type overview and the warning that async Server Components are not fully supported by unit tools.
- `https://nextjs.org/docs/app/getting-started/route-handlers` — page lastUpdated 2026-12-03. Used for handler request/response and caching behaviour to assert.
- `https://nextjs.org/docs/app/getting-started/mutating-data` — page lastUpdated 2026-10-14. Used for action invocation, redirects, cookies and revalidation to test.
- `https://nextjs.org/docs/app/guides/authentication` — page lastUpdated 2026-12-03. Used for the authorization paths that need negative tests.

Targets to consult at authoring time:

- `https://nextjs.org/docs/app/guides/testing/playwright`, `jest`, `vitest` and `cypress` for the installed version.
- `https://playwright.dev/docs/best-practices` and `https://testing-library.com/docs`.
- `https://react.dev` for act, transitions and async rendering.
- `https://web.dev` for accessibility and performance test practice.
- Official Vercel docs only for platform-specific test deployment.

## Legacy knowledge to preserve

From `library/skills/nextjs/SKILL.md`:

- Verify server actions, route handlers and error boundaries, not only components.
- Async `params`, `cookies()` and `headers()` must be awaited in tests as in production.
- Hydration warnings are defects, not noise.

Corrections: do not assume Jest or React Testing Library can render async Server Components. Do not mock the framework so heavily that redirects, cookies and revalidation are never exercised. A passing dev-mode test does not prove production build behaviour, especially for caching and prerendering.

## Open questions

- Should the plan recommend a default tool combination, or stay tool-agnostic?
- How should multi-instance cache behaviour be tested without production infrastructure?
- Which accessibility assertions are reliable enough to gate CI?
