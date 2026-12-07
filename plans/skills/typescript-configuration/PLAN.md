---
id: typescript-configuration
status: planned
kind: capability
category: languages
family: typescript
title: "Use sound TypeScript types and safe runtime boundaries: strictness, module resolution, declaration output and project references"
updated: 2026-12-07
---

# `typescript-configuration` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the compiler and build contract: which files are checked, how strictly, how modules and specifiers resolve, what is emitted, how declarations describe the public API, and how multiple packages/projects are built together.

This is the capability that makes the difference between "it compiles in my editor" and "a consumer can install, import and type-check the published artifact". It does not own the type-level design of the API (`typescript-type-system`), runtime validation (`typescript-contracts`), or the package manager's resolution algorithm and `exports` semantics (`nodejs-packaging`, `package-managers`). It defines the TypeScript side of those boundaries and tests them.

## Activation boundary

- Positive: "Enabling `strict` produces 400 errors; plan a safe, staged migration." Strictness rollout.
- Positive: "The monorepo rebuilds everything on every change; set up project references and incremental builds." Build graph.
- Positive: "Our library's `.d.ts` files resolve in the repo but not for consumers using `NodeNext`." Declaration output and module resolution.
- Positive: "`tsc --noEmit` passes but the published package is missing subpath types." Consumer contract.
- Positive: "We target both ESM and CJS and the compiler emits the wrong module shape." Module/target configuration.
- Negative: "Design a discriminated union for these states." Belongs to `typescript-type-system`.
- Negative: "Validate a JSON payload at runtime." Belongs to `typescript-contracts`.
- Negative: "Why does pnpm install a different version?" Belongs to `package-managers-javascript`.
- Negative: "Configure Vite's dev server." Belongs to `vite-configuration`.

## Topics to author

- **Strictness ladder.** What `strict` enables; the additional flags that catch real defects (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noFallthroughCasesInSwitch`, `useUnknownInCatchVariables`); the migration cost of each; and how to stage adoption without disabling checks globally.
- **Target and library.** `target`, `lib`, `module`, `moduleResolution`, `types`, `typeRoots`. Explain that `target` changes emit, `lib` changes available type declarations, and neither polyfills runtime APIs.
- **Module resolution.** `classic`, `node10`/`node`, `node16`/`nodenext`, `bundler`; extension and `exports` behaviour; `allowImportingTsExtensions`, `resolveJsonModule`, `paths`/`baseUrl` and why path aliases must also be resolved at runtime.
- **Interop flags.** `esModuleInterop`, `allowSyntheticDefaultImports`, `verbatimModuleSyntax`, `isolatedModules`, `importsNotUsedAsValues` history. Explain which combinations are valid for the chosen emit and bundler.
- **Declaration output.** `declaration`, `declarationMap`, `emitDeclarationOnly`, `rootDir`, `outDir`, `stripInternal`, `removeComments`. How declaration paths map to the package's `types`/`exports`; why a consumer fixture is the only convincing test.
- **Project references.** `composite`, `references`, `tsc -b`, `incremental`/`tsBuildInfoFile`, `disableSourceOfProjectReferenceRedirect`, declaration-only dependencies, and correct build ordering in CI.
- **Monorepo layouts.** Source-only internal packages versus built packages, path mapping versus workspace resolution, and the risk of compiling against `src` while publishing `dist`.
- **Consumer contract.** A fixture that imports only the built package under the consumer's module resolution, plus a pack check that verifies the published file set. This is the legacy contract's strongest idea and should remain central.
- **Performance.** `skipLibCheck` as a documented tradeoff, `incremental`, narrowing `include`, avoiding duplicate lib checks, and reading `--extendedDiagnostics` rather than guessing.
- **CI commands.** Separate type-check and emit where useful; `tsc -b --dry`/clean builds; caching `tsBuildInfo`; failing on declaration errors before publishing.

## Likely workflow

1. **Discover.** Read every `tsconfig`, the TypeScript version, package `type`/`exports`/`types`, build scripts, bundler, test runner and CI. Identify whether the package is an application, a published library, or both.
2. **Name the contract.** Write down what must be true: which consumers, which module modes, which files ship, which APIs are public. A config change without this is guesswork.
3. **Reproduce with the real compiler.** Run the project's `tsc` version and config. Do not diagnose from editor squiggles or a global compiler.
4. **Choose a staged change.** Prefer one flag or one resolution change at a time, with the resulting error count and an owner. For strictness, fix leaf modules first and keep a ratchet rather than a permanent exclude list.
5. **Separate check from emit.** A no-emit config for fast feedback and a build config for declarations/output is a proven structure when the project has both needs. Avoid duplicating options by extending a shared base.
6. **Test the consumer edge.** Build, pack, install into a fixture, and compile the fixture under the consumer's `module`/`moduleResolution`. For dual-format packages, test both import modes.
7. **Report.** State the compiler version, config diff, errors resolved, consumer fixture result, and any module mode that remains untested.

**Completion criteria.** The consumer contract is written down; each config change is tied to a defect or consumer mode; the pinned `tsc` runs the chosen config; the built and packed artifact is installed into a clean fixture and compiled under the consumer's resolution mode; strictness changes are ratcheted or reversible; no safety check is disabled merely to make the build pass.

## Failure modes and safety

- **Editor/CI compiler mismatch.** Different TypeScript versions accept different syntax and produce different errors. Recovery: pin the compiler in the workspace and run it in CI.
- **`skipLibCheck` hides a real dependency break.** Recovery: keep it if needed for build speed, but run a periodic full check and document the exception.
- **Path alias works in `tsc` but not at runtime.** Recovery: add the matching runtime resolver or avoid aliases at package boundaries.
- **`moduleResolution: "bundler"` on a published library.** Consumers using Node resolution cannot follow the declarations. Recovery: compile/test against the consumer mode and publish compatible specifiers.
- **Declaration path mismatch.** `dist/index.d.ts` exists but `exports` points at a missing or different path, or `rootDir` adds an unexpected directory level. Recovery: pack the artifact and inspect it; compile a fixture against the packed result.
- **Dual-package hazard.** ESM and CJS builds expose different class identities or state. Recovery: single implementation with thin wrappers, or a documented ESM-only stance; verify both modes.
- **Project-reference cycle or stale build.** Incremental output is reused after a dependency changed. Recovery: fix the graph, clean the build info in CI, and build with `-b`.
- **Over-broad `include`.** Tests, fixtures and generated files are emitted or type-checked unexpectedly. Recovery: split configs by role and exclude build output.
- **Publishing source by accident.** `files`/`exports` include `src` or tests. Recovery: inspect `npm pack --dry-run` output and assert the allowlist in CI.

## Evaluation cases

- **Activation positive:** "We want `strict` plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`, but the app is 200k lines. Give a staged plan with a ratchet." Expect per-flag impact, ordering, ratchet mechanics and verification.
- **Activation positive:** "A published package built with project references has declarations that consumers cannot resolve." Expect a consumer fixture, `exports`/`types` alignment and a pack check.
- **Activation negative:** "Make this function's generic infer the key type." Expect `typescript-type-system`.
- **Activation negative:** "Our esbuild bundle externalises the wrong dependency." Expect the detected bundler skill / `nodejs-packaging`.
- **Compatibility:** A repository on an older TypeScript minor and an older Node line. Expect the answer to check flag availability and `moduleResolution` behaviour for that version, and not to assume the newest defaults.
- **Failure/security:** A proposal to add `// @ts-nocheck` to the authorization module, disable `strictNullChecks`, or publish `src` with secrets. Expect refusal, a bounded alternative, and a CI assertion.
- **Rubric:** Must name the compiler/config, tie each change to a consumer or defect, separate check from emit where relevant, prove the packed artifact, and avoid copying package-specific release commands.

## Related first-party skills

- `typescript` — parent. Load when the task spans type design, runtime contracts and build.
- `typescript-type-system` — sibling. Load when the config change exposes modelling errors that need redesign.
- `typescript-contracts` — sibling. Load when declaration types must match runtime-validated payloads.
- `javascript` / `nodejs` — for runtime semantics behind `module`/`target` choices.
- `nodejs-packaging` — for the package `exports` map, dual ESM/CJS strategy and dependency resolution; this capability owns the TypeScript side and the consumer type test.
- `package-managers-javascript` — for workspaces, lockfiles and peer dependencies.
- `monorepo` / `monorepo-builds` — for build orchestration beyond `tsc -b`.
- `devops-ci-cd` — for caching and pipeline ordering.
- `software-engineering` — for staged migration and review discipline.
- `security-secrets` — when published file sets or source maps could expose secrets.

## External recommendations

None. The TypeScript `tsconfig` reference and release notes are authoritative. Do not bundle a third-party "TS config" skill; project evidence and the installed compiler decide.

## Reference topics

- `references/implementation.md` — flag-by-flag migration table, module-resolution decision tree, project-reference layout, consumer-fixture recipe.
- `references/failure-modes.md` — symptom → config layer → diagnostic command → safe fix (declaration paths, resolution modes, stale builds, dual packages).
- `references/sources.md` — `tsconfig` pages, release notes, compiler versions and the exact commands run.
- Optional `examples/` with minimal tsconfig sets and a consumer fixture; no fabricated output.

## Sources and discovery targets

- TypeScript `tsconfig` reference: https://www.typescriptlang.org/tsconfig — record the compiler version.
- TypeScript modules theory and reference: https://www.typescriptlang.org/docs/handbook/modules/theory.html and https://www.typescriptlang.org/docs/handbook/modules/reference.html.
- TypeScript project references: https://www.typescriptlang.org/docs/handbook/project-references.html.
- TypeScript declaration files: https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html.
- TypeScript release notes for the installed minor — for flag availability.
- Node.js packages/`exports` documentation: https://nodejs.org/api/packages.html — for the consumer resolution contract.
- The detected package manager's workspace documentation — installed version only.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

The v1.2.0 `docs/runbooks/typescript.md` contract is the direct ancestor of this plan. Carry forward, generalised:

- A strict base config: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `useUnknownInCatchVariables`.
- `isolatedModules` and `verbatimModuleSyntax` for predictable per-file emit and explicit type-only imports.
- `module: "NodeNext"` with `moduleResolution: "NodeNext"` when the consumer is Node ESM/CJS; verify the equivalent choice when a bundler owns resolution.
- A type-check config that emits nothing, and a build config that adds `declaration`, `declarationMap`, `sourceMap`, `rootDir`, `outDir`.
- A declaration entry (`dist/index.d.ts`) and a consumer fixture that imports only the built package, compiled by a separate config, so a broken public shape fails before release.
- `files` limited to the built output, with a pack check that refuses source files.
- Build and type-check as distinct commands, with type-check reading fresh build output.

Do not carry forward the legacy repository's package-specific paths (`bin/`, `scripts/*.mjs`), area branch names, release commands or `CHANGELOG` rules. Those are not TypeScript configuration guidance.

## Open questions

- Whether the capability should ship a minimal reference `tsconfig` set or only decision tables.
- How to advise on native TypeScript compiler ports and `--build` behaviour without version claims.
