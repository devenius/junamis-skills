---
name: jest-setup
description: "Configure Jest so code loads and coverage is honest: establish config precedence, choose and order transforms (babel-jest, ts-jest, @swc/jest, esbuild-jest), map modules and path aliases, layer setup files, select node or jsdom, integrate TypeScript and experimental ESM, and configure coverage providers and thresholds. Use for import/transform/resolution errors, slow suites, or coverage drift. Does not own mocks or async test behaviour."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: jest
  category: testing-quality
  kind: capability
---

# Jest setup

Jest's harness decides whether a file can load at all. When a test fails with a syntax or resolution error, the bug is usually in configuration, not in your code. Work from the resolved config outward, change one layer at a time, and keep type-checking and coverage honest rather than convenient.

## Purpose and activation

Activate when the task is to:

- set up `jest.config.*` for a new project or monorepo;
- fix `SyntaxError: Cannot use import statement outside a module` or a module-resolution error;
- choose or replace a transform (Babel, `ts-jest`, SWC, esbuild) and tune speed;
- map path aliases, static assets or CSS modules;
- choose `node` versus `jsdom` and configure `testEnvironmentOptions`;
- integrate TypeScript or experimental ESM;
- configure coverage providers, include/exclude and thresholds;
- diagnose why CI and local coverage or behaviour differ.

Outcome: the actual config in use, a justified transform/module strategy, a deliberate environment, an honest coverage policy and a command that proves it.

## When not to use

- The problem is mock hoisting, timers, async or snapshots: use `jest-tests`.
- The task is the broad family decision or tool choice: use `jest`.
- The project is on Vitest: use `vitest-setup`.
- The code's own module semantics are wrong independent of Jest: use `javascript` or `typescript`.
- The test needs a real browser: use `cypress` or `playwright`.
- The task is test design: use `testing-unit`.

## Project discovery

1. **Versions.** Jest major (30.x current, 30.5.2 checked 2026-12-08), Node (26.14.0 authoring), TypeScript if present.
2. **Actual config.** Run `npx jest --showConfig`. Find every candidate: `jest.config.*`, `package.json#jest`, `--config`, and any preset.
3. **Transform chain.** `transform`, `transformIgnorePatterns`, and the tool configs (`babel.config.*`, `tsconfig.json`, `.swcrc`).
4. **Module system.** `type` in `package.json`, `.mjs`/`.cts` files, `extensionsToTreatAsEsm`, whether ESM is actually enabled.
5. **Environment.** `testEnvironment`, `testEnvironmentOptions`, installed `jest-environment-jsdom`, per-file docblocks.
6. **Resolution.** `moduleNameMapper`, `moduleDirectories`, `moduleFileExtensions`, `roots`, `projects`.
7. **Setup layering.** `setupFiles`, `setupFilesAfterEnv`, `globalSetup`/`globalTeardown`.
8. **Coverage.** `coverageProvider`, `collectCoverageFrom`, ignore patterns, thresholds, reporters.
9. **Commands.** The focused, project and CI commands, and whether the editor uses the same config.

## Workflow

1. **Show the real config.** Never edit based on a filename alone; use `--showConfig`.
2. **Reduce the failure.** Pick one failing import. Decide whether it is transform, module format, resolution or environment.
3. **Fix the smallest layer.**
   - Resolution → `moduleNameMapper` / `moduleDirectories`.
   - Syntax → transform pattern or `transformIgnorePatterns`.
   - Format → module strategy (`extensionsToTreatAsEsm`, transform output).
   - DOM → `testEnvironment`.
4. **Choose transforms deliberately.** Prefer the one the build already uses; if speed matters, a non-type-checking transform plus a separate `tsc --noEmit` gate.
5. **Layer setup files correctly.** Polyfills and env in `setupFiles`; matchers and hooks in `setupFilesAfterEnv`; provisioning in `globalSetup` with matching teardown.
6. **Configure coverage honestly.** Include the source roots, exclude only generated/vendor files with a reason, set thresholds from risk.
7. **Verify.** One file, then the project, then the full suite under the CI config. Confirm the editor uses the same config.
8. **Report.** State versions, transform, module system, environment, coverage provider, command and exclusions.

### Environment choice

| Code | Environment |
|---|---|
| Server handlers, services, CLI, data | `node` |
| React/Vue components, DOM events | `jsdom` (install `jest-environment-jsdom`) |
| Needs layout, paint, real focus | a browser runner, not Jest |

jsdom has no layout engine; it cannot answer visibility or geometry questions. Set environments per `projects` entry in a mixed monorepo.

### TypeScript strategy

- `ts-jest` (optionally with `isolatedModules`) type-checks and applies `tsconfig`.
- `@swc/jest` or `esbuild-jest` are fast but do not type-check.
- Path aliases from `tsconfig` `paths` are not applied automatically in every setup; map them in `moduleNameMapper`.
- If you disable type-checking for speed, add a separate `tsc --noEmit` gate. Do not silently drop diagnostics.

### ESM reality

Jest's ESM support is experimental. Enabling it needs `transform: {}` (or an ESM-emitting transformer) and `NODE_OPTIONS=--experimental-vm-modules`, plus `extensionsToTreatAsEsm` for non-`.mjs` files. `jest.mock` hoisting does not work in ESM; use `jest.unstable_mockModule` and dynamic `import()`. Where possible, transform to CJS instead.

### Coverage

- `coverageProvider` is `babel` (default) or `v8`; they can report different branch numbers.
- `collectCoverageFrom` decides which untested files appear at all; excluding risky files inflates the number.
- Thresholds can be global and per-glob/path; use higher thresholds on critical modules.
- Coverage is a diagnostic, not behavioural evidence.

## Correctness, security and operations

**Correctness.** Confirm the same config is used by editor, local CLI and CI. A test that only passes under a different config is not passing.

**Security.** Do not load `.env.production`, real tokens or customer data in setup files, fixtures or snapshots. `globalSetup` must not touch production. Treat config files as code.

**Operations.** Watch transform cost, cache behaviour, worker count and open handles. Pin versions. Keep one canonical command.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| ESM dependency untransformed | Syntax error in a `node_modules` file | Add a `transformIgnorePatterns` exception or transform it |
| Alias works in IDE, not Jest | `Cannot find module '@/x'` | Add `moduleNameMapper`; check order |
| Preset overrides transform | Edit has no effect | `--showConfig`; override explicitly |
| Wrong environment | `document` undefined or layout assertions fail | Set `jsdom` or move to a browser runner |
| Type-checking slow | Long startup with `ts-jest` | `isolatedModules` + separate `tsc --noEmit` |
| Duplicate Jest/jsdom versions | Inconsistent DOM behaviour | Deduplicate in the lockfile |
| Coverage excludes risk | High percentage, low confidence | Audit `collectCoverageFrom` and ignores |
| Global setup leak | CI hangs after tests | Close connections in `globalTeardown` |
| Global fake timers | Unrelated async tests hang | Scope timers to the tests that need them |

When a Node flag, transformer or environment package is unavailable, stop and report it.

## Verification and completion criteria

- `npx jest <file> --showConfig` and the same command without `--showConfig`.
- `npx jest --listTests` for collected files.
- The affected project, then the full CI command.
- `npx tsc --noEmit` if type-checking was moved out of Jest.
- `npx jest --coverage` with the summary reviewed, not just the number.

Complete when:

- the config actually in use is identified;
- transform and module format are explained, not guessed;
- the environment is deliberate;
- the coverage policy includes the risky files and justifies exclusions;
- type checking is preserved somewhere;
- the command and any unrun checks are reported.

## Related first-party skills

- `jest` (family) — routing and the migration decision.
- `jest-tests` (sibling) — mocks, async, timers, fixtures, integration.
- `testing-unit` — test design and boundaries.
- `typescript` / `javascript` — module and type semantics.
- `vitest-setup` (peer) — migration target when that decision is made.
- `devops-ci-cd` / `devops-deployment` — CI caching, shards, Node flags.

## External recommendations

None. No verified Jest entry exists in `catalog/external-skills.yaml`. Use the official Jest docs for the installed major and the installed transform's documentation. No preset or transformer is bundled. First-party fallback: this skill plus `jest`.

## Sources

- Jest, *Configuring Jest* (opened 2026-12-08; docs 30.5): https://jestjs.io/docs/configuration
- Jest, *ECMAScript Modules* (opened 2026-12-08): https://jestjs.io/docs/ecmascript-modules
- Jest, *Getting Started*: https://jestjs.io/docs/getting-started
- Jest, *CLI Options*: https://jestjs.io/docs/cli
- ts-jest documentation: https://kulshekhar.github.io/ts-jest/
- Jest releases: https://github.com/jestjs/jest/releases
- Node.js, *Releases* (26.14.0 LTS, 2026-12-08): https://nodejs.org/en/download/releases

Version note: defaults, ESM support and snapshot format change by major. Confirm the installed Jest version.

## Reference map

- `references/configuration.md` — config precedence, environments, resolution, setup layering and projects. Load when the config is unclear or disputed.
- `references/transforms.md` — Babel/ts-jest/SWC/esbuild comparison, `transformIgnorePatterns` and speed. Load when imports fail or the suite is slow.
- `references/esm.md` — module-system matrix and Jest's ESM limits. Load for import/require interop problems.
- `references/coverage.md` — providers, include/exclude, thresholds and interpretation. Load when configuring or auditing coverage.
- `references/sources.md` — versions, opened pages and claim map. Load when a claim depends on version or date.
