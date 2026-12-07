---
id: nodejs-packaging
status: planned
kind: capability
category: languages
family: nodejs
title: "Build reliable Node.js applications and services: ESM, CJS interoperability, package exports and dependency resolution"
updated: 2026-12-07
---

# `nodejs-packaging` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the Node.js package boundary: how a package declares its module format, how Node resolves specifiers through `exports`/`imports`, how ESM and CommonJS interoperate, how subpaths and types are exposed, and how the published file set and dependency graph behave for consumers.

This capability is about what a consumer actually resolves and runs. It does not own the TypeScript compiler's declaration emit (`typescript-configuration`), generic dependency-upgrade policy (`software-engineering-dependency-management`, `package-managers-javascript`), bundler chunking (`vite-builds`), or application architecture. It defines the Node runtime contract and tests it from the consumer side.

## Activation boundary

- Positive: "After adding `\"type\": \"module\"`, `require()` of our package fails for some consumers." ESM/CJS boundary.
- Positive: "Consumers cannot import `pkg/feature`; the subpath is not in `exports`." Subpath and condition design.
- Positive: "`__dirname` is undefined after the ESM migration." Runtime interop.
- Positive: "Two copies of our stateful library load in one process." Dual-package hazard.
- Positive: "The published tarball contains tests and source but not the built entry." Publish shape.
- Negative: "Consumers using `NodeNext` cannot resolve types." The TypeScript side belongs to `typescript-configuration`; this capability handles the runtime `exports` condition.
- Negative: "Upgrade React across a major version." Belongs to `software-engineering-dependency-management`.
- Negative: "Our monorepo build order is wrong." Belongs to `monorepo-builds`.
- Negative: "Configure conditional exports for a browser bundler only." Belongs to the detected bundler skill; this capability covers the Node consumer contract.

## Topics to author

- **Package manifest.** `name`, `version`, `type`, `main`, `module`, `types`, `exports`, `imports`, `files`, `engines`, `packageManager`, `sideEffects`, `bin`, `os`/`cpu`. Explain which fields Node actually reads versus which are tooling hints.
- **ESM and CJS.** `import`/`export`, `require`/`module.exports`, top-level `await`, `__dirname`/`__filename` and `import.meta.url`/`import.meta.dirname` availability, `require(esm)` support in the detected line, and `createRequire`.
- **Conditional exports.** Ordering (first match wins), `types` first, `import`/`require`/`node`/`default`, nested conditions, subpath patterns (`./features/*`), null blocking, and self-reference.
- **Dual-package hazard.** Separate ESM/CJS builds creating distinct class identities or duplicated singleton state. Prefer a single implementation with a thin wrapper, an ESM-only stance, or a documented isolation strategy.
- **Type/runtime alignment.** The `types` condition and declaration paths must match emitted files. Coordinate with `typescript-configuration`; do not publish a `types` path that does not exist.
- **Resolution algorithm.** Node's ESM resolver (exact specifiers, extensions mandatory, directory imports unsupported), CJS resolution (extensions, `index`, `node_modules` walk), `node:` built-ins, package self-reference, and why a bundler's resolution can differ.
- **Dependency graph.** `dependencies` versus `devDependencies` versus `peerDependencies`, optional peers, version ranges, lockfiles, workspace protocol, hoisting, and `npm ls`/`pnpm why` diagnosis.
- **Publishing.** `files` allowlist, `.npmignore` pitfalls, `prepack`/`prepare`, provenance/signing where available, `npm pack --dry-run`, installing the tarball into a clean fixture, and deprecation policy.
- **Semver and compatibility.** What counts as breaking for a package (runtime shape, export paths, peer ranges, engine support), and how to stage a major release without silently breaking consumers.
- **Install and startup cost.** Dependency count, install scripts, native addons, entry-point import chains and cold-start behaviour; measure in the consumer's install layout rather than the monorepo.
- **Security.** Typosquatting/provenance, install scripts, dependency confusion, private registry scope, leaking `.env`/test fixtures/source maps, and least-privilege publish tokens.

## Likely workflow

1. **Discover the contract.** Read `package.json`, lockfile, workspace config, build output, `.npmignore`/`files`, TypeScript config and the deployment's install command. Identify every consumer mode (ESM, CJS, bundler, test runner).
2. **Reproduce as a consumer.** Create a clean fixture outside the repo, install the packed tarball (or workspace package), and run both `import` and `require` where supported. Reproduce resolution failures with `node --trace-warnings` and the resolved path.
3. **Choose the package shape.** ESM-only, dual, or CJS-only; single implementation versus wrappers. Base the decision on actual consumers and the detected Node line, not fashion.
4. **Design `exports` explicitly.** List every public subpath, put `types` first, use conditions only when a distinct artifact exists, and block accidental internals. Keep specifiers exact and extension-correct.
5. **Align build and publish.** Ensure the build emits exactly what `exports` references, `files` includes it, and no source/test/secret files leak. Verify with `npm pack --dry-run` and a tarball install.
6. **Test the matrix.** Clean-fixture import/require, subpath imports, type resolution (with `typescript-configuration`), workspace consumer, and the deployed install layout. Record which Node versions were exercised.
7. **Report.** State the package shape, the consumer modes tested, the packed file list, and any mode or platform not verified.

**Completion criteria.** Every consumer mode in scope is listed; a clean fixture installs the packed artifact and exercises `import`, `require` and each public subpath that applies; type resolution is checked with `typescript-configuration`; `npm pack --dry-run` shows only intended files; the supported Node floor is tested or clearly declared; no source, test, secret or debug artifact ships.

## Failure modes and safety

- **Missing extension in ESM.** `import './x'` fails under Node ESM though a bundler accepts it. Recovery: use explicit `.js` specifiers or a resolver-backed build; test with plain Node.
- **`exports` blocks a path consumers used.** Deep imports break after publication. Recovery: add an explicit subpath or a pattern, deprecate the old path, and ship a major release if behaviour changes.
- **Types condition after import/require.** TypeScript resolves the wrong declaration. Recovery: place `types` first in each condition branch and test with the consumer's resolution mode.
- **Dual-package singleton split.** `instanceof` fails or two caches diverge. Recovery: single implementation, wrapper entry points, or move state to an external store.
- **CJS requiring ESM.** `ERR_REQUIRE_ESM` on a Node line without require(ESM). Recovery: provide a CJS artifact, use dynamic `import()`, or state an ESM-only requirement with a major release.
- **`__dirname` in ESM.** Runtime `ReferenceError`. Recovery: `import.meta.dirname` where available, otherwise `fileURLToPath(import.meta.url)`.
- **Accidental publish of secrets/source.** `.env`, fixtures, coverage or source maps in the tarball. Recovery: use `files` as an allowlist, inspect the tarball, and rotate any leaked credential.
- **Install-script supply chain.** A dependency runs arbitrary code at install. Recovery: review scripts, use `--ignore-scripts` where feasible, pin provenance, and avoid unnecessary dependencies.
- **Engine mismatch.** Package uses APIs absent from the consumer's Node line. Recovery: declare `engines`, test the minimum supported line, and avoid claiming support that was not tested.

## Evaluation cases

- **Activation positive:** "We added `type: module`; CommonJS consumers now fail and `__dirname` is gone." Expect a package-shape decision, explicit `exports`, interop guidance and clean-fixture tests for both modes.
- **Activation positive:** "Consumers need `pkg/testing` and `pkg/schema`, but the tarball also ships `src` and tests." Expect subpath exports, a `files` allowlist, a pack inspection and a tarball install test.
- **Activation negative:** "The compiler emits declarations one directory too deep." Expect `typescript-configuration`, with this capability only aligning `exports`.
- **Activation negative:** "A transitive dependency has a CVE." Expect `security-supply-chain` / dependency management.
- **Compatibility:** A package that must support an older Node line without `require(esm)` or `import.meta.dirname`. Expect the answer to branch on the detected version and test the supported floor.
- **Failure/security:** A publish that includes `.env`, a `postinstall` script fetching a remote binary, or a wildcard `exports` exposing internal modules. Expect refusal, an allowlist, and a tarball verification.
- **Rubric:** Must test from a clean consumer, make every public path explicit, align runtime and type resolution, handle the dual-package hazard, inspect the packed artifact, and state untested modes.

## Related first-party skills

- `nodejs` — parent. Load for runtime/performance context and family selection.
- `nodejs-runtime` — sibling. Load when the failure is event-loop, stream or process behaviour rather than resolution.
- `nodejs-performance` — sibling. Load when package changes affect startup or memory measurably.
- `typescript-configuration` — for declaration emit, `NodeNext` and consumer type fixtures. This capability owns the runtime `exports` side.
- `typescript` — when the public API types are part of the package contract.
- `package-managers` / `package-managers-javascript` — for lockfiles, workspaces, registry configuration and upgrade policy.
- `software-engineering-dependency-management` — for vulnerability triage and version-range policy.
- `monorepo` / `monorepo-workspaces` / `monorepo-builds` — for workspace resolution and publish ordering.
- `security-supply-chain` / `security-secrets` — for provenance, install scripts and leak prevention.
- `devops-ci-cd` / `devops-release` — for publish pipelines and release gates.
- `vite` or the detected bundler — when the consumer is a bundler and conditions differ; the bundler owns its resolution config.

## External recommendations

None required. Node.js packages/ESM documentation and the detected package manager's publish documentation are authoritative. Do not bundle a packaging skill; record the exact Node and package-manager versions used in verification.

## Reference topics

- `references/implementation.md` — package-shape decision tree, `exports` recipes, ESM/CJS interop patterns, dual-package strategies.
- `references/failure-modes.md` — resolution/interop/publish symptom → diagnosis → safe fix.
- `references/sources.md` — Node packages/ESM pages, package-manager docs and versions, tarball evidence.
- Optional `examples/` with minimal dual/ESM packages and consumer fixtures; no invented output.

## Sources and discovery targets

- Node.js packages (`exports`, `imports`, conditions): https://nodejs.org/api/packages.html.
- Node.js ESM: https://nodejs.org/api/esm.html.
- Node.js CJS: https://nodejs.org/api/modules.html.
- Node.js `createRequire`: https://nodejs.org/api/module.html#modulecreaterequirefilename.
- npm `package.json` and `files`: https://docs.npmjs.com/cli/configuring-npm/package-json.
- pnpm workspaces (or the detected package manager): https://pnpm.io/workspaces.
- The detected Node version's release notes for `require(esm)` and `import.meta` fields.
- Registry provenance/signing documentation where the project publishes publicly.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

The v1.2.0 TypeScript consumer contract established the pattern this capability should keep: an explicit `exports` map with a `types` condition, a root and a `./types` subpath, `files` limited to built output, a pack check that refuses source paths, and a consumer fixture importing only the built entry. Preserve the principle; do not copy the package's actual paths, CLI launchers or release commands.

## Open questions

- Whether to recommend ESM-only as the default for new packages or require a consumer audit first.
- How much provenance/signing detail belongs here versus `security-supply-chain`.
