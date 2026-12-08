---
name: playwright
description: "Route and frame Playwright browser-testing work: discover the installed Playwright product (test runner versus library), major, binding, browsers, projects and CI shape, then decide whether the task is harness setup, interaction flow or operations. Use for broad requests such as setting up Playwright, reviewing a browser suite, or triaging a slow and flaky run before the concrete child is known. Does not teach locator mechanics, auth configuration or trace triage in depth."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: playwright
  category: testing-quality
  kind: framework
---

# Playwright

Playwright is not one thing. It is a test runner (`@playwright/test`), a browser-automation library (`playwright`, `playwright-core`), and several language bindings (TypeScript/JavaScript, Python, Java, .NET). Advice written for one binding, major or mode is often wrong for another. The family's job is to discover what is actually installed, classify the task, and route it to the smallest child or cross-domain skill that owns the decision.

## Purpose and activation

Activate when the task is to:

- set up Playwright for an application where the runner, projects, auth and reporting shape are still undecided;
- review or debug an existing browser suite whose failure does not yet point at one mechanism;
- decide whether a problem is configuration, a flow, or CI evidence;
- add a first end-to-end suite when the tool is chosen but the harness is not;
- choose between Playwright's children and adjacent testing or frontend skills;
- explain what a Playwright run can and cannot prove before it is trusted.

Outcome: a discovered version/binding/runner profile, one named primary child (plus any cross-domain skill), a smallest-change plan and a measurable verification command.

## When not to use

- The question is a locator, strict-mode, waiting or network-stub detail: use `playwright-flows`.
- The question is projects, browser matrix, `baseURL`, fixtures, auth state or worker isolation: use `playwright-setup`.
- The question is traces, sharding, retries, reporters, flake classification or artifact hygiene: use `playwright-operations`.
- The task is deciding which journeys are worth automating: use `testing-end-to-end` or `testing`.
- The task is screenshot baselines, responsive matrices or WCAG criteria: use `testing-visual` and `frontend-accessibility`.
- The tool is Cypress, Selenium, WebdriverIO or Puppeteer: use the matching skill (`cypress` exists in this library) or that tool's own documentation; do not stretch Playwright advice to fit.
- The task is pure application code, not test infrastructure: use the relevant `frontend*` or backend skill.

## Project discovery

Record this before naming an API or changing a config. Do not assume TypeScript, Chromium only, a specific CI provider, or the latest release.

| Signal | Where to look | Why it matters |
|---|---|---|
| Product and binding | `package.json`, lockfile, `requirements.txt`/`pyproject.toml`, `pom.xml`, `.csproj` | Runner vs library, and which API surface exists |
| Version | `npx playwright --version` or the lockfile | Option names, trace modes and defaults change by major |
| Runtime | `engines` in `package.json`, CI image, `.nvmrc` | Browser and Node support differ by release |
| Config | `playwright.config.ts`/`.js`/`.mjs`, or a framework/monorepo preset | `testDir`, `baseURL`, `use`, projects, webServer |
| Test layout | Test directory, fixture files, page objects, helpers | Ownership and reuse |
| Browsers | `playwright install` output, `PLAYWRIGHT_BROWSERS_PATH`, CI image | Missing binaries are a common false blocker |
| CI shape | Pipeline file, shards, retries, reporter, artifact retention | Explains local-versus-CI divergence |
| App lifecycle | Start command, readiness URL, env files | Whether `webServer` can manage it safely |

Verified anchors at authoring (2026-12-08): Playwright 1.65.2 (`@playwright/test` on npm), Node.js 26.14.0 LTS "Lithium". These are anchors, not assumptions about the target project. Playwright 1.65 no longer tests Node.js 20; use Node.js 22, 24 or 26 even though the package `engines` field still says `>=20`.

## Workflow

1. **Discover.** Read the manifest, lockfile, config and CI file. Run `npx playwright --version` and `npx playwright test --list` (or the binding's equivalent) to see projects and tests. Note what cannot run locally.
2. **Classify the task.** Use the routing table below. Pick one primary child; add a cross-domain skill only when the underlying decision is outside Playwright.
3. **Trace one representative test.** Identify its project, storage state, fixture chain, navigation, locators, network dependencies and what artifact would explain a failure.
4. **Choose the smallest change.** Prefer a project option, fixture or locator correction over a new helper layer. Preserve public behavior and existing test ids.
5. **Implement and verify.** Run the narrow spec in one project with a trace on failure, then the affected project matrix. Confirm the test can fail for the right reason before trusting a green run.
6. **Report.** State the change, projects and browsers covered, artifact path, residual flake risk, and what was not run.

### Child and cross-domain routing

| If the core question is… | Primary | Add only when needed |
|---|---|---|
| Config, projects, browsers, devices, `baseURL`, `webServer`, fixtures, auth state, workers | `playwright-setup` | `testing-test-data`, `security-secrets`, `frontend` |
| Locators, strictness, auto-waiting, assertions, network interception, uploads, frames, dialogs, clock | `playwright-flows` | `frontend-accessibility`, `testing-visual`, `frontend` |
| Traces, video, reporters, sharding, retries, timeouts, UI mode, flake classification, artifact retention | `playwright-operations` | `observability`, `security-secrets`, `devops-ci-cd` |
| Which journeys to automate, or suite size and cost | `testing-end-to-end` / `testing` | `playwright-flows` for implementation detail |
| Screenshot baselines, responsive matrix, accessibility | `testing-visual` / `frontend-accessibility` | `playwright-flows` |
| Application race, missing label, broken role | `frontend` / `frontend-accessibility` | `playwright-operations` for evidence |

If a request spans two children, fix the harness first, then the flow, then the evidence. A flake cannot be classified reliably while auth state or locators are still wrong.

## Correctness, security and operations

**Correctness.** A Playwright test is evidence only if it asserts a user-visible outcome and can fail. Prefer user-facing locators and web-first assertions; a passing test that asserts a spinner disappeared is not proof. State the browser, project and environment for every result.

**Security.** `storageState`, traces, screenshots, video and HTML reports can contain cookies, bearer tokens and personal data. Keep state files out of version control and artifacts, use synthetic accounts, and redact before retention. Never point a destructive or payment flow at production without an approved environment and explicit authority.

**Performance.** Browser matrix size and always-on traces dominate runtime. Measure wall-clock and flake rate before adding workers, shards or retries. A suite that is green only with retries is not reliable.

**Version sensitivity (mark in any advice).** `storageState` contents, trace modes, reporter options, clock APIs, test-runner features and browser install commands change by major. Confirm the installed version before naming an option. In Playwright 1.65, for example, actions also wait for an element to be not `inert`, and a sharded run with no matching tests fails unless `--pass-with-no-tests` is passed.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Library and runner treated as interchangeable | Advice cites a runner fixture in a plain library script, or vice versa | Establish `@playwright/test` vs `playwright` first |
| Advice from another binding or major | API does not exist in the installed version | Check the installed version and that binding's docs |
| Matrix multiplies runtime without a requirement | Every browser × role × environment runs on each commit | One fast browser for feedback, full matrix on schedule or release |
| Shared `storageState` across workers | Order-dependent auth failures, cross-tenant leakage | Per-role, per-worker state; see `playwright-setup` |
| Fixed sleeps or manual retries | `waitForTimeout`, retry loops in helpers | Replace with web-first assertions; see `playwright-flows` |
| CSS or generated-class locators | Breaks on refactor while the flow is unchanged | Role and accessible name, scoped; see `playwright-flows` |
| Blanket stubbing hides a broken backend | Test passes while the integration is down | Stub only the dependency that is not under test |
| Retries hide flake with no evidence | CI green, no trace or classification | Capture trace, classify, fix or quarantine with owner |
| Secrets in artifacts | Cookies or tokens in trace/report uploads | Redact, restrict access, rotate; see `playwright-operations` |
| Destructive flow on shared staging or production | Real side effects | Stop; require an isolated environment and approval |

Stop and report a blocker when browsers cannot be installed, the app cannot be started, credentials are unavailable, or the environment is unreachable. Do not claim a suite passed if it was skipped, sharded partially, or only run in one project.

## Verification and completion criteria

Use the project's real commands and record the output:

- `npx playwright --version` and the runtime version (Node.js or binding).
- `npx playwright test --list` to confirm projects, test count and file layout.
- The narrow spec in one project: `npx playwright test path/to/spec.ts --project=<name>`.
- The affected matrix with the intended worker count.
- A trace or report opened from a deliberate failure, not only from a green run.

Complete when:

- the Playwright product, binding, major and runtime are recorded;
- the task has one named primary child and any cross-domain skill, with the boundary stated;
- browsers and projects exercised are listed, and unrun projects are reported as gaps;
- a failure produces an artifact that explains it, retained safely;
- no retry or timeout increase is presented as a fix;
- the command and its result are stated, and unverified claims are absent.

## Related first-party skills

Children are advisory and independently selectable; never load all of them for one task.

| Skill | Load when | Boundary |
|---|---|---|
| `playwright-setup` | Config, projects, browser/device matrix, `baseURL`, `webServer`, fixtures, auth state, workers | Harness and isolation |
| `playwright-flows` | Locators, strictness, auto-waiting, assertions, network control, frames, uploads, clock | Interaction technique |
| `playwright-operations` | Traces, screenshots, video, reporters, sharding, retries, timeouts, UI mode, flake policy | Evidence and CI operations |
| `testing-end-to-end` | Deciding which journeys justify the browser | Journey selection and state design |
| `testing` | Comparing browser tests against other levels, or setting suite policy | Strategy and portfolio |
| `testing-visual` | Screenshot baselines, responsive checks, accessibility criteria on the same flow | Visual/accommodation standard |
| `testing-integration` | The browser test depends on real services or data stores | Provisioning and isolation |
| `frontend` / `frontend-testing` | The application behavior or selector is the subject | Application ownership |
| `frontend-accessibility` | Roles, labels, focus or keyboard behavior need review | Accessibility standard |
| `testing-test-data` | Per-worker users, tenants and cleanup become the constraint | Data lifecycle |
| `security` / `security-secrets` | Authenticated, denial or credential-handling paths | Authorization and secret handling |
| `performance` | Browser performance budgets are the question, not correctness | Measurement method |
| `observability` | Correlating a browser failure with server logs or traces | Server-side evidence |
| `devops-deployment` / `devops-ci-cd` | Pipeline topology, runners, artifact storage | CI platform ownership |

Composition rule: add a cross-domain skill only when its decision is required. A navigation spec does not need deployment or state-management skills.

## External recommendations

`anthropic-tests` (`anthropics/skills`, selector `webapp-testing`) is optional, disabled by default and never bundled. It is conditionally relevant as a reference for agent-driven browser verification, not as a Playwright guide. First-party fallback: this family plus the official Playwright documentation. No community plugin or reporter is assumed. Do not install or copy the external skill.

## Sources

- Playwright, *Release notes* (current major features and browser versions; checked 2026-12-08): https://playwright.dev/docs/release-notes
- Playwright, *Installation* (runner vs library, system requirements; checked 2026-12-08): https://playwright.dev/docs/intro
- Playwright, *Best Practices* (isolation, web-first assertions, auth; checked 2026-12-08): https://playwright.dev/docs/best-practices
- Playwright, *Test configuration* (checked 2026-12-08): https://playwright.dev/docs/test-configuration
- Playwright, *Projects* (checked 2026-12-08): https://playwright.dev/docs/test-projects
- `@playwright/test` package metadata, npm registry (version 1.65.2; checked 2026-12-08): https://registry.npmjs.org/@playwright/test/latest
- Node.js, *Node.js releases* (26.14.0 LTS "Lithium"; checked 2026-12-08): https://nodejs.org/en/about/previous-releases
- Node.js distribution index (release dates and LTS lines; checked 2026-12-08): https://nodejs.org/dist/index.json

Version caveat: Playwright 1.65.2 and Node.js 26.14.0 are the checked anchors. Browser binaries, options and defaults move with every Playwright minor; discover the target's installed versions before giving version-specific advice.

## Reference map

| File | Load when |
|---|---|
| [Discovery](references/discovery.md) | Identifying binding, major, runner mode, browsers and project shape from a repository |
| [Harness](references/harness.md) | The task touches config, projects, fixtures, auth state or environment layering |
| [Reliability](references/reliability.md) | Deciding why a suite is flaky, slow or untrustworthy at a family level |
| [Failure modes](references/failure-modes.md) | A run fails and the cause could be config, auth, locator, network, CI or artifacts |
| [Sources](references/sources.md) | Checking a version, date or official claim before citing it |
