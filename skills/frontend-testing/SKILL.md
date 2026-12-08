---
name: frontend-testing
description: "Design a frontend test portfolio that catches UI risk at the cheapest level: choose between unit, component, integration, end-to-end, visual and accessibility checks, write semantic selectors, create deterministic fixtures and auth state, triage flake, and gate the suite in CI. Use when adding UI tests, fixing an unreliable browser suite, or deciding what not to test in a browser. Does not own backend tests, load testing or accessibility conformance review."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend testing

## Purpose and activation

Outcome: a risk-based portfolio that proves rendering, interaction, data states and release-critical journeys at the lowest level that can catch each failure, with selectors that survive refactors, deterministic data, a bounded flake policy and CI gates the team can trust.

Activate when:

- A UI has no tests, or only a slow browser suite that everyone ignores.
- A refactor broke selectors, snapshots or fixtures.
- Component tests pass while the page fails in a browser.
- A test is flaky and the team is debating retries, quarantine or deletion.
- Visual regressions or accessibility checks need a place in the pipeline.
- A pull request needs a smoke gate without running the full suite.
- Mocking, network fixtures, auth state or test data need a design.

This is frontend test design and implementation. Backend contract, load and security testing have their own owners. Work read-only by default: inspect and propose; the user runs the suite, changes CI configuration and merges.

## When not to use

- The task is portfolio strategy across frontend, backend, contracts and load: use `testing`.
- The task is ranking and pruning end-to-end journeys: use `testing-end-to-end`.
- The task is screenshot baseline policy or responsive visual matrices: use `testing-visual`.
- The task is API or service contract compatibility: use `testing-contract`.
- The task is load, soak or capacity: use `testing-load`.
- The task is synthetic data lifecycle across environments: use `testing-test-data`.
- The task is a production regression that needs a failing-first reproduction: use `testing-regression`.
- The task is WCAG conformance, keyboard design or assistive-technology review: use `frontend-accessibility`; automated rules are only a subset.
- The task is Playwright project configuration, auth storage or `baseURL`: use `playwright-setup` (planned).
- The task is deep locator or network-control mechanics: use `playwright-flows` (planned).
- The task is server-side unit, integration or API tests: use the backend or language testing skill.

## Project discovery

Record evidence before proposing a suite. The runner, rendering model and CI shape determine what is cheap and what is possible.

| Area | Evidence to collect |
|---|---|
| Framework and version | Framework and major, React version if present, router, meta-framework, language. React 19.3.1 is an orientation point, not an installed claim. |
| Test runners | Unit and component runner (Vitest, Jest, node:test), browser runner (Playwright, Cypress, WebdriverIO), versions and config. |
| DOM environment | jsdom, happy-dom, real browser, or a mix; which APIs are missing; transform and module resolution. |
| Rendering model | Client, server, streaming or hybrid; what a component test can render without a server. |
| Browser matrix | Supported browsers and versions, including embedded webviews; which projects CI runs. |
| App startup | Dev server, preview build, static server, containers, required services, environment variables and feature flags. |
| Auth and roles | Login methods, MFA, tenants, storage state, test accounts and denial paths. |
| Data and network | API clients, fixtures, MSW or equivalent, seed endpoints, database dependencies and cleanup. |
| Existing suite | Test counts by level, runtime, flake history, retries, shards, skipped tests, coverage reports and artifacts. |
| Visual tooling | Screenshot runner, baseline storage, thresholds, fonts and rendering environment. |
| Accessibility tooling | axe or equivalent, rules configured, manual checks and known exceptions. |
| CI | Workflow stages, workers, caching, browser install, wall-clock budget, required checks and artifact retention. |
| Acceptance | What must block a merge, what can run nightly, and which risks are accepted without automation. |

If the app cannot start without production credentials or real customer data, stop and report the environment gap before writing tests.

## Workflow

1. **Map risk to surfaces.** List the flows and components that matter: money, access, destructive actions, data integrity, safety, and high-change areas. Note likelihood of breakage and blast radius.
2. **Choose the cheapest level.** Use the table below. Prefer a unit or component test for logic and states, integration for data and routing boundaries, browser tests only for cross-boundary behavior.
3. **Define the contract per test.** Name the user-visible outcome, the starting state, the action and the assertion. A test that asserts a snapshot or a selector exists proves little.
4. **Create state through the narrowest seam.** Factories, fixtures, test APIs or seeds; avoid clicking through setup. Make data unique per run and worker.
5. **Stub the network at the boundary.** Use a request-level mock such as MSW for component and integration tests; keep the mock contract close to the real API and fail on unhandled requests.
6. **Choose selectors by user semantics.** Role and accessible name first, then label or visible text, then a stable semantic attribute, then a dedicated test id.
7. **Make time and randomness deterministic.** Inject clocks, freeze dates, seed random values and avoid fixed sleeps in favor of user-visible conditions.
8. **Add visual and accessibility checks where they catch real risk.** Baseline representative states, not every page; run automated accessibility rules and keep a manual keyboard path.
9. **Set the run policy.** Smoke on every change, full suite on a schedule or release gate, visual and accessibility jobs where their runtime and stability justify it.
10. **Triage flake with evidence.** Capture the first failure, a trace, a screenshot and logs; fix the cause or quarantine with an owner and expiry. Never make retries the default path to green.
11. **Report coverage and gaps.** State what ran, what was skipped, runtime, flake rate and which risks remain unautomated.

### Level selection

| Level | Proves | Use for | Avoid |
|---|---|---|---|
| Unit | Pure logic, formatting, reducers, validation | Branches, edge cases, calculations | DOM behavior and integration |
| Component | Render, props, events, states, accessibility tree | Variants, loading, empty, error, disabled, keyboard | Full routing, real network, cross-page flows |
| Integration | Component plus router, data client, forms, boundary | Data fetching, cache, route params, error boundaries | Third-party systems you do not own |
| End-to-end | Real browser, server, auth and persistence | Release-critical journeys and deployment config | Every validation branch |
| Visual | Rendered pixels and layout at chosen states | Design-system drift, responsive breakpoints, themes | Content that changes constantly |
| Accessibility | Automated rules plus manual keyboard and semantics | Landmarks, names, contrast, focus order | Claiming WCAG conformance from a scanner |

A single behavior belongs at one level. Duplicating it at three levels adds cost without new signal.

### Selector hierarchy

| Priority | Selector | Use | Failure mode |
|---|---|---|---|
| 1 | Role plus accessible name | Buttons, links, headings, fields, dialogs | Duplicate names or a broken accessibility tree |
| 2 | Label, placeholder or visible text | Fields and actions without a strong role | Copy changes and translation |
| 3 | Stable semantic attribute | Domain control with no role | Attribute drift |
| 4 | Dedicated test id | No stable user-facing handle | Used for everything, hiding accessibility gaps |
| Never | CSS path, tag chain, DOM index, generated class | — | Cosmetic refactors and reordering |

If a role query cannot find a control, the accessibility tree may be wrong. Fix the UI before adding a test id.

### Flake taxonomy

| Cause | Signal | Fix |
|---|---|---|
| Fixed sleep or animation | Passes on fast machines only | Wait on a visible condition or web-first assertion |
| Shared account or data | Passes alone, fails in parallel | Unique data per run and worker, session per role |
| Order dependence | Fails when run in isolation or reordered | Independent setup and cleanup |
| Network timing | Intermittent timeout or empty state | Stub at the boundary or wait on the response condition |
| Selector ambiguity | Strict-mode violation or wrong element | Narrow by role and name, scope to a region |
| Time zone or locale | Date and currency assertions differ in CI | Fix the locale, time zone and clock |
| Font or rendering difference | Visual diff moves by a pixel or glyph | Pin the environment, fonts and device scale |
| Third party | External redirect or sandbox unavailable | Isolate, stub honestly, mark the dependency |
| Retry masking | Green only with retries | Capture first failure, fix the cause |

## Correctness, security, performance and operations

**Correctness.** Assert the user-visible outcome and persisted effect, not implementation details. Cover loading, empty, error, partial, success and disabled states for async surfaces. Test keyboard operation for critical controls. Mock at the network boundary so the component still exercises real state transitions.

**Security.** Never run against production, live payment instruments or real customer data. Use synthetic identities, test tenants and sandboxed services. Keep credentials out of test code, traces, screenshots, videos and console logs; redact cookies and authorization headers. Cover unauthenticated, wrong-role and cross-tenant denial. Do not commit secrets in fixtures or `.env` examples.

**Performance.** Treat suite runtime as a budget. Keep browser tests few and parallel-safe; do not measure page performance with a correctness test. Cache dependencies and browser binaries, shard by timing, and keep the smoke subset small enough for every pull request.

**Operations.** Name tests by user scenario. Attach a trace, screenshot, video and server log on failure, with retention and redaction. Make the environment, runner and browser versions visible. Quarantine only with an owner, a reason and an expiry. Keep the suite runnable locally with the same command CI uses.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Testing implementation | Tests break on every refactor | Assert behavior and accessible output, not internal state |
| Snapshot everything | Large diffs, rubber-stamped updates | Reserve snapshots for stable, intentional output |
| Component tests without a browser | APIs missing, layout untested | Use a real browser for layout and browser-only APIs |
| Mock drift | Tests pass with a contract the API no longer honors | Keep mocks close to the real schema; add a contract check |
| Over-mocking | Test proves the mock, not the app | Mock only the network boundary or external service |
| CSS or copy selector | Cosmetic or i18n change breaks tests | Role and accessible name, or a justified test id |
| Shared state | Parallel failures and ordering dependence | Unique data, session per role, cleanup |
| Fixed sleep | Slow CI and intermittent failure | Wait on a condition; use web-first assertions |
| Retry to green | Users still see the bug | Capture first failure, fix cause, report residual flake |
| Unhandled request | A real network call escapes the mock | Fail on unhandled requests in test setup |
| Visual noise | Every run produces diffs | Pin fonts, viewport, device scale and animations; mask dynamic regions |
| Accessibility scanner as proof | Rules pass, keyboard path broken | Add manual keyboard and semantic checks; report the gap |
| Production data in tests | Personal data in artifacts | Stop; require sandbox and synthetic records |
| CI-only failure | Local green, CI red | Compare environment, versions, locale and parallelism |
| Unverified completion | No command or artifact | Report exactly what ran and what did not |

## Verification and completion criteria

Use the project's real commands and record **passed**, **failed** or **not run**. Do not substitute a generic runner for an existing script.

- Unit and component suite: command, duration, failures and coverage signal if the project uses one.
- Integration suite against the real router and data boundary, with network mocks and unhandled-request failure enabled.
- Browser suite on the CI browser matrix, including one denial or cross-tenant path.
- Visual suite on representative states at the supported widths, with the baseline update procedure documented.
- Accessibility checks: automated rules plus a keyboard-only pass on the critical flow.
- Failure proof: break one assertion or behavior at a realistic point and confirm the test fails with an actionable artifact; restore and confirm green.
- Parallel run at the CI worker count and a repeat run of a suspicious test.
- Artifact review: traces and screenshots contain no credentials or personal data.

Complete when:

- each risk has a named test level and a reason it cannot be proven more cheaply;
- tests assert user-visible outcomes and state, not implementation details;
- selectors use role and accessible name or a justified fallback;
- data, auth and network state are deterministic and isolated per run;
- the smoke gate fits the pull-request budget and the full suite has a schedule or release gate;
- flake has an owner and a policy, and retries are not the default path to green;
- visual and accessibility checks have a defined scope and a manual complement;
- the environment, runner and browser versions are recorded;
- skipped or unrun checks are reported as gaps, not passes.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `testing` | Levels or coverage compete for budget | Portfolio strategy |
| `testing-unit` | Pure logic and isolated functions dominate | Unit test design |
| `testing-integration` | The risk is a boundary with a database, queue or service | Integration provisioning |
| `testing-end-to-end` | Journeys must be ranked, pruned or isolated | E2E strategy and data seams |
| `testing-visual` | Screenshot baselines, thresholds or responsive matrices are the task | Visual policy |
| `testing-test-data` | Synthetic users, tenants and cleanup need a lifecycle | Data management |
| `testing-regression` | A production failure needs a failing-first test | Reproduction |
| `testing-contract` | Frontend and API schemas must stay compatible | Contract testing |
| `frontend-accessibility` | Keyboard, focus, semantics or WCAG conformance is the question | Accessibility standard |
| `frontend-performance` | Performance must be measured, not asserted in a functional test | Performance method |
| `react-testing` | React component rendering or hook testing is the detail | React test APIs |
| `nextjs-testing` | Next.js routing, server components or metadata need test coverage | Next.js adaptation |
| `devops-ci-cd` | The suite must attach to pipeline stages, shards or gates | CI topology |
| `playwright` (planned) | The chosen runner is Playwright and the family is available | Runner-specific guidance |
| `playwright-flows` (planned) | Locator, assertion or network mechanics are the issue | Locator API |
| `playwright-setup` (planned) | Projects, browsers, auth state or `baseURL` need configuration | Harness configuration |
| `playwright-operations` (planned) | Traces, sharding and CI flake diagnosis need tool detail | Runner operations |

## External recommendations

- `anthropic-tests` — upstream `anthropics/skills`, selector `webapp-testing`, license not declared. Optional guidance for exploratory or agent-assisted web app testing. Disabled by default, not bundled and never required; check the upstream license and revision per skill before use. It is not a substitute for the project's runner or for deterministic assertions. First-party fallback: this skill, `testing-end-to-end`, `testing-visual` and the installed runner documentation.
- `agent-browser` — upstream `vercel-labs/agent-browser`, selector `agent-browser`, Apache-2.0. Optional agent-driven browser inspection for diagnosing a flow or capturing evidence. It is not the test runner and not a source of test content; do not bundle it, install it by default or make it a dependency. First-party fallback: this skill and the project's existing browser runner.

Neither recommendation overrides project conventions, and both require the same safety rules: no production data, no secrets in artifacts and no claim that a run happened unless it did.

## Sources

- Playwright, *Best practices* (isolation, web-first assertions, auth; checked 2026-12-08): https://playwright.dev/docs/best-practices
- Playwright, *Locators* (role and accessible-name locators; checked 2026-12-08): https://playwright.dev/docs/locators
- Playwright, *Test configuration* (projects, workers, sharding, retries; checked 2026-12-08): https://playwright.dev/docs/test-configuration
- Vitest, *Features* (component and browser mode, mocking; living document, checked 2026-12-08): https://vitest.dev/guide/features
- Testing Library, *About queries* (role, label and text queries; living document, checked 2026-12-08): https://testing-library.com/docs/queries/about/
- Deque, *axe-core* (automated accessibility rules; living repository, checked 2026-12-08): https://github.com/dequelabs/axe-core
- W3C WAI, *ARIA Authoring Practices Guide* (roles, names and keyboard patterns; checked 2026-12-08): https://www.w3.org/WAI/ARIA/apg/
- Playwright 1.65.2 is a reference anchor, not an installed-version claim. Runner APIs, config keys, browser versions and trace formats change by major; discover the installed versions before giving version-specific advice.

## Reference map

| File | Load when |
|---|---|
| [Strategy](references/strategy.md) | Choosing levels, mapping risk to tests, deciding what not to automate |
| [Selectors and fixtures](references/selectors-and-fixtures.md) | Writing locators, mocking the network, creating data and auth state |
| [Visual and accessibility](references/visual-and-accessibility.md) | Adding screenshot or accessibility checks without creating noise or false confidence |
| [Failure modes](references/failure-modes.md) | Triaging flake, mock drift, CI-only failures or unsafe artifacts |
| [Sources](references/sources.md) | Checking a runner version, query API or accessibility claim and its date |
