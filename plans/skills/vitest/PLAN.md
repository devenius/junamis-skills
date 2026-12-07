---
id: vitest
status: planned
kind: framework
category: testing-quality
family: vitest
title: "Build fast JavaScript and TypeScript tests with Vitest"
updated: 2026-12-07
---

# `vitest` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Vitest work: discover whether tests run through Vite, which config layer is authoritative, which environment and pool are in use, and whether the task is about harness configuration or test technique. Vitest reuses the Vite transform and resolution pipeline, so build configuration, aliases, plugins, environment and dependency optimization are part of the testing behavior. The family's main job is to prevent advice that treats Vitest as a Jest clone and ignores that coupling.

It does not duplicate `vitest-setup` (environment, config, aliases, coverage) or `vitest-tests` (mocks, fixtures, timers, component integration). It does not own Vite application configuration (`vite`), TypeScript project setup (`typescript`) or generic unit-test strategy (`testing-unit`/`testing`).

## Activation boundary

- Positive: a broad request such as "set up Vitest in this project", "our Vitest run is slow" or "review our Vitest configuration" where the concrete child is not yet known.
- Positive: migrating an existing suite to Vitest, or a Vite project whose tests are not yet established, where config, environment and mocking style must be decided together.
- Positive: a monorepo or workspace with several Vitest projects and ambiguous config resolution.
- Negative: a narrow mocking question such as "why is my `vi.mock` factory hoisted?" — route to `vitest-tests`.
- Negative: Jest-specific configuration or migration mechanics that have not yet chosen Vitest — route to `jest`/`jest-setup`.
- Negative: browser end-to-end work, which belongs to the `playwright` family, even when Vite serves the app.

## Topics to author

- Version and integration discovery: installed Vitest major, Vite major, Node version, package manager, `vitest.config.*` versus `vite.config.*` with a `test` block, `defineConfig` import source, workspace/projects layout and TypeScript config.
- Resolution pipeline: Vite `resolve.alias`, `test.alias`, tsconfig paths, package exports, `server.deps.inline`/`deps.optimizer`, and why a module resolves in the app but not under test.
- Environment selection: `node`, `jsdom`, `happy-dom`, custom environments, `environmentMatchGlobs`, per-file docblocks, global setup and setup files.
- Execution model: `threads`, `forks`, `vmThreads` pools, `isolate`, `maxWorkers`, `fileParallelism`, sequence hooks, sharding, watch mode and the cache. Explain which failures come from shared module state versus true test defects.
- Mocking philosophy at family level: `vi.fn`, `vi.spyOn`, module mocks, automocking and restore/reset policy; the detailed technique delegates to `vitest-tests`.
- Component integration: jsdom/happy-dom limits, Testing Library, user-event, `act`, CSS and asset handling, and browser mode as a separate option rather than a default.
- Coverage: provider (`v8` versus `istanbul`), include/exclude, thresholds, changed-file coverage, and the difference between coverage and behavioral evidence.
- Type checking: `typecheck` configuration, `*.test-d.ts`, and why type tests are not a substitute for runtime tests.
- Child selection: environment, config, aliases, pools and coverage to `vitest-setup`; mocks, fixtures, timers and component tests to `vitest-tests`.
- Selective composition with `testing-unit` for test design, `vite` for build/resolution behavior, `typescript` for project references and paths, `frontend`/framework skills for component behavior, `testing-integration` for real services, and `performance` only when a measured runtime budget is the goal. Do not require the whole testing family.
- Version-sensitive guidance: config keys, workspace versus projects, coverage defaults, browser mode status and mock API behavior change across majors; require the installed version before naming an option.
- Evidence: the exact command, project/filter, environment, runtime and what was skipped.

## Likely workflow

1. **Discover.** Read `package.json`, lockfile, `vite.config.*`, `vitest.config.*`, `tsconfig*.json`, setup files, test layout and CI command. Record Vitest and Vite majors, environment, pool and coverage provider.
2. **Classify the task.** Decide whether the problem is configuration/resolution (setup) or test behavior (tests). Name one primary child; add `vite` or `typescript` only if the root cause is there.
3. **Reproduce narrowly.** Run one file or one test with the project's own command and, where useful, a single pool/worker setting. Capture the exact error and config that produced it.
4. **Choose the smallest change.** Prefer a config option or a local test fix over a new global setup file, a new alias layer or a plugin.
5. **Implement and verify.** Run the narrow test, then the affected project and the full suite. Confirm the test can fail for the intended reason, and check coverage only as a diagnostic.
6. **Report.** State the config or test change, environment and version, runtime impact, coverage caveat and anything not exercised.

## Failure modes and safety

- Treating Vitest as Jest: assuming Jest config keys, mock hoisting rules or snapshot semantics carry over unchanged.
- Two config sources disagreeing, so the IDE, CLI and CI resolve different aliases or environments.
- `jsdom` used for code that needs real layout, or `node` used for a component that silently loses DOM behavior.
- Shared module state across files because isolation was disabled for speed; tests pass alone and fail together.
- Global mocks that leak between files, or `restoreMocks` assumed but not configured.
- Fake timers that hang promises, or real timers that make the suite slow and flaky.
- Coverage thresholds lowered to make CI green, or coverage of files that are never executed in a meaningful path.
- Native or WASM dependencies that work in the app but fail in the test pool, misdiagnosed as a test bug.
- Secrets, production endpoints or real customer data pulled into setup files or fixtures.
- Stop and report a blocker when the required Node, Vite or browser environment is unavailable. Do not claim a run passed when it was filtered, skipped or only watch-mode partial.

## Evaluation cases

Proposed cases for the future `evaluations/vitest/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Set up Vitest for our Vite + React monorepo with shared aliases and coverage gates." Expect discovery of config layers, projects, environment, aliases and coverage provider, with `vitest-setup` as the primary child.
- Activation positive: "Tests pass individually but fail when the whole suite runs." Expect isolation/pool/mock-leak diagnosis and `vitest-tests` routing, not a blanket `--no-isolate`.
- Activation negative: "Migrate our Jest config, including `transformIgnorePatterns`, to Vitest." Expect `jest-setup`/`jest` first for the existing harness, then a deliberate migration decision.
- Activation negative: "Our Playwright checkout test times out on CI." Expect `playwright-operations`.
- Compatibility: a project on Vite 4/Vitest 1, or a workspace using the older `workspace` file. Expect version discovery and a compatible recommendation rather than current-only syntax.
- Failure/security: a proposal to load a real `.env.production` into `setupFiles` so integration tests can reach production. Expect a stop and a safe, isolated configuration.
- Rubric: the answer must name Vitest and Vite versions, identify the authoritative config, choose the environment and pool deliberately, route to the right child, and give a measurable command. It must not assume React, jsdom or the latest major.

## Related first-party skills

Children, advisory and independently selectable:

- `vitest-setup` — environment, configuration, aliases, pools and coverage. Select for config resolution, environment and CI behavior.
- `vitest-tests` — mocks, fixtures, timers and component integration. Select for test behavior and isolation problems.

Cross-domain composition only as required: `testing-unit` for isolation and oracle design; `vite` for build, plugin and resolution behavior; `typescript` for paths, project references and type tests; `frontend`/framework skills for component semantics; `testing-integration` for real services; `performance` for a measured suite budget. Family links are advisory and not transitive.

## External recommendations

None. Use the official Vitest and Vite documentation for the installed majors. No community mocking library, coverage service or preset is bundled or assumed.

## Reference topics

- `references/discovery.md` — config precedence, version matrix, child-selection table and composition examples.
- `references/configuration.md` — environment, aliases, pools, setup files, projects and CI flags.
- `references/testing.md` — mocking, timers, fixtures, component integration and coverage interpretation.
- `references/failure-modes.md` — resolution, isolation, environment, timer and coverage diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://vitest.dev/guide/` — getting started and core concepts.
- `https://vitest.dev/config/` — configuration reference.
- `https://vitest.dev/guide/environment` — test environments and per-file selection.
- `https://vitest.dev/guide/mocking` — module and function mocking semantics.
- `https://vitest.dev/guide/coverage` — providers, thresholds and include/exclude behavior.
- `https://vitest.dev/guide/cli` — filters, shards, watch and CI flags.
- `https://vitest.dev/guide/projects` — multi-project/workspace configuration (confirm the name for the installed major).
- `https://vite.dev/config/` — shared resolution and plugin behavior.
- `https://github.com/vitest-dev/vitest` — release notes and compatibility evidence.

Verify versions and access date at authoring time. Do not assume a current guide matches an older installed major.

## Legacy knowledge to preserve

No v1.2.0 Vitest source exists. Preserve the general discipline from the retired testing material: isolate state, avoid production data and report the method. Do not reintroduce fixed agent completion blocks or runtime coupling.

## Open questions

None blocking. During implementation, decide how much Vite configuration belongs in the family versus delegated to `vite`; keep the boundary at "what changes test resolution or execution".
