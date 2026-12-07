---
name: testing-end-to-end
description: "Design a small, trustworthy end-to-end suite: rank the few journeys whose failure would block a release, locate elements by user-facing semantics, create deterministic users and data, isolate tests for parallel runs, and triage flakes with evidence. Use when choosing launch journeys, pruning an unreliable E2E suite, fixing cross-test data or auth dependence, or deciding what belongs in E2E rather than integration. Does not own runner configuration, locator mechanics or visual baselines."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# End-to-end testing

An end-to-end test is expensive, so it should prove the few things only the whole stack can prove: the auth handshake, routing, deployment configuration, a third-party redirect, the real persistence path. Most E2E suites fail because they mirror the manual regression plan, depend on shared state, and treat retries as reliability. Pick journeys by harm, create state through supported seams, and make every failure diagnosable.

## Purpose and activation

Activate when the task is to:

- decide which user journeys must work before launch, by risk rather than by feature count;
- prune a large or distrusted E2E suite without losing release-blocking coverage;
- move setup out of the UI and into APIs, seeds or fixtures;
- design selectors and assertions that survive cosmetic change;
- isolate users, tenants and data for parallel execution;
- add role and denial-path coverage to a journey;
- triage a flaky journey and decide whether to fix, quarantine or delete it;
- set a runtime budget and split smoke from full runs.

Outcome: a ranked journey set with risk rationale, deterministic state per journey, stable selectors, isolated parallel execution, actionable failure artifacts and an explicit list of risks left to lower levels.

## When not to use

- The journey is chosen and the task is locator or assertion technique: use `playwright-flows` (planned) or the installed runner's documentation.
- The task is configuring projects, browsers, `baseURL` or auth storage: use `playwright-setup` (planned).
- The task is screenshot diffing, responsive matrices or accessibility rule selection: use `testing-visual`.
- The task is API schema compatibility between services: use `testing-contract`.
- The task is real database or broker provisioning: use `testing-integration`.
- The task is load, soak or capacity: use `testing-load`.
- The task is designing roles, sessions or tenant authorization: use `authentication-authorization`; this skill proves the resulting journeys.
- The environment has no test tenant, sandbox or synthetic data and only production is available: stop; that is not an E2E target.

## Project discovery

Record before proposing journeys:

1. **Product and risk.** Revenue, access-control, safety, regulatory and support-cost paths; what would trigger a rollback.
2. **Runner and versions.** Playwright, Cypress, Selenium, WebdriverIO or an API-level harness; browser versions, Node/runtime, config and CI image.
3. **Environments.** Local, preview, staging or ephemeral; how the app is started; service dependencies, feature flags and seeded tenants.
4. **Auth model.** Login methods, MFA, roles, tenants, session lifetime and whether storage state or programmatic login is supported.
5. **Data sources.** APIs, seed scripts, fixtures, admin tools and cleanup hooks; whether records are shared or per-run.
6. **Existing suite.** Journey list, runtime, flake history, retries, sharding, skipped tests and artifact retention.
7. **CI budget.** Workers, browser install cost, shard strategy and the wall-clock limit for pull requests.
8. **Acceptance.** Which journeys must pass for release, which roles must be denied, and what can be proven more cheaply below E2E.

If a journey depends on an environment or sandbox that cannot be provisioned safely, write the gap down before claiming coverage.

## Workflow

1. **List candidate journeys in user language.** "A returning customer pays an overdue invoice", not "POST /payments returns 201".
2. **Rank by harm and likelihood.** Use blast radius, failure frequency, regulatory exposure and the "would we roll back for this?" test. Keep a handful.
3. **Remove what lower levels prove.** Validation branches, pure mapping and component states belong in unit or integration tests. Keep only cross-boundary behavior.
4. **Define state per journey.** Specify the starting user, tenant, records and flags; create them through an API, seed or fixture, never by clicking through setup UI.
5. **Choose selectors and outcomes.** Anchor on role and accessible name; assert the business outcome the user or operator cares about.
6. **Isolate.** Unique data per run and worker, a session per role, no ordering dependency, safe parallel execution.
7. **Prove failure.** Break the journey at a realistic point and confirm the test fails with an actionable artifact; restore and confirm green.
8. **Set the run policy.** Smoke on every change, full on a schedule or release gate; track runtime, flake rate and quarantined journeys.
9. **Report.** State journeys covered, risks left to other levels, environment and versions, evidence and residual gaps.

### Journey ranking

| Factor | High risk | Low risk |
|---|---|---|
| Money | Checkout, refund, payout, invoicing | Cosmetic preference |
| Access | Sign-in, role change, tenant switch, denial | Public marketing page |
| Data integrity | Irreversible delete, migration, import | Reversible label edit |
| Safety or regulated data | Medical, financial, child-facing | Internal dashboard copy |
| Blast radius | Every user or every tenant | One optional integration |
| Likelihood of breakage | Recent change, third party, feature flag | Stable for quarters |
| Lower-level coverage | Cannot be proven below the browser | Already covered by integration |

A journey earns E2E only when the risk is high **and** the failure cannot be detected more cheaply. Record the reason for each inclusion and exclusion.

### Selector hierarchy

| Priority | Selector | Use when | Avoid |
|---|---|---|---|
| 1 | Role plus accessible name | Buttons, links, headings, fields, dialogs | Ambiguous duplicate names |
| 2 | Label, placeholder or visible text | Form fields without a strong role name | Copy that changes with i18n |
| 3 | Stable semantic attribute | Domain-specific control with no role | Generated or volatile values |
| 4 | Dedicated test id | No stable user-facing handle exists | Using it for everything |
| Never | CSS path, tag chain, DOM position, auto-generated class | — | Cosmetic refactors break the test |

A selector is a contract with the UI. If `getByRole` cannot find a control, the accessibility tree may be wrong; fix the UI before adding a test id. For strict-mode or locator mechanics, use `playwright-flows` (planned).

### State, auth and isolation

- **Create through the narrowest seam.** A test-only API, factory endpoint, CLI seed or database fixture is faster and clearer than UI setup.
- **Unique per run.** Include a run or worker identifier in emails, tenant slugs and business keys; never collide with seeded rows.
- **One session per role.** Programmatic login or stored auth state per role and tenant; do not reuse an admin session to test a member path.
- **Denial is a journey.** At least one authenticated user must be unable to read another tenant's record or perform a forbidden action.
- **Cleanup or ephemeral.** Prefer disposable environments or per-run tenants. If cleanup is needed, delete only what the run created, in dependency order.
- **No shared mutable account.** Parallel workers mutating the same profile produce order-dependent failures.
- **Feature flags.** Set them explicitly per run; a flag flipped in a shared environment invalidates the result.

Playwright 1.65.2 is a verified anchor, not an assumption. Discover the installed runner and browser versions before using version-specific APIs or config keys.

### Runtime and parallelism

| Lever | Safe use | Limit |
|---|---|---|
| Workers | Raise until CPU, database or tenant contention appears | More workers can increase flake if data is shared |
| Sharding | Split by file or timing across CI jobs | Each shard needs the same environment and seed contract |
| Smoke subset | Tag release-blocking journeys for every pull request | The full suite still needs a schedule |
| Retries | Capture the first failure for triage | Never the default path to green |
| Trace/video | Keep on first retry or failure | Artifacts can contain personal data; redact and expire |

Measure wall-clock time and flake rate rather than guessing. A suite that is green only with retries is not reliable.

## Correctness, security, performance and operability

**Correctness.** Assert the outcome that matters: the order is paid, the record is visible, the denial is shown, the confirmation is sent. "The page loaded" is not an assertion. Prove the test fails when the journey breaks.

**Security.** Never run against production, a live payment card or real customer data. Use a sandbox, test tenant and synthetic identities. Cover unauthenticated, wrong-role and cross-tenant denial. Keep credentials out of traces, screenshots, videos and logs; redact cookies, authorization headers and personal fields before retaining artifacts.

**Performance.** Treat journey duration as a budget, not a benchmark. Keep E2E small; do not measure page performance with a correctness test. Use `testing-load` or `performance` when timing is the question.

**Accessibility.** A journey should be operable by keyboard for its critical controls, and an accessible name is also a stable selector. Visual and full WCAG review remain with `testing-visual` and `frontend-accessibility`.

**Operability.** Name the journey by scenario. Attach a trace, screenshot, video, server log or request id on failure. Make the environment and versions visible in the report. Quarantine only with an owner, reason and expiry.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Manual plan mirrored | Slow suite duplicates lower-level coverage | Rank by harm; delete journeys another level proves |
| Setup through the UI | Failure points at setup, runtime balloons | Create users and records through API or seed |
| Shared account or tenant | Passes alone, fails together or in parallel | Unique data per run and worker; session per role |
| CSS or copy selector | Cosmetic or i18n change breaks the test | Move to role and accessible name; add a deliberate test id only as fallback |
| Fixed sleep or animation wait | Passes only on a fast machine | Wait on a user-visible condition; use web-first assertions |
| Retry to green | CI green, users still see the bug | Capture first failure, fix cause, report residual flake |
| Asserting page load only | Test passes when the business outcome fails | Assert persisted state, visible result or confirmation |
| Environment guard skips | Green suite with silently skipped journeys | Fail or report skipped release-blocking journeys explicitly |
| Shared staging with real data | Personal data in artifacts or side effects | Stop; require sandbox and synthetic records |
| Artifact leak | Tokens or PII in trace, video or screenshot | Redact, restrict access, expire retention, rotate exposed secrets |
| Unbounded journey | One test covers five flows and is hard to diagnose | Split by user outcome; keep setup shared |
| Third-party flake | Redirect or sandbox intermittently unavailable | Isolate, stub where honest, mark the dependency and retry policy |

## Verification and completion criteria

Use the project's real commands and record the output:

- Smoke run of the ranked journeys against the target environment.
- Full journey run, including at least one denied or cross-tenant path.
- Parallel run at the CI worker count, plus a repeated run of a suspicious journey.
- Failure proof: break one journey at a realistic point and confirm an actionable artifact, then restore.
- Artifact review: confirm traces and screenshots do not expose credentials or personal data.
- Runtime and flake report: wall-clock duration, retries, quarantined journeys and skipped tests.

Complete when:

- every journey has a risk rationale and a named lower-level alternative;
- state is created through a supported seam with unique data per run;
- selectors use role and accessible name or a justified fallback;
- auth, role and denial coverage match the authorization model;
- tests are parallel-safe and have no fixed sleeps or order dependence;
- a failure produces the artifact needed to diagnose it, safely retained;
- the environment, runner and browser versions are recorded;
- skipped or unrun journeys are reported as gaps, not passes.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `testing` | Journeys compete with other levels in the portfolio | Strategy and risk budget |
| `testing-integration` | The risk is one boundary and does not need the full stack | Provisioning and isolation |
| `testing-contract` | The gap is interface compatibility between services | Contract artifacts and gates |
| `testing-test-data` | Journeys need synthetic users, tenants and cleanup | Data lifecycle |
| `testing-visual` | The same journey needs screenshot or responsive checks | Visual baseline policy |
| `testing-regression` | A production failure needs a failing-first journey | Reproduction and minimization |
| `frontend-accessibility` | Accessible names, focus and keyboard behavior need review | Accessibility standard |
| `authentication-authorization` | Roles, tenants and denial paths are being designed | Authorization model |
| `playwright` (planned) | The chosen tool is Playwright and the family is available | Runner-specific setup and operations |
| `playwright-flows` (planned) | Locator, assertion or network-control mechanics are the issue | Locator API |
| `playwright-setup` (planned) | Projects, browsers, auth state or `baseURL` need configuration | Harness configuration |
| `playwright-operations` (planned) | Traces, sharding and CI flake diagnosis need tool detail | Runner operations |
| `devops-ci-cd` (planned) | The suite must attach to a pipeline stage or gate | CI topology |

## External recommendations

`agent-browser` (`vercel-labs/agent-browser`, selector `agent-browser`, Apache-2.0) is optional and advisory. It is conditionally relevant for agent-driven browser inspection while diagnosing a journey; it is not the test runner and is not a source of test content. Do not bundle it, install it by default or make it a dependency. First-party fallback: this skill, its references and the `playwright` family's official documentation.

## Sources

- Playwright, *Best Practices* (isolation, web-first assertions, auth; checked 2026-12-07): https://playwright.dev/docs/best-practices
- Playwright, *Locators* (role and accessible-name locators; checked 2026-12-07): https://playwright.dev/docs/locators
- Playwright, *Authentication* (storage state and setup projects; checked 2026-12-07): https://playwright.dev/docs/auth
- Playwright, *Test configuration* (workers, sharding and retries; checked 2026-12-07): https://playwright.dev/docs/test-configuration
- W3C, *WAI-ARIA Authoring Practices Guide* (roles and accessible names; checked 2026-12-07): https://www.w3.org/WAI/ARIA/apg/
- Martin Fowler, *The Practical Test Pyramid* (what belongs at the top; checked 2026-12-07): https://martinfowler.com/articles/practical-test-pyramid.html
- Cypress, *Best Practices* (tool-neutral isolation and selector advice; checked 2026-12-07): https://docs.cypress.io/app/core-concepts/best-practices

Version-dependent note: Playwright 1.65.2 and MSW 3.0.9 are batch anchors, not installed-version claims. Runner APIs, config keys, browser behavior and trace formats change by major; discover the installed versions before giving version-specific advice.

## Reference map

| File | Load when |
|---|---|
| [Journeys](references/journeys.md) | Ranking, pruning, journey records, coverage placement and smoke/full budgets |
| [Selectors](references/selectors.md) | Choosing locators, handling accessible-name pitfalls, i18n and strict-mode duplicates |
| [State](references/state.md) | API or seed setup, auth per role, unique data, parallel isolation and cleanup |
| [Failure modes](references/failure-modes.md) | Flake taxonomy, artifact triage, quarantine and false-green diagnosis |
| [Sources](references/sources.md) | Checking a runner version, date or official claim before citing it |
