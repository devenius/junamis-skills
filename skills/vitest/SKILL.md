---
name: vitest
description: "Use for broad Vitest work: discover whether the suite runs through Vite, which config layer is authoritative, which environment and pool execute the code, and whether the task belongs to vitest-setup or vitest-tests. Covers the Vite resolution coupling, environment selection, project/workspace layout and child routing. Does not own Vite application config, TypeScript project setup or generic test strategy."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vitest
  category: testing-quality
  kind: framework
---

# Vitest

Vitest is not a Jest clone with a different import. It runs on Vite's transform and resolution pipeline, so the plugins, aliases, conditions and environment that shaped the application also shape the tests. Most confusing Vitest problems are really disagreements about which of those layers is active, not about assertions.

## Purpose and activation

Use this skill to orient a Vitest task before choosing a narrower capability: establish versions, authoritative configuration, environment, pool and the actual failing command.

Activate when:

- the request is broad: "set up Vitest", "our Vitest run is slow", "review our Vitest config", "should we migrate to Vitest";
- a Vite project has no test harness yet, or a migration is deciding config, environment and mocking style together;
- a monorepo has several Vitest projects and it is unclear which config, alias set or environment applies;
- the same suite behaves differently in the IDE, the CLI and CI;
- a failure could be configuration/resolution or test behaviour, and the boundary is not yet known;
- you need to decide which Vitest child to load, or whether a cross-domain skill is required.

Outcome: a version record, one authoritative config path, a deliberate environment and pool choice, exactly one primary child, and a reproducible command with its observed output.

## When not to use

- The task is environment, aliases, projects, pool or coverage policy: use `vitest-setup`.
- The task is `vi.mock` hoisting, spies, fake timers, fixtures, snapshots or component-test mechanics: use `vitest-tests`.
- The question is what a unit test should prove, not how to run it: use `testing-unit`.
- The app build, dev server, plugin chain or `resolve` configuration is the subject: use `vite`.
- TypeScript project references, paths or declaration emit are the subject: use `typescript`.
- The test needs a real browser journey: use the `playwright` family. Vitest browser mode is a component-test option, not an end-to-end replacement.
- The suite needs real databases, brokers or containers: use `testing-integration`.
- Jest configuration or migration mechanics are the question and Vitest has not been chosen: use `jest` / `jest-setup`.
- The suite is being made fast for a measured production budget: use `performance`; this skill only covers test-run time.

## Project discovery

Record before advising:

1. **Versions.** From the manifest and lockfile: Vitest, Vite, Node, package manager, TypeScript and the component-testing libraries. Verified anchors on 2026-12-08: Vitest 5.1.2, Vite 8.4.2, Node.js 26.14.0 LTS in the authoring environment. Vitest 5 declares Node `^22.12.0 || ^24.0.0 || >=26.0.0` and Vite `^6.4.0 || ^7.0.0 || ^8.0.0` as peers; the installed versions decide defaults.
2. **Config layers.** Find every `vitest.config.*`, `vite.config.*` with a `test` block, `vitest.workspace.*`, project configs and `package.json` scripts. Identify which file the CLI actually loads and whether the IDE loads the same one. `defineConfig` imported from `vite` cannot type Vitest's `test` block correctly; `vitest/config` is the right source.
3. **Resolution.** Note `resolve.alias`, `test.alias`, tsconfig paths, package `exports`/conditions, plugins that rewrite imports, and any `server.deps.inline` or dependency optimizer settings. An import that works in the app but not under test usually lives here.
4. **Execution model.** Environment (`node`, `jsdom`, `happy-dom`, `edge-runtime` or custom), pool (`forks` is the documented default in Vitest 5; `threads`, `vmThreads`, `vmForks` exist), `isolate`, `fileParallelism`, `maxWorkers`, `maxConcurrency`, sequence options and any per-project overrides.
5. **Test layout.** Where tests live, naming conventions, setup files, global setup, fixtures and whether tests are colocated with source.
6. **Task classification.** Is the observed problem about resolution/configuration (setup) or about test behaviour/mocking (tests)? What is the smallest command that reproduces it?
7. **Constraints and acceptance.** CI command, Node/Vite floor, whether native modules or a real DOM are required, coverage gates, and who decides a config change.
8. **Evidence.** The exact command, project filter, environment, pool, runtime and what was skipped.

If `vitest --version` and the lockfile disagree, stop and resolve the installation before diagnosing test behaviour.

Documented defaults are a starting point, not evidence about this project. In Vitest 5 the docs state `node` as the default environment, `forks` as the default pool, `isolate: true`, `fileParallelism: true`, `maxConcurrency: 5`, `testTimeout: 5000`, `hookTimeout: 10000` and `v8` as the default coverage provider. Read the resolved config (`vitest --help`, the project config, or the printed summary) before relying on any of them; a plugin, project or CLI flag can override each one.

## Workflow

1. **Discover, do not assume.** Read the config files, manifest, lockfile and CI script. Record Vitest and Vite majors explicitly. Do not assume React, jsdom, `globals: true` or the latest major.
2. **Name the authoritative config.** State which file wins, which aliases and plugins it applies, and whether any duplicate source of truth exists. Prefer one source.
3. **Classify the task.** Choose one primary child: `vitest-setup` for config, environment, resolution, projects, pools and coverage; `vitest-tests` for mocks, timers, fixtures, snapshots and component tests. Add `vite` or `typescript` only if the root cause is in those layers.
4. **Reproduce narrowly.** Run one file or one test with the project's own command. Where useful, pin `--pool`, `--environment` or `--no-file-parallelism` to isolate the variable. Capture the exact error and the config that produced it.
5. **Choose the smallest change.** Prefer one config option or one local test fix over a new global setup file, a new alias layer, a plugin or `--no-isolate`.
6. **Implement and verify.** Run the narrow test, then the affected project, then the full suite in CI shape. Confirm the test can fail for the intended reason.
7. **Report.** State the versions, config path, environment and pool, the child chosen, the command and runtime, coverage caveats, and what was not exercised.

### Child selection

| Signal | Primary child | Add only when needed |
|---|---|---|
| Which config wins, aliases, setup files, projects, pool, workers, coverage | `vitest-setup` | `vite` for plugin/resolve behaviour; `typescript` for paths |
| `vi.mock` hoisting, spies, fake timers, fixtures, snapshots, Testing Library | `vitest-tests` | `testing-unit` for case design; framework skill for component semantics |
| A broad request with no clear boundary | this skill | one child after discovery |
| Browser-mode question | `vitest-setup` for config; `vitest-tests` for APIs | `playwright` family when a real end-to-end journey is required |
| Jest migration | `jest` / `jest-setup` first | this family only after Vitest is chosen |

### Evidence packet

Before reporting, assemble: the exact command and filter, the resolved config path, the environment and pool, the runtime, the test names that ran, and what was skipped or filtered. A pass from a filtered run or watch mode is not a full-suite pass, and a run with a different config than CI is unverified.

## Correctness, security and operations

**Correctness.** A green run proves only what was executed. Check that the environment matches the code under test, that isolation is on unless measured otherwise, and that the config used locally is the config used in CI. A test that passes alone but fails in the suite is an isolation or shared-state defect, not a reason to disable isolation.

**Security.** Setup files and fixtures run with full process access. Never load `.env.production`, real tokens, customer data or production endpoints into a test run. Prefer explicit test values; if a secret is required, inject it through the environment and keep it out of snapshots and failure output.

**Operations.** Treat suite runtime and flake as operational signals. Record pool, worker count and runtime before changing them. Do not lower coverage thresholds, add retries or quarantine tests without an owner and a reason. Cache problems should be diagnosed, not hidden with `--no-cache`.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Treating Vitest as Jest | Jest keys or mock-hoisting assumptions copied unchanged | Read the installed Vitest docs; check the migration guide |
| Two config sources | IDE, CLI and CI resolve different aliases or environments | Pick one authoritative config; delete or merge the duplicate |
| Wrong environment | jsdom for layout-dependent code, or node for a component | Move that file/project to the right environment; document the limitation |
| Shared module state | Passes alone, fails together | Keep `isolate` on; remove module-level mutation; use per-test state |
| Mock leakage | A later test sees an earlier mock | Reset/restore in the file or configure the mock reset options |
| Timer hangs | Promise never settles under fake timers | Use the async timer APIs or await the microtasks; see `vitest-tests` |
| Coverage theater | Threshold met, risky branch never asserted | Treat coverage as diagnostic; add behavioural cases |
| Native module crash | Works in app, segfault or binding error in worker | Try the `forks` pool; confirm with the dependency's own guidance |
| Unavailable environment | Required Node, Vite plugin or browser missing | Report the blocker; do not claim a run passed |

## Verification and completion criteria

Use the project's real commands; never invent one.

- `npx vitest --version` (or the project script) and the installed Vite version.
- The narrow failing file, then the affected project with `--project`, then the full CI command.
- The same file under the CI worker count, or `--no-file-parallelism` to test order dependence.
- One deliberate break observed to fail the intended test, then restored.
- Coverage only as a diagnostic, with the provider and include/exclude recorded.

Complete when:

- Vitest, Vite and Node versions are named;
- one authoritative config is identified and duplicates are explained;
- environment and pool are chosen deliberately, with a reason;
- exactly one primary child is selected and cross-domain additions are justified;
- the command and its output are recorded, including skipped or unverified parts;
- no production secret or data was introduced.

## Related first-party skills

Children are advisory and independently selectable; never load the whole family.

- `vitest-setup` — environment, configuration, aliases, projects, pools, workers and coverage. Select for harness behaviour.
- `vitest-tests` — mocks, timers, fixtures, snapshots and component integration. Select for test behaviour.
- `testing-unit` — what the test should prove, seams and doubles. Select when the case design is the weak point.
- `testing` — portfolio-level choice of level and evidence. Select when the question is "should this be a unit test at all".
- `testing-integration` — real services, containers and cleanup.
- `vite` — plugins, resolution, env and build behaviour that changes test resolution.
- `typescript` — paths, project references and type tests.
- `react-testing` / `vue-testing` — framework-specific component-test semantics when that framework is detected.
- `playwright` / `playwright-flows` — real browser journeys and end-to-end evidence.
- `jest` / `jest-setup` — the existing harness during a migration decision.

## External recommendations

None. No entry in `catalog/external-skills.yaml` targets the Vitest family, and no community preset, mocking library or coverage service is assumed. Use the official Vitest and Vite documentation for the installed majors.

## Sources

- Vitest 5.1.2 documentation (opened 2026-12-08): <https://vitest.dev/guide/>, <https://vitest.dev/guide/projects>, <https://vitest.dev/guide/environment>, <https://vitest.dev/guide/parallelism>.
- Vitest package metadata (checked 2026-12-08): <https://registry.npmjs.org/vitest/latest>.
- Vite 8.4.2 package metadata (checked 2026-12-08): <https://registry.npmjs.org/vite/latest>.
- Node.js release index (checked 2026-12-08): <https://nodejs.org/dist/index.json>.
- Exact versions, version gates and URLs: `references/sources.md`.

Version-dependent note: pool defaults, project configuration names, coverage defaults and mock behaviour have changed across Vitest majors. Read the installed version before copying an example.

## Reference map

- `references/discovery.md` — config precedence, version matrix and the questions to answer before advising. Load when orienting a new Vitest project.
- `references/vite-integration.md` — how Vite resolution, plugins, aliases, conditions and dependency handling affect tests. Load when an import resolves differently under test.
- `references/child-selection.md` — routing table and composition examples for `vitest-setup`, `vitest-tests` and cross-domain peers. Load when deciding what to include.
- `references/failure-modes.md` — misdiagnosis patterns and recovery steps. Load when the suite is contested or flaky.
- `references/sources.md` — verified pages, versions, claim-to-source map and citation rules. Load when a claim depends on a version or date.
