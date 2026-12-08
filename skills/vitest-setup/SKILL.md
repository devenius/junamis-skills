---
name: vitest-setup
description: "Configure the Vitest harness: choose the authoritative vitest.config file, align Vite aliases and plugins, split environments per project, layer setup files, select a pool and isolation model, and set honest coverage gates. Use when aliases resolve in the IDE but not CI, jsdom is needed for UI packages, coverage numbers disagree, or Vitest runs out of memory. Does not own mock, timer or component-test technique."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vitest
  category: testing-quality
  kind: capability
---

# Vitest setup

Harness configuration is a set of decisions about **which code runs, where, with what module graph and how many at once**. Every one of those decisions changes what a green run means. Configure the smallest set that matches the application, and make the IDE, the CLI and CI load the same thing.

## Purpose and activation

Activate when the task is to configure or repair the Vitest harness rather than to write tests:

- "set up Vitest in this Vite app with `@/` aliases and jsdom";
- "tests resolve `@/` in the IDE but not in CI";
- "a dependency fails with an ESM syntax error under Vitest";
- "split the monorepo into projects with different environments";
- "configure coverage thresholds per directory and enforce them in CI";
- "Vitest runs out of memory with four workers" or "which pool should we use";
- "the setup file loads a database client for every test file";
- "browser mode versus jsdom for these component tests".

Outcome: one documented config, an explicit environment and pool per project, aligned aliases, setup files with known scope, a coverage policy with reasons, and the exact CI command.

## When not to use

- The problem is `vi.mock` hoisting, spies, fake timers, fixtures, snapshots or Testing Library: use `vitest-tests`.
- The question is what to test or how to design a unit case: use `testing-unit`.
- The application build, dev server or plugin chain is broken: use `vite`.
- TypeScript project references, declaration emit or `paths` semantics are the question: use `typescript`.
- The test needs a real browser journey: use the `playwright` family; Vitest browser mode is for component-level tests.
- The test needs real databases or brokers: use `testing-integration`.
- The harness is Jest and Vitest has not been chosen: use `jest-setup`.

## Project discovery

Record before editing:

1. **Versions.** Vitest, Vite, Node, TypeScript, package manager and DOM libraries from the manifest and lockfile. Verified anchors on 2026-12-08: Vitest 5.1.2, Vite 8.4.2, Node.js 26.14.0 LTS. Vitest 5 peers on Vite 6.4–8 and supports Node 22.12+, 24 and 26+.
2. **Config files.** Every `vitest.config.*`, `vite.config.*` with `test`, `vitest.workspace.*`, project configs and scripts. Which one is loaded by the CLI? By the IDE? By CI?
3. **Aliases.** `resolve.alias`, `test.alias`, tsconfig `paths`, package exports and any alias plugin. List every source and its target.
4. **Environments.** Which files need `node`, `jsdom`, `happy-dom`, `edge-runtime` or a custom environment? Is browser mode actually required?
5. **Setup scope.** `setupFiles` (per test file, same process) versus `globalSetup` (once per run, main thread). What global state does each install?
6. **Execution.** Pool, `isolate`, `fileParallelism`, `maxWorkers`, `maxConcurrency`, timeouts, retries and CI worker count.
7. **Coverage.** Provider, include/exclude, thresholds, reporters and where CI reads the result.
8. **Constraints.** Node floor, native modules, CI memory, required plugins, and who approves a config change.

## Workflow

1. **Discover.** Read the manifests, configs, tsconfig, env files, test layout and CI command. Record versions and the current resolved values.
2. **Name the authoritative config.** Decide which file is the single source. If both `vitest.config.*` and a `test` block in `vite.config.*` exist, determine which one wins and remove the duplicate. Import `defineConfig` from `vitest/config`.
3. **Choose the environment deliberately.** Default to `node`. Use `jsdom` or `happy-dom` only for code that needs DOM APIs; verify which APIs the tests rely on. Prefer per-project environments over one global compromise, and use per-file control comments sparingly.
4. **Set isolation and pool.** Keep `isolate: true` unless you have a measured reason and have proven order independence. Start with the default pool; change to `forks` for native addons or process APIs, or a VM pool only after measuring.
5. **Align resolution.** Make runtime aliases agree with the type aliases. Inline only the dependencies that need transformation. Prove with a failing import, not by assumption.
6. **Layer setup files.** Keep `setupFiles` small and stateless: matchers, cleanup, polyfills. Put one-time provisioning in `globalSetup` with teardown. Avoid hidden global state and network access.
7. **Set coverage policy.** Choose the provider, include source directories, exclude generated/vendor files explicitly, and set thresholds that reflect risk. Never lower a threshold silently.
8. **Verify in CI shape.** Run the exact CI command locally, including projects and shards. Confirm the report and coverage artifacts.
9. **Report.** State the config path, versions, environment/pool per project, coverage caveat, command and what was not exercised.

### Where each decision lives

| Decision | Config home | Default posture |
|---|---|---|
| Which files are tests | `test.include` / `test.exclude` | Narrow globs; exclude build output and fixtures |
| Module resolution | `resolve.alias`, `test.alias`, plugins, `server.deps.inline` | One runtime source that agrees with types |
| DOM or no DOM | `test.environment`, per project or per-file comment | `node` unless DOM APIs are required |
| Multi-package runs | `test.projects` (legacy `workspace`) | One project per environment or package |
| Per-file preparation | `test.setupFiles` | Small, stateless, no network |
| Once-per-run preparation | `test.globalSetup` | Provision and tear down explicitly |
| Parallelism and isolation | `test.pool`, `isolate`, `maxWorkers`, `fileParallelism` | Keep isolation; change only with measurement |
| Timeouts and retries | `testTimeout`, `hookTimeout`, `retry` | Fix slow/flaky causes before raising them |
| Coverage policy | `test.coverage.*` | Explicit include/exclude; thresholds tied to risk |
| Type tests | `test.typecheck.*` | Separate from runtime coverage |

## Correctness, security and operations

**Correctness.** The config that runs in CI is the only config that counts. A project that passes locally with different aliases, environment or pool is unverified. After any harness change, run the suite twice: once normally and once with shuffled file order or without file parallelism, to expose order dependence.

**Security.** Setup files execute with full process privileges. Never load `.env.production`, real credentials, customer data or production endpoints. Do not disable isolation globally so tests can share a live service. If a secret is unavoidable, inject it from the environment and keep it out of snapshots, reporters and artifacts.

**Performance.** Workers trade memory for wall time; the main-thread Vite server is a shared bottleneck. Measure before changing pool or worker count. Coverage costs time and memory; collect it in a dedicated job when it slows the main gate. Cache is not a correctness fix.

**Operations.** Pin the CI Node version to the project's floor or a supported LTS. Keep the test command in `package.json` so local and CI agree. Publish the coverage report as an artifact, not just a terminal number.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Two configs disagree | IDE/CLI/CI resolve different aliases or environments | One authoritative config; delete or merge the other |
| Alias only in tsconfig | Types pass, runtime import fails | Add the runtime alias or a plugin that applies in test mode |
| Un-transformed ESM dependency | `Unexpected token 'export'` from `node_modules` | Inline that package and its import chain narrowly |
| jsdom used for layout | `getBoundingClientRect` returns zeros, visibility wrong | Move those tests to browser mode or stop asserting layout |
| `isolate: false` for speed | Passes alone, fails together | Restore isolation; remove module-level state |
| `globals: true` without types | Lint/TS errors, hidden globals | Add Vitest globals to the TS config, or prefer explicit imports |
| Native module in threads | Segfault or binding error | Use `forks`; document the dependency |
| Setup file too heavy | Every file pays the cost; global state leaks | Split per-file setup from `globalSetup`; make setup stateless |
| Coverage includes generated files | Inflated or meaningless numbers | Explicit `include`/`exclude`; review the report |
| Threshold lowered to go green | CI passes, risk grows | Restore the threshold; add tests or record an accepted gap |
| `--changed`/`--shard` misses a dependent | Different files run by selector | Verify selection; keep a full gate before release |
| Production env loaded into tests | Real services or secrets reachable | Stop; use explicit test values and an isolated environment |

## Verification and completion criteria

Use real commands, and record output.

```bash
npx vitest --version
npx vitest run --project <name> <file>
npx vitest run --coverage
npx vitest run --sequence.shuffle.files          # order dependence probe
```

Complete when:

- one authoritative config is documented and duplicates are removed;
- each project names its environment, include globs and pool;
- aliases have one runtime source that agrees with types;
- setup files are scoped and stateless, or their global state is justified;
- isolation is on, or the exception is measured and proven;
- coverage includes the intended source and excludes generated output, with thresholds unchanged or explained;
- the CI command was run (or explicitly marked unrun) and its output reported;
- no secret or production data is reachable from the harness.

## Related first-party skills

- `vitest` — family entry and child routing; load it when the boundary is unclear.
- `vitest-tests` — mock, timer, fixture and component mechanics once the harness is correct.
- `testing-unit` — test design and doubles.
- `vite` — application build, plugins, resolution and env semantics.
- `typescript` — paths, project references and type checking.
- `testing-integration` — real services and containers when a test needs them.
- `performance` — suite runtime budgets only when a measured target exists.
- `react-testing` / `vue-testing` — framework-specific component test requirements.

## External recommendations

None. No entry in `catalog/external-skills.yaml` targets this capability, and no preset, alias plugin or coverage service is assumed. Use the official Vitest and Vite documentation for the installed majors.

## Sources

- Vitest 5.1.2 documentation (opened 2026-12-08): projects, environment, coverage, CLI, pool and setup files pages at <https://vitest.dev/>.
- Vitest package metadata (checked 2026-12-08): <https://registry.npmjs.org/vitest/latest>.
- Vite 8.4.2 package metadata (checked 2026-12-08): <https://registry.npmjs.org/vite/latest>.
- Node.js release index (checked 2026-12-08): <https://nodejs.org/dist/index.json>.
- Exact URLs and version caveats: `references/sources.md`.

Version-dependent note: `workspace` was replaced by `projects` (deprecated since Vitest 3.2), and pool defaults have changed across majors. Confirm keys against the installed version.

## Reference map

- `references/configuration.md` — config precedence, aliases, env, setup files and projects. Load when deciding where configuration belongs.
- `references/environments.md` — node, jsdom, happy-dom, edge-runtime, custom and browser-mode tradeoffs. Load when choosing an environment.
- `references/execution-and-coverage.md` — pools, isolation, workers, timeouts, cache and coverage policy. Load when tuning speed or gating coverage.
- `references/failure-modes.md` — resolution, environment, memory and coverage diagnostics. Load when the harness misbehaves.
- `references/sources.md` — verified pages, versions and citation rules. Load when a claim depends on a version or date.
