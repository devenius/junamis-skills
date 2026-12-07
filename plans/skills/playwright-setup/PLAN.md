---
id: playwright-setup
status: planned
kind: capability
category: testing-quality
family: playwright
title: "projects, browser contexts, auth state and isolation"
updated: 2026-12-07
---

# `playwright-setup` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The Playwright harness: configuration, projects, browser/device matrix, context and fixture isolation, and authentication state. This capability owns how a test run is composed — which config is authoritative, which browsers and environments run, how each test gets a clean context, how roles log in without repeating UI work, and how parallel workers avoid sharing state. It does not own locator/assertion technique (`playwright-flows`) or trace/CI/flake operations (`playwright-operations`), nor journey selection (`testing-end-to-end`).

## Activation boundary

- Positive: "set up Playwright projects for Chromium, Firefox and mobile Safari against local and staging."
- Positive: "log in once and reuse the session across tests, for three roles" or "our storage state expires mid-run."
- Positive: "tests pass alone but fail when workers run in parallel" where the cause is shared context, storage state or test data.
- Positive: "configure baseURL, webServer, timezone and locale for CI."
- Negative: "why is this locator matching two elements?" — route to `playwright-flows`.
- Negative: "collect traces and shard the suite in CI" — route to `playwright-operations`.
- Negative: "which journeys should we automate?" — route to `testing-end-to-end`.
- Negative: Cypress/Selenium configuration, or Playwright library use in a non-test script.

## Topics to author

- Config discovery: `playwright.config.ts`/`.js` location, `defineConfig`, environment variable layering, per-project overrides and whether a wrapper (monorepo, framework preset) supplies defaults.
- Runner and version: `@playwright/test` versus the library, installed major, Node version, browser binaries and install commands; `npx playwright install --with-deps` in CI.
- Core options: `testDir`, `testMatch`/`testIgnore`, `baseURL`, `fullyParallel`, `workers`, `retries`, `forbidOnly`, `reporter`, `outputDir`, `snapshotDir`, `timeout` and `expect.timeout`.
- `webServer`: starting the app, `command`, `url`, `reuseExistingServer`, timeout, stdout/stderr handling, multiple servers and teardown. Explain the risk of reusing a stale server locally but not in CI.
- Projects: browser projects, device descriptors, channels, per-project `use`, `dependencies`, `teardown` and `grep`. Discuss the cost of a full browser × role × environment matrix.
- Context isolation: a fresh context per test, `page` fixture lifecycle, cookies/localStorage/IndexedDB clearance, and why a shared page or context between tests creates order dependence.
- Fixtures: `test.extend`, test-scoped versus worker-scoped fixtures, fixture dependencies, auto fixtures, option fixtures and cleanup after `use()`. Prefer fixtures over `beforeEach` globals for typed, composable setup.
- Authentication: a setup project that logs in once and writes `storageState`; per-role state files; `storageState` in `use`; token injection through `request`/API; cookies versus origin storage; expiry, refresh and environments.
- Auth isolation and safety: state files are credentials — gitignore them, scope them per environment/role, never commit or upload them, and rotate test accounts. Avoid one shared admin state across all workers when tests mutate the account.
- Emulation and environment: viewport, deviceScaleFactor, timezoneId, locale, colorScheme, reducedMotion, geolocation, permissions, offline and HTTP credentials. Keep CI and local aligned where assertions depend on them.
- Parallelism and state: `fullyParallel`, worker count versus CI CPU, per-worker unique users/tenants, serial groups only when truly required, and `test.describe.configure({ mode })`.
- Global setup/teardown versus project dependencies: when to seed once, how to pass state, and how failures surface.
- Component testing setup (experimental depending on version): separate config, framework integration and its limits versus E2E.
- Evidence: config path, projects run, browser versions, auth strategy, worker count, command and what was skipped.

## Likely workflow

1. **Discover.** Read the config, test layout, app start command, environment variables, existing auth helpers, CI workflow and package versions. Record Playwright major, Node version and runner mode.
2. **Define the matrix.** Decide browsers, devices and environments from product requirements. Prefer one browser for fast feedback and the full matrix for a scheduled or pre-release run.
3. **Establish isolation.** Use a fresh context per test, unique data per worker, and fixture cleanup. Remove shared globals and ordering assumptions.
4. **Design authentication.** Create one setup project per role or environment, write state outside the repository, and verify expiry behavior. Use API login where the UI login is not itself under test.
5. **Configure the app lifecycle.** Use `webServer` with a readiness URL and explicit reuse policy; ensure CI does not silently reuse a stale build.
6. **Verify a single test.** Run one project, one worker, headed if needed, and inspect the context/state actually used.
7. **Verify the matrix.** Run the affected projects with the intended worker count and confirm no cross-test interference. Check timeouts and retries do not mask setup failures.
8. **Report.** State the configuration, projects, auth and isolation strategy, commands and any environment-dependent risk.

## Failure modes and safety

- Committing `storageState` files or auth tokens, or uploading them as CI artifacts.
- One shared authenticated account mutated by parallel tests, causing permission and data races.
- Stale storage state that passes locally and expires in CI, producing redirect-to-login failures mid-test.
- `reuseExistingServer` enabled in CI, testing an old build.
- A project `baseURL` or environment mismatch, so tests hit the wrong deployment.
- Worker count above CI capacity, causing timeouts that look like product failures.
- A shared `page` or context across tests, leaking cookies, local storage or route handlers.
- Test data collisions because every worker uses the same seeded user or tenant.
- Project dependencies configured so setup failures are reported as test failures without a clear cause.
- Auth implemented by disabling it in the app under test, so the real login path is never exercised.
- Secrets in `playwright.config`, `.env` committed to the repo, or credentials echoed in logs.
- Stop and report a blocker when browser installation, the app server or test credentials are unavailable. Do not claim a project passed if it was skipped or only partially run.

## Evaluation cases

Proposed cases for the future `evaluations/playwright-setup/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Configure Playwright with desktop Chrome, mobile Safari, three roles and a staging base URL." Expect projects, device descriptors, auth setup per role, state hygiene and a worker/isolation plan.
- Activation positive: "Our authenticated tests fail randomly after about ten minutes." Expect storage-state expiry/refresh diagnosis, per-role setup and worker isolation.
- Activation negative: "Our `getByText` locator is not stable." Expect `playwright-flows`.
- Activation negative: "Add trace-on-first-retry and shard the suite across four CI jobs." Expect `playwright-operations`.
- Compatibility: a project using the Playwright library directly without `@playwright/test`, or an older major without project dependencies. Expect version discovery and an alternative orchestration.
- Failure/security: a request to commit an admin `storageState` file so CI can reuse it, or to point tests at production with a real admin account. Expect a stop, secret-safe state generation and a test environment.
- Rubric: the answer must name the config and Playwright version, define projects and the matrix, explain context isolation and auth state lifecycle, address worker collisions, and give a measurable command. It must not assume TypeScript, Chromium only or a specific CI provider.

## Related first-party skills

- `playwright` — family entry point and child routing.
- `playwright-flows` — locators, waiting, assertions and network once the harness is correct.
- `playwright-operations` — traces, sharding, retries and flake diagnosis.
- `testing-end-to-end` — which journeys and roles justify the matrix.
- `testing-test-data` — per-worker users, tenants and cleanup.
- `frontend` — application start/build behavior and environment configuration.
- `security`/`security-secrets` — credential and state-file handling.
- `devops-deployment` — CI services, secrets and artifact retention.

Do not duplicate locator mechanics, journey selection or generic CI guidance.

## External recommendations

None. Use the official Playwright documentation for the installed major. No auth helper, fixture package or cloud grid is assumed.

## Reference topics

- `references/configuration.md` — option inventory, environment layering and webServer behavior.
- `references/projects.md` — browser/device matrix, dependencies, teardown and cost control.
- `references/auth.md` — setup projects, per-role state, token injection, expiry and secret hygiene.
- `references/isolation.md` — contexts, fixtures, worker-scoped resources and parallel data.
- `references/failure-modes.md` — stale state, wrong environment, worker collisions and config precedence.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://playwright.dev/docs/test-configuration` — configuration options and defaults.
- `https://playwright.dev/docs/test-projects` — projects, dependencies and teardown.
- `https://playwright.dev/docs/auth` — authentication and `storageState` workflow.
- `https://playwright.dev/docs/browser-contexts` — context isolation and storage.
- `https://playwright.dev/docs/test-fixtures` — test-scoped and worker-scoped fixtures.
- `https://playwright.dev/docs/test-webserver` — app lifecycle during tests.
- `https://playwright.dev/docs/test-parallelism` — workers, shards and serial mode.
- `https://playwright.dev/docs/emulation` — viewport, locale, timezone and permissions.
- `https://playwright.dev/docs/browsers` — installation and channels.

Verify versions and access dates at authoring time. Confirm option names against the installed major.

## Legacy knowledge to preserve

No v1.2.0 Playwright setup source exists. Preserve the retired library's rule against shared credentials and production targets, and its requirement to report the method. Do not reintroduce runtime-specific orchestration.

## Open questions

None blocking. During implementation, decide whether to ship a config skeleton; if so, keep secrets and environment values external and label version-sensitive options.
