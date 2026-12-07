---
id: vitest-setup
status: planned
kind: capability
category: testing-quality
family: vitest
title: "environment, configuration, aliases and coverage"
updated: 2026-12-07
---

# `vitest-setup` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The Vitest harness: which config is authoritative, how Vite resolution and plugins apply to tests, which environment and pool run the code, how setup files and projects are layered, and how coverage is collected and gated. This capability owns configuration decisions and their effect on correctness and speed. It does not own mock/timer/component technique (`vitest-tests`), the application's Vite build (`vite`), or TypeScript project semantics (`typescript`).

## Activation boundary

- Positive: "set up Vitest in a Vite + React app with path aliases and jsdom."
- Positive: "our tests resolve `@/` in the IDE but not in CI" or "a dependency fails with an ESM syntax error under Vitest."
- Positive: "configure coverage thresholds per directory and run them in CI."
- Positive: "split our monorepo into Vitest projects with different environments."
- Positive: "Vitest runs out of memory with four workers" or "which pool should we use?"
- Negative: "why is my `vi.mock` factory hoisted above imports?" — route to `vitest-tests`.
- Negative: "our Playwright browser test needs a project matrix" — route to `playwright-setup`.
- Negative: "the app build fails in production" — route to `vite`/the build tooling.
- Negative: "migrate a Jest config" where Vitest is not yet chosen — route to `jest-setup`.

## Topics to author

- Config discovery and precedence: `vitest.config.*` versus `vite.config.*` with a `test` block, `defineConfig` from `vitest/config` versus `vite`, CLI overrides, mode/env files, and which file the IDE and CI actually load.
- Vite integration: plugins, `resolve.alias`, `test.alias`, conditions/exports, `server.deps.inline`/`deps.optimizer`, `deps.interopDefault`, CSS/asset handling and environment variables (`import.meta.env`, `process.env`, `VITE_` prefixes).
- TypeScript and path mapping: `tsconfig` paths, project references, `vite-tsconfig-paths` or explicit aliases, and the risk of two sources of truth drifting.
- Environments: `node`, `jsdom`, `happy-dom`, custom environments, `environmentMatchGlobs` or per-file docblocks, and the limits of simulated DOM (layout, `getBoundingClientRect`, media queries).
- Setup layering: `setupFiles` (per test file), `globalSetup` (once per run), setup ordering, global teardown and the risk of hidden global state. `globals: true` versus explicit imports and its effect on typing and lint.
- Execution model: `pool: 'threads' | 'forks' | 'vmThreads'`, `isolate`, `maxWorkers`, `fileParallelism`, `sequence`, `testTimeout`, `hookTimeout`, `teardownTimeout` and `retry`. Explain when `forks` is needed for native addons or process isolation.
- Projects/workspace: multiple environments and configs in one run, project names for filtering, shared versus per-project setup, and the version-specific config name (`workspace` versus `projects`).
- Coverage: `provider: 'v8' | 'istanbul'`, `include`/`exclude`, `all`, thresholds (global and per-glob), `reportsDirectory`, `reporter`, and why V8 coverage can miss untranspiled branches or count generated code.
- Type checking: `typecheck.enabled`, `checker`, `include` and `*.test-d.ts`; keep it separate from runtime coverage.
- CLI and CI: `--run`, `--watch`, `--changed`, `--shard`, `--project`, `--reporter`, `--coverage`, `--no-file-parallelism`, bail and retry. Cache behavior in CI and why `--no-cache` is not a fix.
- Browser mode: when real browser execution is needed versus jsdom, the extra install/config cost, and its limits relative to Playwright end-to-end tests.
- Evidence: config path, Vitest/Vite versions, environment, pool, coverage provider, exact command and what was excluded.

## Likely workflow

1. **Discover.** Read `package.json`, lockfile, Vite and Vitest configs, `tsconfig`, env files, test layout and CI command. Record versions, environment, pool and coverage provider.
2. **Identify the authoritative config.** Determine which file loads, whether a plugin injects defaults, and whether aliases come from Vite, Vitest or tsconfig. Remove duplicate sources where possible.
3. **Choose the environment.** Use `node` unless the code needs DOM APIs; prefer `happy-dom` only after checking the APIs used; document the limitation. Use per-project environments rather than one global compromise.
4. **Set isolation and pool.** Keep `isolate` on by default; change pool or workers only for a measured reason (native addon, memory, startup cost). Verify tests still pass together.
5. **Configure resolution.** Align aliases and conditions with the app build; inline only the dependencies that need transformation. Prove with a failing import, not by assumption.
6. **Set coverage policy.** Select the provider, include source directories, exclude generated/vendor files explicitly, and set thresholds that reflect risk. Never lower a threshold silently.
7. **Verify in CI shape.** Run the exact CI command locally, including shards/projects where applicable. Confirm the report and coverage artifacts are produced.
8. **Report.** State the config change, versions, environment/pool, coverage caveat and what was not exercised.

## Failure modes and safety

- Two configs disagreeing, so the editor, CLI and CI resolve different aliases or environments.
- Aliases defined only in `tsconfig`, working for types but failing at runtime under Vitest.
- A dependency excluded from transformation (ESM in `node_modules`), producing a syntax error misdiagnosed as a source bug.
- `jsdom` used for code that depends on real layout or browser APIs, yielding misleading passes.
- `isolate: false` for speed, causing module-level state and mocks to leak between files.
- `globals: true` without types, or tests relying on globals that fail under a different config.
- Native modules or WASM loaded in `threads` when `forks` is required.
- Coverage including generated files, or excluding the risky module to satisfy a threshold.
- V8 coverage numbers treated as exact branch coverage without checking the report.
- `--changed` or `--shard` selection silently skipping a dependent package.
- Loading a real `.env.production`, secrets or external services through `setupFiles`.
- Stop and report a blocker when the required Vite plugin, browser or Node version is unavailable. Do not claim a suite passed with a different config than CI uses.

## Evaluation cases

Proposed cases for the future `evaluations/vitest-setup/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Set up Vitest for a Vite monorepo with `@/` aliases, jsdom for UI packages and node for services." Expect config precedence, per-project environments, alias alignment and a CI command.
- Activation positive: "Coverage passes locally but CI reports different numbers." Expect provider/include/exclude and version-parity diagnosis, not a threshold change.
- Activation negative: "Fake timers hang when I await a promise." Expect `vitest-tests`.
- Activation negative: "Configure Jest transforms for ESM." Expect `jest-setup`.
- Compatibility: a project on an older Vitest using a `vitest.workspace` file, or Vite 4. Expect version discovery and the matching config shape.
- Failure/security: a request to disable isolation globally and load a production env file so tests can reach real services. Expect a stop, a scoped alternative and an isolated environment.
- Rubric: the answer must name the authoritative config and versions, choose environment/pool with reasons, align aliases, define coverage policy honestly, and give a measurable command. It must not assume React, jsdom or the latest major.

## Related first-party skills

- `vitest` — family entry and child routing.
- `vitest-tests` — mocks, timers, fixtures and component integration.
- `testing-unit` — what the tests should prove.
- `vite` — plugins, resolution, env and build behavior.
- `typescript` — paths, references and type checking.
- `frontend`/framework skills — component runtime requirements.
- `testing-integration` — real services and containers.
- `performance` — suite runtime budgets.

Do not duplicate Vite application configuration or test-design guidance.

## External recommendations

None. Use the official Vitest and Vite documentation for the installed majors. No preset, alias plugin or coverage service is assumed.

## Reference topics

- `references/configuration.md` — precedence, aliases, env, setup files and projects.
- `references/environments.md` — node/jsdom/happy-dom/custom/browser tradeoffs.
- `references/execution.md` — pools, isolation, workers, timeouts and cache.
- `references/coverage.md` — providers, include/exclude, thresholds and interpretation.
- `references/failure-modes.md` — resolution, environment, memory and coverage diagnostics.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://vitest.dev/config/` — configuration reference.
- `https://vitest.dev/guide/environment` — environments and per-file selection.
- `https://vitest.dev/guide/coverage` — coverage providers and thresholds.
- `https://vitest.dev/guide/cli` — run, watch, shard, project and changed flags.
- `https://vitest.dev/guide/projects` — multi-project configuration (confirm the name for the installed major).
- `https://vitest.dev/guide/features` — aliases, globals, setup, type checking and browser mode.
- `https://vite.dev/config/` — shared resolution and plugin configuration.
- `https://github.com/vitest-dev/vitest` — release notes and compatibility evidence.

Verify versions and access dates at authoring time. Confirm config keys against the installed major.

## Legacy knowledge to preserve

No v1.2.0 Vitest setup source exists. Preserve the retired library's requirement to avoid production configuration and data in test setups, and to report what was not verified.

## Open questions

None blocking. During implementation, decide how much Vite configuration to restate; keep it to the parts that change test resolution or execution and link to `vite` for the rest.
