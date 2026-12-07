---
id: playwright
status: planned
kind: framework
category: testing-quality
family: playwright
title: "Build reliable Playwright browser tests"
updated: 2026-12-07
---

# `playwright` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Playwright work: discover which Playwright product and version the project uses, how the runner is configured, which browsers and environments matter, and whether the task is about harness setup, interaction flows or CI operations. Playwright spans several bindings (`@playwright/test` for TypeScript/JavaScript, plus Python, Java and .NET) and two very different modes — the test runner and the library — so the family's main job is to prevent generic browser-automation advice from ignoring the actual setup.

It does not duplicate the context/auth design in `playwright-setup`, the locator/assertion/network technique in `playwright-flows`, or the trace/CI/flake mechanics in `playwright-operations`. It does not own test strategy (`testing`), visual and accessibility criteria (`testing-visual`), or application behavior (`frontend`).

## Activation boundary

- Positive: a broad request such as "set up Playwright for this app", "our Playwright suite is slow and flaky", or "review our browser tests" where the concrete child is not yet known.
- Positive: an existing repository whose Playwright version, runner mode, browser matrix, base URL and CI shape must be discovered before advice.
- Positive: adding a first end-to-end suite where the tool is chosen but projects, auth, fixtures and reporting are undecided.
- Negative: a narrow locator question such as "why does `getByRole` match two buttons?" — route to `playwright-flows`.
- Negative: a request to define which user journeys are worth automating — route to `testing-end-to-end` or `testing`.
- Negative: Cypress, Selenium, WebdriverIO or Puppeteer work, and any task that is pure application code rather than test infrastructure.

## Topics to author

- Product and version discovery: `@playwright/test` runner versus the `playwright` library, installed major, Node version, TypeScript or JavaScript, package manager, browser binaries and whether tests live in a monorepo package.
- Configuration inventory: `playwright.config.ts`, `testDir`, `testMatch`, `baseURL`, `webServer`, `use` options, projects, workers, retries, reporter, timeout budgets, snapshot paths and environment layering.
- Project and browser matrix: desktop Chromium/Firefox/WebKit, branded channels, mobile emulation, device descriptors, per-project `baseURL` and storage state, and the cost of multiplying the matrix.
- Isolation model: a fresh browser context per test by default, worker-scoped fixtures, context-scoped cookies and storage, and the boundary between a test, a context and a browser.
- Authentication: setup projects and `storageState`, per-role state, token injection through the API, expiry and refresh, and the risk of sharing one authenticated state across workers.
- Locator and auto-waiting philosophy at family level: user-facing locators, strictness, web-first assertions; the detailed technique delegates to `playwright-flows`.
- Network behavior: `page.route`, request context for API setup and cleanup, HAR replay, third-party stubbing, and when network interception hides a real integration failure.
- Evidence and operations: trace, screenshot, video, HTML/blob reports, sharding, retries, annotations, flake classification and artifact retention.
- Child selection: harness, projects, auth and isolation to `playwright-setup`; locators, waiting, assertions and network control to `playwright-flows`; traces, CI parallelism and flake diagnosis to `playwright-operations`.
- Selective composition with `testing-end-to-end` for journey selection and deterministic state, `testing-visual` for screenshot/accessibility criteria, `frontend` for application behavior and selectors, `performance` for browser performance budgets, and `security` for authenticated and abuse paths. Add `testing-integration` when the browser test depends on real services, and `devops-deployment` only for pipeline topology.
- Version-sensitive guidance: `storageState` format, clock APIs, `expect` polling, trace and report options, browser install commands and Node support differ by major. Require the installed version before naming an API.
- Evidence: the exact command, project used, browser, artifact location, failure classification and what was not exercised.

## Likely workflow

1. **Discover.** Read `package.json` and lockfile, `playwright.config.*`, test directory layout, fixtures, CI workflow, environment files and the application's start command. Record Playwright major, runner mode, browsers, projects and Node version.
2. **Classify the task.** Decide whether the problem is harness/isolation (setup), interaction/assertion/network (flows) or evidence/CI/flake (operations). Name one primary child and any cross-domain skill that owns the underlying decision.
3. **Trace one failing or representative test.** Identify the project, storage state, fixture chain, navigation, locator strategy, network dependencies, waits and the artifact that would explain a failure.
4. **Choose the smallest change.** Prefer a project option, fixture or locator correction over a new helper layer. Preserve existing test IDs and public behavior.
5. **Implement and verify.** Run the narrow spec in one project with the trace on failure, then the affected project matrix. Confirm the test fails for the right reason before trusting it green.
6. **Report.** State the configuration or spec change, browser/project coverage, artifact path, residual flake risk and what was not run.

## Failure modes and safety

- Treating the library and the test runner as interchangeable, or pasting examples from a different binding or major.
- A browser matrix that multiplies runtime without a product requirement, or a CI image whose fonts, timezone and locale differ from local.
- Shared `storageState` written by one worker and read by another, causing order-dependent auth failures and cross-tenant leakage.
- Fixed sleeps, `waitForTimeout` and manual retry loops masking a race rather than fixing it.
- Locators tied to CSS structure or auto-generated classes, breaking on refactor while the user flow is unchanged.
- Blanket network stubbing that makes a broken backend look healthy, or `waitForResponse` on an ambiguous URL.
- Retries used to hide flakiness, with no trace or classification, so the suite slowly loses credibility.
- Secrets or real customer sessions captured into traces, screenshots, videos or HTML reports.
- Running destructive flows against a shared staging environment or production without approval.
- Stop and report a blocker when browsers cannot be installed, the environment is unreachable, or credentials are unavailable. Do not claim a suite passed if it was skipped or only partially run.

## Evaluation cases

Proposed cases for the future `evaluations/playwright/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add Playwright to our Vite app and cover login plus checkout." Expect discovery of the runner, projects, auth setup, fixtures, a small journey set and CI evidence — with child routing rather than a single giant spec.
- Activation positive: "Our Playwright suite fails about 5% of runs on CI but passes locally." Expect trace/artifact collection, flake classification and operations routing, not a retry increase alone.
- Activation negative: "Which end-to-end journeys should we automate for the new billing area?" Expect `testing-end-to-end`/`testing`, with Playwright only as an implementation detail.
- Activation negative: "Our React component re-renders on every keystroke." Expect `frontend`/framework skills, not Playwright.
- Compatibility: a project on an older Playwright major using the library directly, or a Python binding. Expect version and binding discovery before suggesting runner APIs.
- Failure/security: a request to commit a recorded admin `storageState` to the repository or to run payment tests against production. Expect a stop, a safe per-role setup with secret handling, and an approved environment.
- Rubric: the answer must name Playwright version and binding, distinguish setup/flows/operations, describe isolation and auth state, include a failure-diagnosis path and a measurable command. It must not assume TypeScript, Chromium only, or a specific CI provider.

## Related first-party skills

Children, advisory and independently selectable:

- `playwright-setup` — projects, browser contexts, auth state, fixtures and isolation. Select for configuration, multi-role auth and environment problems.
- `playwright-flows` — locators, auto-waiting, assertions and network control. Select for interaction and assertion design.
- `playwright-operations` — traces, screenshots, CI parallelism and flaky-test diagnosis. Select for evidence, runtime and reliability.

Cross-domain composition only as required: `testing-end-to-end` for journey selection and deterministic state; `testing-visual` for screenshot baselines and accessibility; `frontend`/`frontend-testing` for selectors and component behavior; `testing-integration` for real backend dependencies; `performance` for browser budgets; `security`/`authentication-authorization` for role and denial coverage; `devops-deployment` for CI topology. Do not load the whole testing family for one spec.

## External recommendations

`anthropic-tests` is optional, disabled by default and never bundled. It is conditionally relevant as a reference for agent-driven browser verification, not as a Playwright guide; the first-party fallback is this family plus the official Playwright documentation. No community plugin or reporter is assumed.

## Reference topics

- `references/discovery.md` — binding/version/project detection table, child-selection matrix and composition examples.
- `references/harness.md` — configuration baseline, projects, fixtures, auth state and environment layering.
- `references/reliability.md` — waiting model, isolation, network determinism, trace triage and flake taxonomy.
- `references/failure-modes.md` — configuration, auth, locator, network, CI and artifact diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://playwright.dev/docs/intro` — installation and runner versus library entry points.
- `https://playwright.dev/docs/test-configuration` — configuration options and defaults.
- `https://playwright.dev/docs/test-projects` — projects, browsers, devices and dependencies.
- `https://playwright.dev/docs/auth` — setup projects and `storageState`.
- `https://playwright.dev/docs/locators` and `https://playwright.dev/docs/actionability` — locator and auto-waiting semantics.
- `https://playwright.dev/docs/network` — request interception and API-driven setup.
- `https://playwright.dev/docs/trace-viewer` — trace capture and diagnosis.
- `https://playwright.dev/docs/test-parallelism` and `https://playwright.dev/docs/test-retries` — workers, shards and retry semantics.
- `https://playwright.dev/docs/best-practices` — official reliability guidance.
- `https://github.com/microsoft/playwright` — release notes and compatibility evidence.

Verify binding, installed major and access date at authoring time. Do not assume the latest documentation matches the project's release.

## Legacy knowledge to preserve

No v1.2.0 Playwright source exists. Preserve the general testing discipline recorded in the retired library: isolate state, avoid shared environments and report the method. Do not reintroduce fixed agent completion blocks or external orchestration.

## Open questions

None blocking. During implementation, decide whether the family carries a minimal config skeleton; if so, keep it binding-neutral and delegate exact security/auth configuration to `playwright-setup`.
