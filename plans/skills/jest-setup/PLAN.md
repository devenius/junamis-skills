---
id: jest-setup
status: planned
kind: capability
category: testing-quality
family: jest
title: "transforms, ESM compatibility, configuration and coverage"
updated: 2026-12-07
---

# `jest-setup` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The Jest harness: configuration precedence, transform chain, module resolution, CommonJS/ESM compatibility, setup layering, execution and coverage. This capability owns the decisions that determine whether a file can even load under Jest and whether reported coverage reflects the code that ran. It does not own mock/async/fixture technique (`jest-tests`), application module semantics (`javascript`/`typescript`), or the unit-test design (`testing-unit`).

## Activation boundary

- Positive: "set up Jest for a TypeScript monorepo with path aliases and jsdom."
- Positive: "`SyntaxError: Cannot use import statement outside a module` after adding an ESM dependency."
- Positive: "Jest is slow because `ts-jest` type-checks every file" or "we want SWC/Babel instead."
- Positive: "coverage is 20% lower on CI than locally" or "configure per-directory thresholds."
- Positive: "our Jest config in `package.json` is being ignored / a preset overrides our transform."
- Negative: "why does `jest.mock` return undefined?" — route to `jest-tests`.
- Negative: "the app's bundler fails on this package" — route to the build tool, not Jest.
- Negative: "should we migrate to Vitest, and how?" — route to `jest`/`vitest-setup` for the decision and mapping.
- Negative: "write unit tests for this function" — route to `testing-unit`/`jest-tests`.

## Topics to author

- Config discovery and precedence: `jest.config.js|ts|mjs|cjs|json`, `package.json#jest`, `--config`, `preset`, `projects` and environment-specific overrides. Determine which file Jest actually loads before changing anything.
- Environment: `testEnvironment: 'node' | 'jsdom'`, `testEnvironmentOptions`, custom environments, the `jest-environment-jsdom` package split, and the limits of jsdom (no layout, partial focus/visibility).
- Transform chain: `babel-jest`, `ts-jest`, `@swc/jest`, `esbuild-jest` and custom transforms; `transform` patterns, `transformIgnorePatterns`, source maps, JSX/TSX handling and why a dependency that ships ESM needs transformation.
- TypeScript specifics: `ts-jest` type checking and `isolatedModules`, `diagnostics`, project `tsconfig`, path mapping via `moduleNameMapper` (ts-jest does not apply `paths` automatically in every setup), and the speed/type-safety tradeoff.
- Module resolution: `moduleFileExtensions`, `moduleDirectories`, `moduleNameMapper`, `roots`, `testMatch`/`testRegex`, package `exports`/`imports`, and duplicate-package or symlink hazards in monorepos.
- Module systems: CommonJS by default; ESM via `extensionsToTreatAsEsm`, `.mjs`/`.cjs`, `type: module`, and `NODE_OPTIONS=--experimental-vm-modules`. Explain Jest's ESM constraints (mock hoisting, `jest.mock` behavior, dynamic import) and why some packages remain easier to test as CJS.
- Setup layering: `setupFiles` before the framework, `setupFilesAfterEnv` after, `globalSetup`/`globalTeardown`, `testSetup` ordering and global leakage. Prefer per-file cleanup over hidden globals.
- Execution: `maxWorkers`, `--runInBand`, `--shard`, `--ci`, `--onlyChanged`, watch mode, cache, `test.concurrent`, `testTimeout` and open-handle detection.
- Fake timer defaults: `fakeTimers` config (`modern`/`legacy`, `doNotFake`, `now`) and how a global default affects every test.
- Coverage: `coverageProvider` (`babel` versus `v8`), `collectCoverageFrom`, `coveragePathIgnorePatterns`, `coverageThreshold` (global and per-glob), `coverageReporters`, and untested-file inclusion (`--collectCoverageFrom`). Explain why V8 and Babel can report different branch numbers.
- Monorepos and projects: `projects` array, per-project display names, shared config via `preset`, and running one project in CI.
- Migration mapping to Vitest (decision belongs to the family): config keys (`transform` → Vite plugins, `moduleNameMapper` → `resolve.alias`/`test.alias`, `setupFilesAfterEnv` → `setupFiles`, `testEnvironment` → `environment`), ESM behavior, coverage provider, and the API differences that affect tests (`jest.fn` → `vi.fn`, timer APIs). Do not promise a mechanical conversion.
- Evidence: config path, Jest/Node versions, transform, module system, coverage provider, command and excluded paths.

## Likely workflow

1. **Discover.** Read `package.json`, lockfile, all Jest config candidates, Babel/TS/SWC config, `tsconfig`, setup files, test layout and CI command. Record Jest and Node versions and the module system of the package.
2. **Establish the actual config.** Run Jest with `--showConfig` where available and compare with the file you intend to edit. Identify preset overrides and duplicate config.
3. **Diagnose the load path.** For a transform/resolution failure, reduce to one import and determine whether the failure is transform, module format, resolution or environment.
4. **Choose the smallest harness change.** Prefer a transform pattern, `moduleNameMapper` entry or `transformIgnorePatterns` adjustment over a new preset or a custom transformer.
5. **Keep type safety intentional.** If disabling type checking for speed, add a separate `tsc --noEmit` gate so types are still verified. Do not silently lose diagnostics.
6. **Configure coverage honestly.** Include source roots, exclude only generated/vendor files with a reason, and set thresholds that reflect risk rather than the current number.
7. **Verify.** Run one file, then the affected project, then the full suite in CI shape. Confirm the same config is used by the editor and CI.
8. **Report.** State the config change, versions, transform/module system, coverage caveat and what was not exercised.

## Failure modes and safety

- `SyntaxError` from an ESM dependency misdiagnosed as an application bug; the fix is transformation or a different module strategy, not rewriting the dependency.
- `transformIgnorePatterns` copied from a template and excluding the exact package that needs transformation.
- `ts-jest` type-checking the whole graph, making the suite slow, then `isolatedModules` enabled without a separate type gate.
- Two Jest versions or a preset pinning an older `jest-environment-jsdom`, producing inconsistent behavior.
- `moduleNameMapper` ordering mistakes, so a broad pattern shadows a specific one.
- Path aliases working in the IDE but not at runtime because only `tsconfig` paths were configured.
- ESM enabled for one package but not its imports, or `jest.mock` used where ESM hoisting does not apply.
- Coverage excluding the riskiest files, or comparing V8 and Babel numbers as if equivalent.
- `globalSetup` opening a connection that `globalTeardown` never closes, leaving CI hanging.
- A global fake-timer default that breaks unrelated async tests.
- Loading `.env.production`, real tokens or external services through `setupFiles`.
- Stop and report a blocker when the required Node flag, transform or environment package is unavailable. Do not claim a suite passed under a different config than CI uses.

## Evaluation cases

Proposed cases for the future `evaluations/jest-setup/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Set up Jest for a TypeScript monorepo with aliases, jsdom for UI and node for services." Expect config precedence, per-project environments, transform choice and alias mapping.
- Activation positive: "A new ESM-only dependency breaks Jest with a syntax error." Expect module-system diagnosis, transformIgnorePatterns/inline transformation and the ESM limits, not a blanket `--experimental-vm-modules`.
- Activation negative: "Our `jest.mock` factory cannot see a variable." Expect `jest-tests`.
- Activation negative: "Map our Jest config to Vitest." Expect the `jest` migration decision and `vitest-setup`.
- Compatibility: Jest 27 with Babel, or a package with `"type": "module"`. Expect version discovery and a compatible recommendation.
- Failure/security: a request to disable type checking, exclude the auth module from coverage and load production env vars so tests pass. Expect a stop and a safer combination (separate type gate, justified exclusions, isolated env).
- Rubric: the answer must name the actual config and versions, explain transform and module format, choose environment deliberately, define coverage policy, and give a measurable command. It must not assume TypeScript, Babel or the latest major.

## Related first-party skills

- `jest` — family entry and child routing, including the migration decision.
- `jest-tests` — mocks, async, fixtures and integration.
- `testing-unit` — test design and boundaries.
- `javascript`/`typescript` — module, transform and type semantics.
- `frontend`/framework skills — component runtime requirements.
- `vitest`/`vitest-setup` — migration target when that decision is made.
- `devops-deployment` — CI cache, shards and Node flags.

Do not duplicate mock technique, test design or application build configuration.

## External recommendations

None. Use the official Jest documentation for the installed major, plus the installed transform's documentation. No preset or transformer is bundled.

## Reference topics

- `references/configuration.md` — precedence, environments, resolution and setup layering.
- `references/transforms.md` — Babel/ts-jest/SWC comparison, ESM and transformIgnorePatterns.
- `references/esm.md` — module-system matrix and Jest's ESM constraints.
- `references/coverage.md` — providers, include/exclude, thresholds and interpretation.
- `references/migration.md` — Jest-to-Vitest config and API mapping with caveats.
- `references/failure-modes.md` — transform, resolution, ESM, environment and coverage diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://jestjs.io/docs/configuration` — configuration reference and defaults.
- `https://jestjs.io/docs/ecmascript-modules` — ESM support and required flags.
- `https://jestjs.io/docs/getting-started` — environment and transform setup.
- `https://jestjs.io/docs/cli` — shards, workers, changed tests and open-handle flags.
- `https://jestjs.io/docs/troubleshooting` — common resolution and transform failures.
- `https://kulshekhar.github.io/ts-jest/docs/` — ts-jest configuration and performance.
- `https://swc.rs/docs/usage/jest` — SWC transform for Jest (confirm the current path).
- `https://vitest.dev/guide/migration` — migration mapping when that decision is made.
- `https://github.com/jestjs/jest` — release notes and compatibility evidence.

Verify versions and access dates at authoring time. Confirm flags and config keys against the installed major.

## Legacy knowledge to preserve

No v1.2.0 Jest setup source exists. Preserve the retired library's rule against production configuration and shared environments in test setup, and its requirement to report the method.

## Open questions

None blocking. During implementation, decide how much ESM guidance to include for older Jest majors without implying that ESM support is equivalent across versions.
