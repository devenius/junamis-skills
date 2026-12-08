---
name: package-managers-javascript
description: "Diagnose and change JavaScript dependency installation with npm, pnpm, Yarn (Classic and Berry) and Bun: read the real lockfile, reason about hoisting and phantom dependencies, use the workspace protocol, apply overrides/resolutions deliberately, control lifecycle scripts, run audits and pin the manager with Corepack. Use when lockfiles conflict or churn, a package resolves twice or not at all, a workspace links the wrong copy, a peer dependency breaks, an install differs between local and CI, or you need to choose and pin a manager. Defers cross-ecosystem theory to package-managers."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: package-managers
  category: developer-tooling
  kind: capability
---

# JavaScript package managers

npm, pnpm, Yarn and Bun all read the same `package.json` and the same registry, yet they build different trees. The lockfile and the linker, not the manifest, decide what runs.

## Purpose and activation

Use this skill to make a JavaScript/TypeScript install deterministic, explain a resolution, and change dependencies without breaking the tree.

Activate when:

- `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock` or `bun.lock` conflicts, churns or is missing;
- `ERESOLVE`, peer-dependency warnings, duplicate copies, `Cannot find module` for an undeclared package, or `instanceof` failures across copies;
- a monorepo workspace links a stale or duplicated package, or `workspace:` ranges fail;
- an override/resolution is needed for a transitive vulnerability or version conflict;
- lifecycle scripts, `onlyBuiltDependencies`/`trustedDependencies`, or `--ignore-scripts` must be decided;
- `packageManager`/Corepack pinning, CI caching or `npm ci` vs `npm install` is the question;
- `npm audit`/`pnpm audit`/`yarn npm audit` results need triage.

Outcome: one pinned manager version, one authoritative lockfile, a reviewed diff and a frozen install that reproduces.

## When not to use

- **Cross-ecosystem resolution theory, lockfile review policy or CI cache design.** Use `package-managers`.
- **Python, Ruby, Rust, Go, PHP, JVM or .NET managers.** Use `package-managers-other-ecosystems`.
- **The package's own `exports`/module contract or dual-package hazard.** Use `nodejs-packaging`.
- **Version policy, upgrade cadence or CVE triage.** Use `software-engineering-dependency-management`; provenance and registry trust use `security-supply-chain`.
- **Workspace topology and task graph beyond linking.** Use `monorepo-workspaces`.
- **A leaked `.npmrc` token.** Use `security-secrets` and rotate it.
- **Publishing and release tags.** Use `devops-ci-cd`; this skill stops at a verified install.

## Project discovery

1. **Manager and version.** Read `packageManager`, `engines`, `.npmrc`, `.yarnrc.yml`, `bunfig.toml`, then run `npm -v`, `pnpm -v`, `yarn -v`, `bun -v` and `corepack --version` (if present) and `node -v`.
2. **Lockfiles present.** `package-lock.json`/`npm-shrinkwrap.json`, `pnpm-lock.yaml`, `yarn.lock` (Yarn 1 and Berry differ), `bun.lock` (text) or legacy `bun.lockb`. More than one is a decision you must resolve, not a convenience.
3. **Workspace root and shape.** `workspaces` in `package.json` (npm, Yarn, Bun) or `pnpm-workspace.yaml` (pnpm). Record package names, versions and whether ranges use `workspace:`.
4. **Linker and hoisting.** npm hoists by default. pnpm uses a content-addressable store plus a symlinked virtual store (strict by default; `node-linker=hoisted` or `shamefully-hoist` are compatibility escapes). Yarn Berry defaults to Plug'n'Play (`nodeLinker: pnp`), with `node-modules` optional. Bun installs a hoisted `node_modules` by default.
5. **Registry and auth.** `.npmrc` (`registry`, `@scope:registry`, `//host/:_authToken`), `.yarnrc.yml` (`npmRegistryServer`, `npmScopes`), `bunfig.toml`. Never print a token.
6. **Scripts policy.** Which lifecycle scripts exist (`preinstall`, `install`, `postinstall`, `prepare`), and whether the project approves dependency builds.
7. **Node floor and CI command.** Confirm the install CI actually runs and the Node line it runs on; Corepack is no longer bundled from Node 25 onward.

## Workflow

1. **Reproduce with the recorded manager.** Use the version in `packageManager`, not whatever is global.

   ```bash
   corepack install            # reads packageManager, if Corepack is available
   rm -rf node_modules
   npm ci                      # npm
   pnpm install --frozen-lockfile   # pnpm
   yarn install --immutable        # Yarn Berry (--frozen-lockfile on Classic)
   bun install --frozen-lockfile    # Bun
   ```

2. **Read the graph.** `npm ls <pkg>`, `pnpm why <pkg>`, `yarn why <pkg>`, `bun pm ls`, or `pnpm list --depth Infinity`. Identify who requires the conflicting range.
3. **Classify the failure.** Peer mismatch, duplicate singleton, phantom dependency (imported but undeclared), workspace shadowing, missing platform binary, stale lockfile from another manager, or registry metadata drift.
4. **Pick the minimal fix.**

   | Cause | Prefer | Avoid |
   |---|---|---|
   | Peer range conflict | upgrade host and plugin together | `--legacy-peer-deps`/`--force` as a habit |
   | Duplicate package | tighten your direct range; then dedupe | editing lockfile entries by hand |
   | Phantom dependency | declare it in the consuming package | hoisting more to hide it |
   | Transitive CVE/version | scoped override | a global override without a tracking issue |
   | Workspace not linked | fix name/version or `workspace:` range | publishing a throwaway version |
   | Script blocked | approve the specific package | `--ignore-scripts` for the whole tree if a build is required |

5. **Apply overrides deliberately.** npm uses `overrides` in `package.json`; pnpm uses `pnpm.overrides` (in `package.json`, or workspace settings in newer majors); Yarn uses `resolutions`; Bun uses `overrides`. Scope the override to the dependent (`"pkg@^1": "1.2.3"`) when possible, record why, and remove it when the upstream fix lands.
6. **Re-resolve one package, not everything.** `npm update <pkg>`, `pnpm update <pkg>`, `yarn up <pkg>`, `bun update <pkg>`. Inspect the lockfile diff.
7. **Verify frozen.** Install again with the frozen flag from a clean tree; the lockfile must not change. Run the project's build and tests, not only install.
8. **Report.** Manager version, Node version, resolved versions before/after, override rationale, commands, and what was not tested.

## Correctness, security and operations

**Correctness**

- npm uses node-semver: caret locks the left-most non-zero element, upper bounds exclude next-major prereleases, and prereleases are opt-in. pnpm and Yarn use the same npm registry semantics but may apply different resolution and peer rules; Bun has its own resolver. Check the actual lockfile, not intuition.
- A hoisted tree can let code import a package it never declared. pnpm's strict layout and Yarn PnP surface this earlier; fixing the declaration is better than re-enabling hoisting.
- Peer dependencies are a host contract. A plugin might install against an unsupported host major and fail only at runtime.
- Platform-specific optional packages (native binaries, `os`/`cpu` fields) are commonly the reason installs differ per OS/arch.
- `package-lock.json` v2 vs v3, pnpm lockfile versions and Yarn 1 vs Berry `yarn.lock` are incompatible formats. Treat a cross-major change as a migration.

**Security**

- Review every lockfile diff: new registry hosts, changed integrity hashes and added packages are supply-chain changes.
- Keep tokens out of the repo. Use scoped registry auth and environment variables; never weaken TLS, 2FA or integrity checks to make an install pass.
- Install scripts run arbitrary code. On pnpm approve only specific builds (`onlyBuiltDependencies`/`pnpm approve-builds`); Yarn Berry has `enableScripts` and, since 4.14, blocks dependency scripts by default for new projects; Bun uses `trustedDependencies`. npm has no allow-list, so review or use `--ignore-scripts` when the build permits.
- Watch dependency confusion: a private name must resolve from the private registry.
- `npm audit signatures` and registry provenance verify origin, not safety.

**Operations**

- Cache the download cache (`~/.npm`, pnpm store, Yarn cache, Bun cache), keyed on the lockfile hash, not a resolved `node_modules`.
- Pin the manager with `packageManager` and Corepack. Corepack ships with Node.js up to 24 and is no longer bundled from Node.js 25; install it from npm on newer lines.
- `npm ci` deletes `node_modules` and requires a lockfile; use it in CI. `npm install` may rewrite the lockfile, so it belongs on the change branch.
- Audit on change, not on every install, and do not auto-apply majors while fixing an install.

## Failure modes and recovery

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| `ERESOLVE unable to resolve dependency tree` | peer or direct range conflict | upgrade the pair or align the direct range; override only with a reason |
| `Module not found` after install | phantom dependency hidden by hoisting | declare the dependency; do not add it to the root accidentally |
| Two copies of React / a native module | incompatible ranges in the graph | dedupe or scope an override; verify a single copy at runtime |
| `packageManager` mismatch | Corepack shim vs global binary | `corepack install`; check `corepack --version` |
| Lockfile rewrites on `npm install` | different npm version or metadata | pin npm via `devEngines`/CI; one registry |
| `ERR_PNPM_OUTDATED_LOCKFILE` | manifest changed without lockfile | run `pnpm install` on the branch and commit the lockfile |
| Yarn PnP `.pnp.cjs` stale | wrong Yarn version or missing plugin | reinstall with the pinned Yarn; do not delete `.yarn/releases` blindly |
| `bun install` changes lockfile | binary vs text lockfile or Bun version | commit `bun.lock` text; pin Bun |
| Postinstall download fails | blocked script or network | approve the exact package or install the binary on the target platform |

If an install cannot be reproduced, report the exact manager/Node versions, command, lockfile hash and error. Never claim an audit or a frozen install passed without running it.

## Verification and completion criteria

- `corepack` (or an explicit manager version) runs the pinned manager, and `node -v`/manager version are recorded.
- Frozen install from a clean tree succeeds and leaves the lockfile unchanged.
- The graph shows intended versions and no unintended duplicate singleton.
- Override entries are scoped, justified and tracked for removal.
- Scripts are either approved per package or disabled with a stated reason.
- Audit was run and triaged, or explicitly reported as not run.
- Build and tests pass after install, in CI's Node line or a declared substitute.

Complete when the frozen install is byte-stable, the diff is explainable, and untested platforms are named.

## Related first-party skills

- `package-managers` (ready) — the cross-ecosystem model this capability specializes.
- `nodejs-packaging` (ready) — `exports`, dependency placement and the packed-artifact contract.
- `monorepo-workspaces` (ready) — workspace topology and task orchestration.
- `software-engineering-dependency-management` (ready) — version policy and vulnerability triage.
- `security-supply-chain` (ready) and `security-secrets` (ready) — provenance, registry trust and credential handling.
- `devops-ci-cd` (ready) — pipeline caching and install steps.
- `javascript`, `typescript` (ready) and `package-managers-other-ecosystems` (ready) — language context, or when the repo mixes ecosystems.

## External recommendations

None. No `catalog/external-skills.yaml` entry applies to JavaScript package management. Use the managers' official documentation.

## Sources

- npm CLI 12.2.3 (2026-11-11), *package.json*, *npm install*, *npm ci*, *npm audit* and semantic versioning docs; accessed 2026-12-08: https://docs.npmjs.com/cli/v12/using-npm/changelog/, https://docs.npmjs.com/about-semantic-versioning
- pnpm 12.26.0 (2026-12-02), release notes and docs on workspaces, overrides and frozen lockfiles; accessed 2026-12-08: https://pnpm.io/, https://github.com/pnpm/pnpm/releases
- Yarn Berry 4.19.0 (2026-11-21; Classic frozen at 1.22.22) and Yarn docs on `nodeLinker`, `resolutions`, `enableScripts`; accessed 2026-12-08: https://yarnpkg.com/, https://github.com/yarnpkg/berry/releases
- Bun 1.4.5 (2026-11-19), package-manager docs; accessed 2026-12-08: https://bun.com/, https://bun.com/blog/release-notes/bun-v1.4.5
- Corepack 0.37.0 (2026-12-05), changelog and README; accessed 2026-12-08: https://github.com/nodejs/corepack/releases
- Node.js 26.14.0 (LTS) release schedule and Corepack distribution note; accessed 2026-12-08: https://nodejs.org/en/about/previous-releases, https://github.com/nodejs/node/blob/main/deps/corepack/README.md

Version-dependent note: install flags, script policies and lockfile formats change across majors. Confirm against the installed binary; exact version details live in `references/sources.md`.

## Reference map

| File | Load when |
|---|---|
| [Lockfiles and workspaces](references/lockfiles-and-workspaces.md) | You need lockfile anatomy, workspace protocol details or monorepo linking behavior. |
| [Resolution and hoisting](references/resolution-and-hoisting.md) | You are debugging duplicates, peers, phantom dependencies or linker differences. |
| [Scripts, audit and Corepack](references/scripts-audit-corepack.md) | You are deciding install-script policy, running an audit or pinning the manager. |
| [Failure modes](references/failure-modes.md) | A concrete install, workspace or peer error needs diagnosis. |
| [Sources and evidence](references/sources.md) | You need exact versions, URLs and dates. |
