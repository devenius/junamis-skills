---
name: cypress
description: "Build and review Cypress browser tests for end-to-end or component testing: discover the Cypress major, config shape, browser support and testing type, choose between E2E and component tests, structure specs and support files, and select the right Cypress capability or peer tool. Use when setting up Cypress, deciding E2E versus component testing, or choosing between Cypress and Playwright. Does not teach Jest or generic test strategy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cypress
  category: testing-quality
  kind: framework
---

# Cypress

Cypress runs your app inside a real browser process that the test controls directly. That makes it strong for JavaScript teams who want an interactive runner, fast network stubbing and component tests next to their source. It is a *runner*, not a test strategy: decide what evidence you need first, then use Cypress to produce it.

## Purpose and activation

Activate when the task is to:

- set up or review Cypress in a project (config, support files, spec layout, browser choice);
- decide between Cypress end-to-end testing and Cypress component testing;
- choose between Cypress, Playwright or a unit runner for a given job;
- triage a Cypress suite that is slow, flaky or hard to debug at the framework level;
- route a Cypress problem to `cypress-flows` (authoring) or `cypress-operations` (CI, artifacts, flake).

Outcome: a named testing type, the installed Cypress major and browser, a spec/support structure, and a focused command that proves the change.

## When not to use

- The concrete task is writing commands, selectors, intercepts or component tests: use `cypress-flows`.
- The concrete task is CI, parallelization, videos/screenshots, retries or quarantine: use `cypress-operations`.
- You need a different browser engine matrix, multi-tab/multi-origin breadth or a non-JS test language: consider `playwright` and read `references/tool-selection.md`.
- The question is test strategy, levels or release evidence: use `testing` or `testing-end-to-end`.
- The question is app-specific selectors, layout or accessibility method: use the `frontend*` skills.
- The task is a unit test in Jest or Vitest: use `jest` or `vitest`.
- The request is to install a paid Cloud plan or change org billing: out of scope; record it as an external dependency.

## Project discovery

Record before recommending anything:

1. **Cypress major and version.** Read `package.json`, the lockfile and `cypress version`. Cypress 16 is current (16.5.0 checked 2026-12-08); older majors differ in defaults, config loading and browser support. Never quote a default from memory.
2. **Config file and module system.** Find `cypress.config.{js,ts,mjs,cjs,mts,cts}`. Cypress decides ESM versus CommonJS from the file extension and the nearest `package.json` `type`; it no longer retries the other format. Note whether `e2e` and `component` blocks both exist.
3. **Testing type(s).** Which of E2E or component testing is configured, and which `specPattern`, `supportFile` and dev server apply.
4. **Browser(s).** What CI and developers actually launch. Electron is deprecated as a test browser; prefer an installed Chrome/Chromium/Edge/Firefox/WebKit.
5. **App shape.** Base URL, auth model, backend availability, cross-origin needs, and whether a component dev server (Vite, webpack, or a framework preset) is present.
6. **Existing suite.** Spec count, average runtime, flake rate, retries config, artifact retention and the exact focused and full commands.
7. **Constraints.** Node version, package manager, CI provider, secrets handling, and whether tests may hit a shared environment.

If the version or browser cannot be established, say so and give version-branching advice instead of a single answer.

## Workflow

1. **Frame the evidence.** Name the failure this test must catch. If it is a rule in one module, a unit runner is cheaper; if it is a critical journey through the deployed UI, that is E2E.
2. **Choose the testing type deliberately.** Use the table below; record the reason, not just the choice.
3. **Establish the baseline.** Run the existing suite (or one spec) with the installed browser. Capture the config Cypress reports in the app's Settings panel or via `cypress run` output.
4. **Make the smallest structural change.** Add or fix one spec, one support file entry, or one config key. Keep unrelated refactoring out.
5. **Keep tests independent.** Rely on Cypress's per-test isolation; do not chain state between tests to make them pass.
6. **Stub the boundary you do not own.** Use intercepts for slow or nondeterministic network; keep at least one real end-to-end path for the critical journey.
7. **Verify narrowly, then broadly.** Run the single spec headless, then the affected folder, then the CI-shaped command. Confirm the test can fail for the intended reason.
8. **Report.** State testing type, Cypress/browser versions, what changed, what ran, and what remains for operations or another skill.

### E2E versus component

| Signal | Choose E2E | Choose component |
|---|---|---|
| Risk is wiring, routing, auth, real backend or a multi-page journey | Yes | No |
| Risk is one component's states, props, events or error UI | No | Yes |
| Need real cookies, redirects, cross-origin or full app shell | Yes | No |
| Want fast feedback and a dev server hot loop | Slower | Yes |
| Need to seed/observe a database | Yes | Mock at the boundary |

Component testing still needs a `devServer` in the `component` block and its own support file and `indexHtmlFile`. It is not "unit testing": the component mounts in a real browser.

### Browser support

Cypress drives the browser you launch with `--browser`, not a bundled engine only. Chrome, Chromium, Edge, Firefox and WebKit are supported; the packaged Electron browser is deprecated as a test browser and should not be the silent default. Cross-browser behaviour still differs: layout, focus, native events and `fetch`/XHR interception can diverge by engine. Record which browser proved the test and which were skipped. If a bug only reproduces in one engine, keep it in that engine's job rather than weakening the assertion everywhere.

### Project structure

A conventional layout keeps intent visible:

- `cypress/e2e/**/*.cy.{js,ts,jsx,tsx}` for end-to-end specs and `cypress/component/**` for component specs, each with its own support file.
- `cypress/support/e2e.ts` and `cypress/support/component.ts` loaded before specs; shared commands and hooks live there, not in every spec.
- `cypress/fixtures/` for static test data, `cypress/screenshots/` and `cypress/videos/` as generated artifacts (never committed), and `cypress/downloads/` for files the app produces.
- `cypress.config.ts` at the project root, with `e2e` and `component` blocks. `baseUrl` belongs in config, not hard-coded in `cy.visit()`.

Confirm this against the project's actual `specPattern` and `supportFile`; do not impose a structure a working project does not use.

### Selection with peers

- `cypress` versus `playwright`: both are real-browser E2E tools. Read `references/tool-selection.md` for the tradeoffs (language ecosystem, browser engines, parallelization model, component testing, debugging). Choose from the project's constraints, not preference.
- `cypress` versus `testing*`: `testing` owns the portfolio decision; Cypress is one instrument. Do not answer a strategy question with a Cypress recipe.
- `cypress` versus `frontend*`: the frontend skill owns how the UI behaves and is queried; Cypress owns driving and asserting it.

## Correctness, security and operations

**Correctness.** Assert user-visible outcomes, not implementation calls. A stub assertion is valid only when the call *is* the contract. Rely on retry-ability rather than fixed waits; a `cy.wait(ms)` is a smell. Keep one chain focused on one subject.

**Security.** Never put production credentials, tokens or customer data in specs, fixtures, `cypress.env.json` or artifacts. Log in through a session or API helper against an isolated environment. Do not disable TLS verification or bypass auth to make a test pass. Screenshots and videos can capture secrets: mask sensitive typing and restrict artifact retention.

**Operations.** Treat runtime and flake as first-class: a slow gate gets bypassed. Record retries policy, artifact settings and the parallelization model. Version-dependent: 16.x changed typing speed and network defaults; confirm against the installed major.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Wrong testing type | Journey asserted with component mounts, or a single component dragged through full E2E | Re-classify with the table; move the test |
| Version assumed | Advice cites a default the installed major does not have | Run `cypress version`; re-read config; branch the advice |
| Flaky by timing | Passes on retry, fails with `.only()` | Replace sleeps with assertions/intercepts; fix the race |
| Order dependence | Passes together, fails alone | Remove shared state; honour per-test isolation |
| Config not loaded | Edited file is not the one Cypress uses | Check resolved config in Settings; look for a second config |
| Over-stubbing | Every request faked; the integration never runs | Keep one real critical path; stub edge cases |
| Shared-environment damage | Tests write to shared or production data | Stop; use an isolated environment and synthetic data |
| Unverified claim | "Tests pass" without a run or with filters | Mark unverified; state the missing browser/command |

## Verification and completion criteria

Use the project's real commands; never invent one.

- `npx cypress run --spec <path>` (or the package script) for the focused spec, in the same browser CI uses.
- The full relevant suite, then the CI command with the same config.
- For component tests, the component command with its dev server.
- A deliberate break that makes the test fail for the intended reason, then restored.

Complete when:

- the testing type is justified and the Cypress major/browser are named;
- the config actually in use is identified, not assumed;
- tests are independent and retry-ability replaces arbitrary waits;
- no secret or production data appears in specs, fixtures or artifacts;
- the focused run and what remains unrun are reported honestly;
- any CI/artifact/flake work is routed to `cypress-operations`.

## Related first-party skills

- `cypress-flows` (child) — commands, custom commands, selectors, retry-ability, intercepts, fixtures, sessions, component tests. Load for authoring.
- `cypress-operations` (child) — CI, parallelization, artifacts, flake handling, headless versus interactive. Load for pipeline or reliability work.
- `testing` / `testing-end-to-end` — portfolio and journey design; load before choosing a tool.
- `testing-unit` / `testing-integration` — cheaper levels for rules and real boundaries.
- `frontend` and its component skills — app structure, selectors and accessibility method.
- `playwright` (peer family) — alternative browser automation; compare, do not combine blindly.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Cypress entry, so no external skill applies. Use the official Cypress documentation and the installed version's release notes. First-party fallback: this family plus `testing-end-to-end`.

## Sources

- Cypress, *Configuration* (opened 2026-12-08; Cypress 16.5.0): https://docs.cypress.io/app/references/configuration
- Cypress, *Retry-ability* (opened 2026-12-08): https://docs.cypress.io/app/core-concepts/retry-ability
- Cypress, *Test Isolation* (opened 2026-12-08): https://docs.cypress.io/app/core-concepts/test-isolation
- Cypress, *Intercepting network requests* (opened 2026-12-08): https://docs.cypress.io/app/guides/network-requests
- Cypress, *Parallelization* (opened 2026-12-08): https://docs.cypress.io/cloud/features/smart-orchestration/parallelization
- Cypress, *Custom Commands* (opened 2026-12-08): https://docs.cypress.io/api/cypress-api/custom-commands
- Cypress, *Changelog* (16.5.0 released 2026-12-01): https://docs.cypress.io/app/references/changelog
- Node.js, *Releases* (Node 26.14.0 LTS, checked 2026-12-08): https://nodejs.org/en/download/releases

Version note: Cypress majors change config loading, defaults and browser support. The versions above were checked on 2026-12-08; always confirm the installed version before quoting a default.

## Reference map

- `references/discovery.md` — how to establish Cypress version, config, testing type, browser and project structure. Load at the start of any task.
- `references/testing-types.md` — E2E versus component decision detail, setup requirements and boundaries. Load when choosing or configuring a testing type.
- `references/tool-selection.md` — Cypress versus Playwright and versus unit/integration runners, with when to choose each. Load when the tool is not yet fixed.
- `references/failure-modes.md` — framework-level symptoms, diagnostics and recovery. Load when a suite is flaky or misbehaving.
- `references/sources.md` — verified pages, versions and claim-to-source map. Load when a claim depends on version or date.
