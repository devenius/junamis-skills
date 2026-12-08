---
name: jest
description: "Triage and route Jest work: discover the installed major, Node version, config source, transform chain, module system (CJS/ESM) and test environment, decide whether a problem is harness or test behaviour, and choose the right Jest capability or adjacent skill. Use for broad Jest setup, review or suite-triage requests. Does not own transforms, coverage or mocking mechanics."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: jest
  category: testing-quality
  kind: framework
---

# Jest

Jest is configured more than it is written. Nearly every confusing failure is a decision made in a config file: which transform runs, whether a file loads as CommonJS or ESM, which environment (`node` or `jsdom`) is active, and how a module specifier resolves. Discover those four things before touching a test.

## Purpose and activation

Activate when the task is to:

- set up Jest in a project or review an existing Jest configuration;
- triage a Jest suite that is slow, flaky, leaking handles or failing across files;
- decide whether a problem belongs to harness configuration (`jest-setup`) or test behaviour (`jest-tests`);
- choose between Jest and Vitest, or between Jest and Cypress/Playwright for a job;
- reconcile conflicting Jest advice from different majors or presets.

Outcome: the installed Jest and Node versions, the actual config in use, the transform and module system, a chosen environment, one primary child skill, and a measurable command.

## When not to use

- A narrow mocking, timer or async question ("why does `jest.mock` return undefined?"): use `jest-tests`.
- A transform, ESM, resolution, environment or coverage problem: use `jest-setup`.
- The project is on Vitest or the task is migrating: use `vitest` / `vitest-setup` after the migration decision.
- The test drives a browser or a full user journey: use `cypress` or `playwright`.
- The question is generic test design or level choice: use `testing` or `testing-unit`.
- The task is React component behaviour specifically: combine `jest` with `react-testing`.
- The code is Python: use `pytest`.

## Project discovery

Read, in order, and record:

1. **Versions.** `package.json`, the lockfile, and `npx jest --version`. Jest 30 is current (30.5.2 checked 2026-12-08); Node 26.14.0 LTS is the authoring environment. Major differences (29 versus 30) change defaults, snapshot format and ESM behaviour.
2. **Config source.** `jest.config.{js,ts,mjs,mts,cjs,cts,json}`, `package.json#jest`, `--config`, or a preset. Run `npx jest --showConfig` to see what actually loads. Two sources that disagree explain many "works in the IDE, fails in CI" reports.
3. **Transform chain.** `babel-jest`, `ts-jest`, `@swc/jest`, `esbuild-jest` or a custom transform; `transformIgnorePatterns`; source maps.
4. **Module system.** CommonJS by default; ESM via `type: module`, `.mjs`, `extensionsToTreatAsEsm` and `NODE_OPTIONS=--experimental-vm-modules`. Know which files are ESM before debugging an import error.
5. **Environment.** `testEnvironment` (`node` or `jsdom`), `testEnvironmentOptions`, and whether `jest-environment-jsdom` is installed (it is a separate package since Jest 28).
6. **Resolution.** `moduleNameMapper`, `moduleDirectories`, `moduleFileExtensions`, `roots`, `testMatch`/`testRegex`, path aliases, monorepo `projects`.
7. **Setup layering.** `setupFiles` versus `setupFilesAfterEnv`, `globalSetup`/`globalTeardown`, and any global leaks.
8. **Suite shape.** Test count, runtime, flake rate, open handles, coverage config, and the exact focused and full commands.

## Workflow

1. **Discover.** Gather the facts above. Do not assume TypeScript, Babel or the latest major.
2. **Classify.** Is the failure about *loading/configuring* code (transform, module format, resolution, environment, coverage) or about *test behaviour* (mocks, timers, async, fixtures)? Name one primary child.
3. **Reproduce narrowly.** Run one file or one `-t "name"` with `--runInBand` when ordering matters. Capture the exact config, transform and error.
4. **Compare with a minimal case.** Reduce the failing import or mock to the smallest reproduction; that tells you which layer is at fault.
5. **Choose the smallest change.** Prefer a config key or local test fix over a new preset, transformer or custom environment.
6. **Implement and verify.** Run the narrow test, the affected project, then the full suite in CI shape. Confirm the test fails for the intended reason before trusting green.
7. **Report.** State the change, versions, transform/module system, environment, coverage caveat and what was not exercised.

### Harness or test behaviour?

| Symptom | Primary child |
|---|---|
| `Cannot use import statement outside a module` | `jest-setup` |
| `Cannot find module '@/x'` | `jest-setup` |
| Slow because `ts-jest` type-checks everything | `jest-setup` |
| Coverage differs between CI and local | `jest-setup` |
| `jest.mock` factory cannot see a variable | `jest-tests` |
| Test times out though the promise resolves | `jest-tests` |
| Manual mock in `__mocks__` ignored | `jest-tests` |
| Snapshots huge and unreviewed | `jest-tests` |
| Open handle after adding a DB client | `jest-tests` (plus `testing-integration`) |

### Choosing the environment

| Code under test | Environment | Why |
|---|---|---|
| Node services, CLI, data transforms, server handlers | `node` | No DOM; faster and closer to production |
| React/Vue components, DOM events, focus | `jsdom` | Provides a DOM, but no real layout or rendering |
| Code that needs real layout, visibility or paint | a browser runner (`cypress`, `playwright`) | jsdom cannot answer those |

`jsdom` is not a browser: it has no layout engine, limited focus and visibility, and no real CSS. Do not "fix" a layout assertion by switching to jsdom, and do not run a server-only test in jsdom out of habit. Set the environment per project (`projects`) when a monorepo mixes both.

### Selection with peers

- `testing*`: owns strategy, level choice and test design. Jest is the runner; do not answer a strategy question with a config key.
- `react-testing`: owns React-specific component testing (queries, user-event, act, providers). `jest` supplies the harness.
- `typescript*`: owns language and type semantics. `jest-setup` owns how TypeScript is transformed under Jest.
- `vitest`: the main alternative in a Vite codebase. Decide by transform reuse, ESM needs and existing corpus; the mechanics belong to the Vitest family.

## Correctness, security and operations

**Correctness.** A test must fail for the intended reason. Distinguish a real failure from a timeout, a skipped test or a filtered run. Coverage is a diagnostic, not an oracle.

**Security.** Never load production environment variables, real tokens or customer data through setup files, fixtures or snapshots. `globalSetup` must not point at a production database. Treat `.env` files as secrets.

**Operations.** Watch runtime, worker count, open handles and cache behaviour. A slow gate gets bypassed. Pin Jest and Node versions in CI and run the same config as the editor.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| ESM misdiagnosed as app bug | `SyntaxError` on import | Determine module format; transform the dependency or change strategy in `jest-setup` |
| Two config sources | CLI and IDE disagree | `--showConfig`; remove the duplicate |
| Wrong environment | Layout/focus assertions fail oddly in jsdom | Choose `jsdom` or `node` deliberately |
| Preset overrides transform | Edited config has no effect | Inspect resolved config; override explicitly |
| Mock leakage | Later test sees earlier implementation | `restoreMocks`/`resetMocks` or explicit cleanup in `jest-tests` |
| Retry-to-green | Passes only on rerun | Log the first failure; fix the race |
| Unverified claim | "Suite passes" without a run | Report unverified and why |

When Node, a transform or an environment package is unavailable, stop and report the blocker.

## Verification and completion criteria

- `npx jest <path> -t "<name>" --runInBand --showConfig` (narrow, with config) then the full command.
- `npx jest --listTests` to confirm what is actually collected.
- `npx jest --detectOpenHandles` when the run hangs.
- A deliberate break observed to fail the intended test, then restored.

Complete when:

- the real config, Jest major, Node version, transform and module system are named;
- the environment is chosen deliberately;
- one primary child is justified and the rest are deliberately excluded;
- a measurable command and its result (or unrun status) are reported;
- no secret or production data enters setup, fixtures or snapshots.

## Related first-party skills

- `jest-setup` (child) — transforms, ESM, module mapping, setup files, environments, coverage. Load for harness problems.
- `jest-tests` (child) — matchers, mocking, timers, async, snapshots, isolation. Load for test behaviour.
- `testing` / `testing-unit` / `testing-integration` — strategy, unit design and real boundaries.
- `react-testing` — React component behaviour on top of this harness.
- `javascript` / `typescript` — module and type semantics.
- `vitest` / `vitest-setup` / `vitest-tests` — the migration target when that decision is made.
- `cypress` / `playwright` — browser and end-to-end coverage that Jest cannot provide.

## External recommendations

None. `catalog/external-skills.yaml` has no verified Jest entry. Use the official Jest documentation for the installed major and the installed transform's documentation. No preset, transformer or mocking library is assumed or bundled. First-party fallback: this family plus `testing-unit`.

## Sources

- Jest, *Configuring Jest* (opened 2026-12-08; docs 30.5): https://jestjs.io/docs/configuration
- Jest, *ECMAScript Modules* (opened 2026-12-08; experimental): https://jestjs.io/docs/ecmascript-modules
- Jest, *Getting Started*: https://jestjs.io/docs/getting-started
- Jest, *Mock Functions*: https://jestjs.io/docs/mock-functions
- Jest, *CLI Options*: https://jestjs.io/docs/cli
- Jest releases: https://github.com/jestjs/jest/releases
- Node.js, *Releases* (26.14.0 LTS, 2026-12-08): https://nodejs.org/en/download/releases

Version note: Jest 29 and 30 differ in defaults, snapshot formatting and ESM support. JavaScripts.com lists 30.5.2 (2026-09-18) as current on 2026-12-08.

## Reference map

- `references/discovery.md` — config precedence, version/transform matrix, environment and suite inventory. Load at the start of any Jest task.
- `references/config-model.md` — how Jest layers config, presets, projects, transforms, resolution and setup files. Load when the config is unclear or disputed.
- `references/tool-selection.md` — Jest versus Vitest, Jest versus Cypress/Playwright, and which Jest child to pick. Load when the tool or child is not fixed.
- `references/failure-modes.md` — family-level symptoms that span config and tests. Load when triage is ambiguous.
- `references/sources.md` — versions, opened pages, claim map. Load when a claim depends on version or date.
