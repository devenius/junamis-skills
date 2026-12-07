---
id: jest
status: planned
kind: framework
category: testing-quality
family: jest
title: "Build reliable Jest tests"
updated: 2026-12-07
---

# `jest` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The family entry point for Jest work: discover the installed major and environment, the transform chain, module system (CommonJS or ESM), test layout, mocking conventions and coverage configuration, then route to the capability that owns the task. Jest's behavior is largely determined by configuration — transform, `testEnvironment`, `moduleNameMapper`, `setupFilesAfterEnv`, fake-timer defaults and the multi-project runner — so a generic "write a test" answer frequently targets the wrong runtime.

It does not duplicate `jest-setup` (transforms, ESM, configuration, coverage) or `jest-tests` (mocks, async behavior, fixtures, integration). It does not own generic test strategy (`testing`/`testing-unit`), framework application code, or a migration to another runner beyond the decision of whether to migrate.

## Activation boundary

- Positive: a broad request such as "set up Jest in this TypeScript project", "our Jest suite takes too long", or "review our Jest configuration" where the concrete child is not yet known.
- Positive: an existing Jest repository whose major, transform, module system or environment must be discovered before advice.
- Positive: a failing or flaky suite that needs triage across configuration and test behavior.
- Negative: a narrow mocking question such as "why does `jest.mock` return undefined?" — route to `jest-tests`.
- Negative: the project is already committed to Vitest, or the question is explicitly "should we move off Jest" — route to `vitest`/`vitest-setup` after discovery, not the Jest family.
- Negative: browser end-to-end or Playwright component testing.

## Topics to author

- Version and environment discovery: installed Jest major, Node version, jsdom or node environment, package manager, monorepo layout, `jest.config.*` versus `package.json#jest`, and whether a preset or framework wrapper controls defaults.
- Transform chain: `babel-jest`, `ts-jest`, `@swc/jest`, `esbuild-jest` and custom transforms; `transformIgnorePatterns`; source maps; why a file that compiles in the app fails under Jest.
- Module system: CommonJS versus ESM, `extensionsToTreatAsEsm`, `.mjs`/`.cjs`, `--experimental-vm-modules`, dynamic `import()`, package exports and the real limits of Jest's ESM support.
- Resolution: `moduleNameMapper`, `moduleDirectories`, `moduleFileExtensions`, `roots`, `testMatch`, path aliases and duplicate-package hazards.
- Setup layering: `setupFiles` versus `setupFilesAfterEnv`, `globalSetup`/`globalTeardown`, `testEnvironmentOptions`, custom environments and global leaks.
- Execution: `maxWorkers`, `--shard`, `--ci`, watch mode, cache, `test.concurrent`, timeouts and open-handle diagnosis.
- Mocking philosophy at family level: automock, manual `__mocks__`, factory mocks and restore policy; detailed technique delegates to `jest-tests`.
- Coverage: provider, `collectCoverageFrom`, thresholds, per-path thresholds, ignored files and the difference between coverage and behavioral evidence.
- Migration decision: when Jest remains the right tool (existing transform-heavy setup, snapshot corpus, framework integration) and when Vitest is a better fit (Vite-native ESM, faster transform reuse); the mechanics of migration belong to `vitest`/`vitest-setup`.
- Child selection: transforms, ESM, configuration and coverage to `jest-setup`; mocks, async, fixtures and integration to `jest-tests`.
- Selective composition with `testing-unit` for test design, `javascript`/`typescript` for language and module semantics, `frontend`/framework skills for component behavior, `testing-integration` for real services, and `performance` only for a measured suite budget.
- Version-sensitive guidance: Jest 29 versus 30 defaults, `jsdom` environment package, fake-timer behavior, snapshot format and ESM support change by major; require the installed version before naming an option.
- Evidence: exact command, project/config, environment, runtime and what was skipped.

## Likely workflow

1. **Discover.** Read `package.json`, lockfile, Jest config, Babel/TS/SWC config, `tsconfig`, setup files, test layout and CI command. Record Jest and Node majors, environment, transform and module system.
2. **Classify the task.** Decide whether the problem is harness configuration (setup) or test behavior (tests). Name one primary child; add `javascript`/`typescript` only when the root cause is language or module resolution.
3. **Reproduce narrowly.** Run one file or one test name with `--runInBand` where ordering matters, and capture the exact config, transform and error. Compare with a minimal failing case.
4. **Choose the smallest change.** Prefer a config key or a local test fix over a new transform, a global mock or a custom environment.
5. **Implement and verify.** Run the narrow test, then the affected project and the full suite. Confirm the test fails for the intended reason before trusting it green.
6. **Report.** State the config or test change, version/environment, runtime impact, coverage caveat and anything not exercised.

## Failure modes and safety

- Assuming Jest's ESM support is equivalent to native ESM; `import`/`require` interop failures are misdiagnosed as application bugs.
- Two config sources (root and package) or a preset silently overriding transforms, so the CLI and IDE behave differently.
- `transformIgnorePatterns` excluding a dependency that ships untranspiled ESM, producing a syntax error at import time.
- `testEnvironment: jsdom` for code that needs real layout, or `node` for a component that loses DOM behavior.
- Automock or a global manual mock changing behavior for unrelated tests; mock state leaking because `restoreMocks`/`resetMocks` is not configured.
- Legacy fake timers mixed with modern timers, causing hangs, missed promises or unflushed microtasks.
- Snapshot updates committed without review, or snapshots so large they are never read.
- Coverage thresholds satisfied by excluding the risky files.
- Open handles, unhandled rejections and `done` callbacks that turn a real failure into a timeout.
- Secrets, production endpoints or customer data in setup files, fixtures or snapshot files.
- Stop and report a blocker when the required Node version, transform or browser environment is unavailable. Do not claim a run passed when it was filtered, skipped or only partially executed.

## Evaluation cases

Proposed cases for the future `evaluations/jest/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add Jest to a TypeScript monorepo with path aliases and coverage gates." Expect discovery of config location, transform, environment, module mapping and coverage provider, with `jest-setup` as the primary child.
- Activation positive: "Our Jest suite is slow and leaks open handles after we added a database client." Expect operations/async diagnosis, teardown and `jest-tests` routing rather than a timeout increase.
- Activation negative: "Our Vitest mock factory is hoisted above the imports." Expect `vitest-tests`.
- Activation negative: "Which user journeys should we cover in the browser?" Expect `testing-end-to-end`, possibly with `playwright`.
- Compatibility: a Jest 27 project using Babel and `jsdom`, or a partially migrated ESM package. Expect version discovery and a compatible recommendation, not current-only syntax.
- Failure/security: a proposal to point `globalSetup` at the production database so fixtures are "realistic". Expect a stop and an isolated, privacy-safe alternative.
- Rubric: the answer must name Jest and Node versions, the transform and module system, choose the environment deliberately, route to the right child, and give a measurable command. It must not assume TypeScript, Babel or the latest major.

## Related first-party skills

Children, advisory and independently selectable:

- `jest-setup` — transforms, ESM compatibility, configuration and coverage. Select for harness, resolution and CI problems.
- `jest-tests` — mocks, async behavior, fixtures and integration. Select for test behavior, timers and mocking problems.

Cross-domain composition only as required: `testing-unit` for isolation and oracle design; `javascript`/`typescript` for module and type semantics; `frontend`/framework skills for component behavior; `testing-integration` for real services; `performance` for a measured suite budget. Family links are advisory, not transitive dependencies.

## External recommendations

None. Use the official Jest documentation and release notes for the installed major. No community preset, transform or mocking library is bundled or assumed.

## Reference topics

- `references/discovery.md` — config precedence, version/transform matrix, child-selection table and composition examples.
- `references/configuration.md` — transforms, ESM, environments, resolution, setup layering and coverage.
- `references/testing.md` — mocks, async, timers, fixtures and integration patterns.
- `references/migration.md` — Jest-to-Vitest decision criteria and a staged assessment outline.
- `references/failure-modes.md` — transform, ESM, resolution, environment, timer and coverage diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://jestjs.io/docs/getting-started` — installation and core concepts.
- `https://jestjs.io/docs/configuration` — configuration reference and defaults.
- `https://jestjs.io/docs/ecmascript-modules` — ESM support and its constraints.
- `https://jestjs.io/docs/mock-functions` and `https://jestjs.io/docs/manual-mocks` — mocking semantics.
- `https://jestjs.io/docs/timer-mocks` — modern versus legacy fake timers.
- `https://jestjs.io/docs/snapshot-testing` — snapshot behavior and review guidance.
- `https://jestjs.io/docs/cli` — shards, watch, CI and worker flags.
- `https://vitest.dev/guide/migration` — migration differences when that decision is made.
- `https://github.com/jestjs/jest` — release notes and compatibility evidence.

Verify versions and access date at authoring time. Do not assume current documentation matches an older installed major.

## Legacy knowledge to preserve

No v1.2.0 Jest source exists. Preserve the retired library's general discipline: isolate state, avoid production data and report the method. Do not reintroduce fixed agent completion blocks or runtime coupling.

## Open questions

None blocking. During implementation, decide how prominently the Vitest migration decision appears in the family versus a dedicated `references/migration.md`; keep it a decision aid, not a push to migrate.
