---
name: nodejs-packaging
description: "Design and verify a Node.js package boundary: ESM/CommonJS shape, package exports and imports, public subpaths, dependency resolution, publish file set and consumer compatibility. Use when consumers cannot import or require the package, a subpath disappears, types and runtime disagree, a dual package splits state, or a packed artifact ships the wrong files. Does not own TypeScript declaration emit, dependency-upgrade policy or bundler configuration."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: nodejs
  category: languages
  kind: capability
---

# Node.js packaging

A package is a contract between what the build emits and what a consumer resolves. Verify the contract from a clean consumer, not from the workspace that produced it.

## Purpose and activation

Use this skill to define or repair the Node.js package boundary: module format, `exports`/`imports`, public subpaths, dependency placement and the published file set.

Activate when:

- a `"type": "module"` change, ESM migration or CommonJS interop breaks consumers; consumers cannot import a documented subpath, or a deep import disappears after `exports` is added;
- `require()` fails with `ERR_REQUIRE_ESM`, `ERR_REQUIRE_ASYNC_MODULE` or `ERR_PACKAGE_PATH_NOT_EXPORTED`; `__dirname`, `__filename`, `require` or `require.resolve` is missing in ESM;
- two copies of a stateful package load in one process, or `instanceof` fails across package boundaries;
- the published tarball contains source, tests, fixtures or secrets, or omits the built entry;
- a workspace package resolves locally but not after packing, or type resolution and runtime resolution disagree;
- a release changes export paths, peer ranges, engine support or module format and needs a compatibility decision.

Outcome: a documented package shape and a clean-fixture test matrix that exercises every supported consumer mode against the packed artifact.

## When not to use

- **TypeScript compiler configuration, declaration layout or `NodeNext` errors.** Use `typescript-configuration`. This skill aligns the runtime `exports` side and verifies type resolution; it does not redesign the compiler build.
- **Version-range policy, vulnerability triage or a transitive CVE.** Use `software-engineering-dependency-management` (ready), plus `security-supply-chain` (planned) for provenance and registry controls.
- **Lockfile, workspace layout, registry auth or hoisting only.** Use `package-managers-javascript` (planned) and `monorepo-workspaces` (planned); this skill still tests the packed result.
- **Bundler-only conditional exports, chunking or browser resolution.** The detected bundler skill owns its resolution configuration. This skill covers the Node consumer contract.
- **Event-loop/stream/worker failures, startup or memory regressions, or publish-pipeline design.** Use `nodejs-runtime`/`nodejs-performance` for the mechanism and `devops-release` for release gates; packaging supplies the dependency and artifact facts.
- **Application architecture or API design.** Use `backend` (planned), `software-architecture` or `api-design` (planned) as appropriate.

Do not use this skill to force-push a broken release, bypass registry controls, or publish a package whose only test was a workspace symlink.

## Project discovery

Establish these facts before recommending a package shape:

1. **Manifest.** Read `package.json`: `name`, `version`, `type`, `main`, `module`, `types`, `exports`, `imports`, `files`, `engines`, `packageManager`, `sideEffects`, `bin`, `os`, `cpu`, `private` and `publishConfig`. Node reads `name`, `main`, `type`, `exports`, `imports` and `private`; other fields are tooling, packaging or ecosystem hints.
2. **Package manager and workspace.** Detect npm, pnpm or yarn from the lockfile and `packageManager`. Read workspace configuration, the install command used in deployment and whether consumers install from a registry, tarball or workspace link.
3. **Build and publish.** Locate the build output, declaration output, `prepack`/`prepare` scripts, `.npmignore`, `files`, source maps and any generated entry. Compare the emitted file tree with every path referenced by `exports`.
4. **Consumer modes.** Enumerate every real consumer: ESM `import`, CommonJS `require`, dynamic `import()`, a bundler, a test runner, a workspace sibling and each supported Node line. Record the exact specifiers each consumer uses.
5. **Runtime floor.** Record the minimum Node version the project claims. Check whether that line supports the behaviors relied on: `require(esm)`, `import.meta.dirname`, `import.meta.main`, JSON import attributes, `module-sync` and any conditional export.
6. **Failure evidence.** Capture the exact error code, specifier, importer path and `node -v` output. "It does not work" is not a diagnosis.
7. **Constraints and acceptance.** Public/private registry, provenance/signing, license and file-set rules, deprecation/semver/install-script policy, offline installs, public paths, supported Node modes, allowed files and who approves a breaking release.

If the package is private or not published, keep the same resolution checks but replace registry steps with the actual deployment artifact.

## Workflow

1. **Reproduce as a consumer.** Create a clean fixture outside the repository, pack the package and install the tarball. Do not accept a workspace symlink as evidence.

   ```bash
   node -v
   npm pack --dry-run
   npm pack --json > /tmp/pack.json
   mkdir -p /tmp/pkg-consumer && cd /tmp/pkg-consumer
   npm init -y
   npm install /absolute/path/package-name-1.2.3.tgz --ignore-scripts
   ```

2. **Choose the package shape.** Base the decision on actual consumers and the supported Node floor, not on preference.

   | Shape | Choose when | Cost |
   |---|---|---|
   | ESM-only | All consumers use `import`, a bundler, or Node with `require(esm)` support; no top-level `await` in the required graph. | CommonJS consumers on older Node lines fail; state the major change. |
   | Dual build | Genuine ESM and CommonJS consumers must each get native format, and duplicated state is acceptable or isolated. | Two artifacts, two declaration paths, dual-package hazard, more build surface. |
   | CommonJS implementation with ESM wrapper | Stateful library must preserve one identity while ESM consumers get named exports. | Wrapper must re-export the same objects; ESM-only dependencies are unavailable synchronously. |
   | CommonJS-only | Legacy consumers dominate and ESM is not required. | New ESM-only dependencies and modern tooling expectations may be blocked. |

   Prefer one implementation. A dual build is a compatibility decision, not a default.

3. **Design `exports` explicitly.** List every public path and put the most specific conditions first. Node matches conditions in object order; the first match wins. `types` is a TypeScript condition, not a Node runtime condition, and must come before the runtime branches it describes.

   ```json
   {
     "type": "module",
     "main": "./dist/index.cjs",
     "types": "./dist/index.d.ts",
     "exports": {
       ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js", "require": "./dist/index.cjs", "default": "./dist/index.js" },
       "./schema": { "types": "./dist/schema.d.ts", "import": "./dist/schema.js", "require": "./dist/schema.cjs", "default": "./dist/schema.js" },
       "./package.json": "./package.json"
     }
   }
   ```

   Use `null` to block an internal path exposed by a pattern. Use `./features/*` only when the matching files are intentionally public. Keep `main` as a fallback for older tools, but understand that `exports` wins in supported Node versions.

4. **Handle ESM and CommonJS deliberately.** ESM relative specifiers need explicit extensions; directory imports and extension searching are not supported. `__dirname`/`__filename` do not exist in ESM: use `import.meta.dirname`/`filename` where supported, otherwise `fileURLToPath(import.meta.url)`. `require(esm)` loads a fully synchronous ESM graph and returns the namespace; top-level `await` raises `ERR_REQUIRE_ASYNC_MODULE`. Use `createRequire(import.meta.url)` for a genuine CJS dependency/addon. CJS named-export detection is a static-analysis convenience, not a guarantee.

5. **Use `imports` for private aliases.** Internal specifiers must start with `#`; `imports` may map to external packages while `exports` targets stay inside the package. Do not use `imports` to hide a dependency that should be declared.

6. **Align build, publish and file set.** Make the build emit exactly the paths that `exports` names. Set `files` as an allowlist, for example `["dist", "README.md", "LICENSE"]`. `package.json`, README, LICENSE and `main`/`bin` files are included regardless; `.npmignore` does not override the root `files` allowlist. Inspect the tarball before publishing.

7. **Place dependencies correctly.** Runtime imports belong in `dependencies`; build/test tools in `devDependencies`; host-provided packages in `peerDependencies`, with `peerDependenciesMeta.optional` only when absence is genuinely supported. Do not rely on hoisting or phantom dependencies. For workspaces, pnpm converts `workspace:` ranges during pack/publish; test the converted tarball.

8. **Build the consumer test matrix.** Test root and each public subpath through every supported mode: ESM import, CJS require and type resolution. Add `require(esm)`, bundler or worker modes only when claimed.

   ```bash
   node --input-type=module -e "import * as m from 'package-name'; console.log(Object.keys(m))"
   node -e "console.log(require('package-name'))"
   node --input-type=module -e "import('package-name/schema').then(m => console.log(Object.keys(m)))"
   node -e "try { require('package-name/src/internal.js') } catch (e) { console.log(e.code) }"
   pnpm exec tsc -p consumer/tsconfig.json --noEmit
   ```

   The blocked-path check should print `ERR_PACKAGE_PATH_NOT_EXPORTED`, not load an internal file.

9. **Classify compatibility.** Removing or renaming a public subpath, changing module format, raising the engine floor, changing a peer range or changing the exported shape is breaking for consumers. Prefer a major release with a deprecation window over silently changing resolution. Adding a new subpath is usually additive; changing an existing target may still break deep assumptions.

10. **Report the contract.** State the chosen shape, public paths, consumer modes tested, packed file list, Node versions exercised, type-resolution result and every mode or platform not verified.

### Decision points

- **ESM-only or dual?** Prefer ESM-only when the consumer audit and Node floor support it. Choose dual only for a real native-format requirement; otherwise use one implementation plus a thin wrapper.
- **Strict `exports` or permissive patterns?** Strict explicit paths make the public contract auditable. Patterns reduce manifest churn but expose every matching file; block internals with `null` and test enumeration.
- **Top-level `types` or per-branch types?** Use a top-level set when both formats share declarations; otherwise put `types` first inside each branch.
- **`files` allowlist or `.npmignore`?** Prefer `files`; it is easier to review and fails closed. `.npmignore` is useful for local exclusions but easy to get wrong.

## Correctness, security, performance and operations

**Correctness**

- Every `exports` target must exist in the packed artifact. A path that exists only in the build directory or workspace link is not published.
- ESM specifiers are exact; CJS resolution differs and may hide a missing extension until an ESM consumer runs. JSON imports need an import attribute such as `with { type: "json" }` on current lines.
- Adding `exports` to an existing package is breaking unless every previously reachable entry is exported. Preserve legacy paths through a deprecation window.
- Conditional export order is semantic: `types` before `import`/`require`, `default` last. Self-reference resolves through `exports`, so internal code may depend on a non-public path.

**Security**

- Treat the tarball as a publication boundary. Source maps, `.env`, fixtures, test data, coverage and internal docs can leak secrets or implementation detail.
- Review install scripts; prefer `--ignore-scripts` where supportable, and never disable a required build step without a replacement.
- Use a scoped private registry and least-privilege tokens. Enable provenance only where supported; it attests origin, not safety.
- Check package name/scope for typosquatting and dependency confusion. Never paste a token or `.npmrc` credential into an artifact or issue; rotate exposed credentials and do not weaken TLS, registry verification or 2FA to force a publish.

**Performance**

- Startup cost follows the import chain; deep barrels and large graphs delay first use. Conditional exports can select a lean Node entry, but only when tested.
- Measure startup/install impact with `nodejs-performance`; do not claim an improvement from a manifest change without a before/after run.

**Maintainability**

- Keep one source of truth for public paths; review generated manifests and test the packed result. Name the consumer fixture and run it in CI—a test importing `src` does not test the contract.
- Document the Node floor and each condition; remove stale `main`/`module`/`types` fields only after consumers are checked.

**Operations**

- Publish with a dry run and inspected tarball; stage the release and verify installation from the registry. Deprecate old paths with a migration note rather than unpublishing.
- Keep a rollback version available and know whether the registry permits re-publishing it. Monitor install/resolution failures after release; producer CI does not prove consumer compatibility.

## Failure modes and recovery

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| `ERR_MODULE_NOT_FOUND` for a relative import in ESM | Missing `.js` extension or directory import | Add the exact extension or change the build; test with plain Node, not only a bundler. |
| `ERR_PACKAGE_PATH_NOT_EXPORTED` | Subpath missing from `exports`, or blocked by `null` | Add an explicit subpath or pattern, or make the removal a documented major release. |
| `ERR_REQUIRE_ESM` on an older Node line | CJS consumer requires an ESM-only artifact | Provide a CJS build, use dynamic `import()`, or declare ESM-only with a major release and `engines`. |
| `ERR_REQUIRE_ASYNC_MODULE` | A required ESM graph contains top-level `await` | Remove top-level `await` from the synchronous entry, provide a CJS artifact, or keep that graph import-only. |
| `__dirname is not defined` | ESM code still uses CommonJS globals | Use `import.meta.dirname`/`filename` on supported lines, otherwise `fileURLToPath(import.meta.url)`. |
| Two instances or failed `instanceof` | Dual package loads separate ESM and CJS copies | Use one implementation with a wrapper, or explicitly isolate/document state; test identity with a shared symbol or class. |
| Types resolve but runtime does not, or vice versa | `types` condition or declaration path does not match emitted files | Put `types` first, align declaration paths, and run a consumer `tsc` plus a runtime import. |
| Tarball ships source, tests or secrets | `files` missing or too broad, `.npmignore` misconfigured | Switch to a `files` allowlist, inspect `npm pack --dry-run`, rotate exposed credentials and publish a fixed patch. |
| Workspace consumer works, tarball consumer fails | Workspace symlink or hoisting masked a missing dependency or file | Install the packed tarball in a clean fixture with the deployment's install command. |
| Engine mismatch in production | Package uses an API absent from the declared or tested Node floor | Declare `engines`, test the minimum line, and avoid claiming untested support. |

If a publish or consumer test is blocked, report what was tested, the exact error and version, what remains unknown, and the smallest safe next step. Never present a dry run as a successful publication or a workspace import as a tarball test.

## Verification and completion criteria

Use project-native commands and preserve the output:

- `npm pack --dry-run` or `pnpm pack` — inspect every file; clean-fixture install of the tarball, never a workspace link.
- `node --input-type=module -e "import ..."` and `node -e "require(...)"` — root and every public subpath in both modes.
- `node -e "try { require('pkg/internal') } catch (e) { console.log(e.code) }"` — blocked internals return `ERR_PACKAGE_PATH_NOT_EXPORTED`.
- Consumer `tsc --noEmit` using the project's TypeScript — verifies `types` resolution; record compiler version and config.
- `npm ls <package>`/`pnpm why <package>`, plus `node -v`, package-manager version and lockfile state — confirm the dependency and record the environment.

Complete when:

1. every public path is explicit and present in the packed artifact, and the tarball contains only intended files and no secret value;
2. the clean fixture exercises every supported consumer mode and public subpath, with type resolution checked or the gap recorded;
3. the supported Node floor is tested or declared untested;
4. the package shape, breaking changes, tested versions and unverified modes are stated in the handoff.

A passing producer build is not completion. Completion requires consumer evidence from the packed artifact.

## Related first-party skills

Load only what the task needs. If a named skill is planned or unavailable, apply this skill's method and record the gap.

- `nodejs`, `nodejs-runtime` and `nodejs-performance` — family context, runtime mechanics, or startup/memory measurement.
- `typescript-configuration` and `typescript` — declaration emit, `NodeNext`, consumer type fixtures and public API types; this skill owns the runtime `exports` side.
- `package-managers-javascript` (planned), `monorepo-workspaces` (planned) and `software-engineering-dependency-management` (ready) — lockfiles/workspaces/registry, publish ordering, and version/vulnerability policy.
- `security-supply-chain` (planned), `security-secrets` (planned) and `devops-release` (ready) — provenance/install scripts, leak prevention and publish gates.
- `backend` (planned), `javascript` and `typescript` — adjacent context only; do not load them as a set.

In the `nodejs` family, `nodejs-runtime`, `nodejs-packaging` and `nodejs-performance` are available. If a sibling is unavailable, keep the package contract test here and say which runtime or performance question remains open.

## External recommendations

None required. Node.js package/ESM documentation and the detected package manager's publish documentation are authoritative. Do not bundle an external packaging skill or copy its recipes; if the project already uses one, cite its exact ID and installed version, review its commands, and fall back to this skill plus `references/` when it is unavailable or stale.

## Sources

- Node.js v26.14.0, *Modules: Packages*, *ECMAScript modules*, *CommonJS modules* and *`node:module` API* — `exports`/`imports`, resolution, `import.meta`, `require(esm)` and `createRequire`; accessed 2026-12-07: https://nodejs.org/docs/latest-v26.x/api/packages.html, https://nodejs.org/docs/latest-v26.x/api/esm.html, https://nodejs.org/docs/latest-v26.x/api/modules.html, https://nodejs.org/docs/latest-v26.x/api/module.html
- Node.js Releases — v26.14.0 LTS, last updated 2026-11-30; v24 LTS and v22 LTS were also listed; accessed 2026-12-07: https://nodejs.org/en/about/previous-releases
- npm CLI v11.21.3, *package.json*, *npm pack* and *Generating provenance statements* — `files`, tarball inspection, `--provenance`; package.json last edited 2026-06-08, npm pack 2025-10-04; accessed 2026-12-07: https://docs.npmjs.com/cli/v11/configuring-npm/package-json, https://docs.npmjs.com/cli/v11/commands/npm-pack, https://docs.npmjs.com/generating-provenance-statements
- pnpm, *Workspaces* and *pnpm publish* — `workspace:` conversion, publish checks and `--dry-run`; accessed 2026-12-07; local pnpm 12.26.0: https://pnpm.io/workspaces and https://pnpm.io/cli/publish
- TypeScript, *Modules Reference* — `exports` resolution and the `types` condition; accessed 2026-12-07; use the project's compiler version for verification: https://www.typescriptlang.org/docs/handbook/modules/reference.html
- Semantic Versioning 2.0.0 — breaking-change vocabulary; accessed 2026-12-07: https://semver.org/. Node.js package examples — shipping patterns; `main` branch, last push 2026-04-06; accessed 2026-12-07: https://github.com/nodejs/package-examples

Version-dependent note: `require(esm)` was added in v22.0.0/v20.17.0, unflagged in later patch lines and no longer experimental in v25.4.0. Verify the exact consumer line instead of assuming; the full version gates are in `references/sources.md`.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | You need the package-shape decision tree, complete `exports` recipes, ESM/CJS interop patterns, dependency-placement rules or the consumer-fixture procedure. |
| [Failure modes](references/failure-modes.md) | A consumer error, tarball surprise, type mismatch or dual-package symptom needs diagnosis and a safe fix. |
| [Sources and evidence](references/sources.md) | You need exact Node/npm/pnpm version gates, source dates and the verification record template. |
