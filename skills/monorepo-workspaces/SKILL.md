---
name: monorepo-workspaces
description: "Design and review the workspace layer of a JavaScript monorepo: pnpm, npm or Yarn workspace declarations, workspace: and catalog: protocols, overrides, local linking, hoisting and phantom dependencies, peer ranges, lockfile ownership, fixed or independent version policy, Changesets or release-please, and topological publish order. Use when a local package resolves from the registry, versions drift, or a release ships out of order. Does not own task-graph caching, deployment or package boundaries."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: monorepo
  category: developer-tooling
  kind: capability
---

# Monorepo workspaces and version policy

## Purpose and activation

Outcome: one declared workspace, every internal edge expressed deliberately, one lockfile and install command, one version policy, and a release path that converts local protocols to registry ranges and publishes dependencies before dependents.

Activate this skill when:

- A workspace package resolves from the registry instead of the checkout, or a `workspace:` spec fails to install.
- The repository mixes `workspace:*`, caret ranges and plain versions, and nobody can say which edges are local.
- A package imports a dependency it never declared and works only because of hoisting.
- Peer dependency ranges conflict at the root, or two copies of a stateful package load in one process.
- Lockfile conflicts are resolved by deletion, or CI installs with a different command than developers.
- You must choose fixed, independent or linked versions, add Changesets or release-please, or define publish order and dist-tags.
- A publish partially succeeded, or a package shipped before its internal dependency.

The deliverable is a workspace contract and a release plan. The user runs installs, edits manifests, bumps versions, publishes and tags after review.

## When not to use

- **Task graph, `dependsOn`, inputs/outputs, cache keys, remote cache or affected builds.** Use `monorepo-builds`. Workspace globs feed that graph; they do not define it.
- **Which package may import which, public entry points, shared types or CODEOWNERS.** Use `monorepo-structure`.
- **Deployable artifacts, environment promotion, contract tests across services, migrations or rollback.** Use `monorepo-deployment`.
- **Single-package `exports`, ESM/CommonJS shape, tarball contents or consumer tests.** Use `nodejs-packaging`; this skill supplies the workspace and publish context.
- **Dependency vulnerability triage, provenance policy, registry authentication or secret rotation.** Use `software-engineering-dependency-management`, `security-supply-chain` and `security-secrets`; use `github-actions-releases` for publish identity and authentication when the release path runs in GitHub Actions.
- **General release stage design, deployment verification or infrastructure.** Use `devops-ci-cd`, `devops-deployment` and `devops-infrastructure`.
- **Choosing repository shape or deciding whether a monorepo is appropriate.** Use `monorepo` and `monorepo-structure`.
- **Running `install`, `version`, `publish`, `tag` or a registry mutation.** The user performs those actions.

## Project discovery

Read manifests and lockfiles read-only. Ask for what is not visible.

| Area | What to find |
|---|---|
| Manager and version | pnpm, npm or Yarn, and the exact version from `packageManager`, the lockfile and CI. Do not assume the newest behavior. |
| Workspace declaration | `pnpm-workspace.yaml` `packages`, root `package.json` `workspaces`, or Yarn configuration; include and exclude globs; root package rules. |
| Package inventory | Name, version, `private`, `publishConfig`, `files`, entry points and whether each package is published, bundled or internal-only. |
| Internal edges | Every `dependencies`, `devDependencies`, `peerDependencies` and `optionalDependencies` entry that points at a workspace package; the protocol used; aliases and relative paths. |
| Resolution settings | `linkWorkspacePackages`, `nodeLinker`, hoisting settings, `overrides`, `packageExtensions`, `peerDependencyRules`, catalogs and named catalogs. |
| Lockfile | Location, single or per-project, who edits it, the CI install command, frozen-lockfile behavior and prior conflict handling. |
| Release tooling | Changesets or release-please version, config, changeset history, fixed/linked groups, private package policy, tag format and changelog ownership. |
| Registry and auth | Target registry per scope, publish access, trusted publishing or token model, provenance, and who may publish. |
| Failure evidence | Exact specifier, resolution result, lockfile entry, manager version and the install command that produced it. |
| Acceptance | The install, pack, dry-run and review evidence that closes the task, and who approves a breaking version. |

## Workflow

1. **Pin the manager.** Establish the package manager and major from the lockfile and `packageManager`. Two managers or two majors in one repository produce different trees from the same manifests. Record the CI install command before touching any range.
2. **Inventory packages and edges.** List workspace packages and every internal dependency with its protocol. Mark edges that are undeclared but imported, declared but unused, or satisfied by a registry version. This edge list is the input to version policy and publish order.
3. **Choose a protocol policy.** Prefer an explicit local protocol for every internal edge. Do not rely on range matching to link a package by accident.

   | Spec | Behavior | Use when |
   |---|---|---|
   | `workspace:*` | Always the local package; packed as the exact local version | Internal apps and packages where one version must be used |
   | `workspace:^` or `workspace:~` | Local during development; packed as the corresponding range | Published libraries whose consumers may take compatible updates |
   | `workspace:1.2.3` | Local only if that version exists | Pinned internal contract; fails loudly when absent |
   | Plain semver range | May link locally or resolve from the registry depending on settings | Never for a must-be-local edge |
   | `catalog:` | Expands to the catalog entry; replaced on pack | Shared third-party versions across packages |

   Where the manager implements these protocols, it replaces them on pack and publish. Verify the converted tarball; do not assume the workspace view is what consumers receive.

4. **Centralize shared versions.** Put repeated third-party ranges in a catalog when the manager supports it, and use one named catalog per migration lane rather than many near-duplicates. Keep catalogs for third-party versions; keep internal edges explicit. If the manager has no catalog, use the root policy the project already has and record the duplication cost.
5. **Constrain resolution deliberately.** Add an override only for a known conflict, with a comment or record naming the package, reason and removal condition. Prefer the narrowest scope. Do not use a global override to silence a peer conflict that should change a declared range. Check the resolved tree after any override.
6. **Remove phantom access.** A package must declare everything it imports. Prefer the strictest linker the project can support; if hoisting is required, add a check that packs and installs the package outside the workspace. A workspace symlink is not evidence that the published package resolves.
7. **Own the lockfile.** Keep one lockfile at the workspace root unless the project has a documented reason for per-project locks. One install command, one frozen mode in CI, and one review rule: regenerate rather than hand-merge. Record which changes require a lockfile diff and who resolves conflicts.
8. **Choose the version policy.** Base it on who consumes the package, not on team preference.

   | Policy | Shape | Cost |
   |---|---|---|
   | Independent | Each package versions on its own changes | More tags and changelogs; consumers can upgrade narrowly |
   | Fixed | A group shares one version and bumps together | Any release moves the whole group; simpler compatibility story |
   | Linked | Versions stay aligned but may differ | Less lockstep than fixed; still needs an explicit bump rule |

   Changing policy is a release-contract change. State the migration and the first affected release.

9. **Wire the release tool.** Changesets records per-change intent, computes bumps, writes changelogs and tags `pkg@X.Y.Z`; release-please derives release PRs from Conventional Commits and supports manifest configuration for multiple artifacts. Pick one source of truth for versions. Do not let both tools edit the same manifests. A changeset is not mandatory for every change; decide the policy explicitly.
10. **Define publish order and gates.** Sort publishable packages so dependencies publish first. Private packages are skipped or tagged according to policy. Run a pack or dry-run for every publishable package, inspect the converted ranges, and record the intended dist-tag. Define what happens when package three of five fails: stop, keep the already-published versions, and publish the remainder only after verifying compatibility.
11. **Report.** State the workspace declaration, protocol policy, catalog/override decisions, lockfile owner, version policy, release tool, publish order and every command left to the user. Never claim an install, bump or publish ran.

### Protocol and resolution checks

- A `workspace:` spec that points at a missing version is a hard failure by design; do not replace it with a plain range to make install pass.
- Relative `workspace:../pkg` and aliases such as `workspace:foo@*` convert differently on pack. Test the packed manifest.
- Peer dependencies belong in `peerDependencies`, with `peerDependenciesMeta.optional` only when absence is supported. A peer provided by the host must not also be a bundled runtime dependency.
- `catalog:` is resolved by the workspace that installs the package; a published tarball must not contain the protocol.
- A lockfile records the resolution, not the reason. Keep override and catalog rationale in reviewable configuration or the change description.

## Correctness, security, performance and operations

**Correctness**

- The same manifest and lockfile must produce the same tree on a clean machine. Compare the resolved versions, not only the install exit code.
- Internal edges must point at the intended package. A range that happens to match a registry release can hide a broken local link.
- Version bumps must propagate to dependents when the dependency's public contract changes. Fixed groups do this automatically; independent policies need explicit dependent bumps.
- Publish order is a correctness property, not a speed optimization. A dependency that is not yet available makes a dependent unusable even if its tarball is valid.

**Security**

- Treat workspace manifests, lifecycle scripts and catalog entries as reviewed code. A new install script runs with developer or CI authority.
- Do not put tokens, registry credentials or private URLs in committed manifests or catalogs. Use the registry's trusted-publishing or scoped-token mechanism and the environment's secret store.
- Review package names and scopes for typosquatting and dependency confusion, especially when a private scope shares a name with a public package.
- Use least-privilege publish identities. A release job needs publish scope only for its packages, and production deployment should not reuse the publish credential.
- Never weaken TLS, registry verification or two-factor policy to make an install or publish succeed.

**Performance**

- A single lockfile and a warm store reduce install time; measure before changing linker or hoisting policy. Strict linking can be slower to set up but prevents whole classes of resolution bugs.
- Catalog migration reduces manifest churn and merge conflicts; it does not by itself reduce install size.
- Do not deduplicate by forcing incompatible peers into one version. Runtime duplication is often cheaper than a broken singleton.

**Operations**

- Record the manager version, lockfile hash and install command in CI evidence. A green install on a different major is not the same result.
- Keep the previous published version available for rollback. Know whether the registry permits re-publishing or requires a new patch.
- Deprecate old ranges with a migration note rather than unpublishing. Unpublish changes what existing lockfiles can resolve.
- Name the owner for lockfile conflicts, catalog entries, overrides and release approval.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Local package resolved from registry | An internal spec installs a published version instead of the checkout | Switch the edge to `workspace:`, reinstall from the lockfile, and verify the resolved path. |
| Phantom dependency | Package works in the workspace but fails from a packed tarball | Declare the missing dependency, tighten the linker, and retest the packed artifact in a clean fixture. |
| Protocol left in a tarball | Consumer sees `workspace:` or `catalog:` in the published manifest | Pack with the release tool and inspect; fix the publish path rather than patching the registry. |
| Catalog drift | Two packages request incompatible ranges for one dependency | Consolidate the catalog entry or create a named lane with a documented migration. |
| Override masks a real conflict | Install passes but runtime peer mismatch remains | Remove the broad override, fix the declaring ranges, and verify the resolved tree. |
| Lockfile conflict merged by hand | Install resolves unexpected versions or CI disagrees with local | Regenerate the lockfile from the merged manifests with the pinned manager; do not hand-edit entries. |
| Version policy change unannounced | Dependents jump majors or stop receiving releases | Stop the release, restore the previous policy, and publish a migration plan before retrying. |
| Publish out of order | Dependent version exists but its dependency does not | Publish the dependency first, verify the registry, then publish the dependent; never retag an existing version silently. |
| Partial publication | Some packages are live, others failed | Record the published set, verify compatibility of the live versions, and resume only the missing packages. |
| Unverified claim | "Publishing works" without a pack or dry run | Mark it unverified and name the command and owner that must close it. |

Diagnose in order: confirm manager and version, read the exact specifier, inspect the lockfile resolution, check the packed manifest, then check the registry state. Do not start by deleting the lockfile or widening ranges.

## Verification and completion criteria

Use the project's own commands and preserve output. These are user-run checks; listing them does not mean they were executed.

- Manager and lockfile: `pnpm --version`, `npm --version`, `yarn --version`, the frozen install command, and a clean-tree install.
- Resolution: `pnpm why <pkg>`, `npm ls <pkg>` or the Yarn equivalent; confirm the workspace path and version.
- Packed artifact: `pnpm pack` or `npm pack --dry-run`; inspect the converted dependency ranges and file list.
- Release dry run: the detected tool's version or publish dry-run path, or a plan that lists packages, current versions, bump types and order.
- Consumer check: install the packed tarball in a clean fixture outside the workspace.

Complete when:

1. The workspace declaration, package inventory and internal edge list are recorded.
2. Every internal edge uses a deliberate protocol, and no internal edge can silently resolve from the registry.
3. The lockfile owner, install command and conflict procedure are stated.
4. Catalog and override entries have a reason and a removal condition.
5. The version policy is named and the release tool is the single source of version truth.
6. Publish order is topological, and private, dist-tag and partial-failure behavior are defined.
7. The packed manifest has no `workspace:` or `catalog:` protocol and resolves as intended.
8. Every install, bump, publish or tag remains explicitly unexecuted.

## Related first-party skills

Load only what the task needs. The monorepo capabilities are independently selectable.

- `monorepo` — family entry point for repository shape, graph and release coordination.
- `monorepo-structure` — package boundaries, entry points and dependency direction that determine which edges should exist.
- `monorepo-builds` — task graph, caching and affected builds once the workspace edges are correct.
- `monorepo-deployment` — independent artifacts, environment isolation and cross-package contract tests.
- `nodejs-packaging` — `exports`, ESM/CommonJS shape, packed file set and consumer contract for one package.
- `software-engineering-dependency-management` — version-range policy, vulnerability triage and upgrade cadence.
- `security-supply-chain` and `security-secrets` — provenance, registry trust, token scope and leak response.
- `devops-release` and `github-actions-releases` — release records, immutable publication and environment approval when GitHub is the platform.
- `git-workflow` — reviewable history and branch protection around release PRs and tags.
- `testing` and `testing-integration` — the checks that must pass before a version is published.

If a named skill is unavailable, apply this skill's method and record the gap; do not invent its procedure.

## External recommendations

None. No external skill, changeset template, release workflow or workspace configuration is recommended or bundled. Workspace protocol behavior, catalog syntax and publish conversion are package-manager-version-specific, and an external template would be an unpinned dependency with its own trust and license terms. The first-party fallback is this skill, its references and the detected manager's official documentation. If the project already uses an external tool, cite its exact ID and installed version and review its behavior against this contract.

## Sources

- pnpm, *Workspaces* — declaring `pnpm-workspace.yaml`, `workspace:` resolution, alias and relative forms, publish conversion, `linkWorkspacePackages`, `injectWorkspacePackages`, shared lockfile and cycle warnings; accessed 2026-12-08: https://pnpm.io/workspaces. Anchor pnpm 12.28.0 (2026-12-07); behavior differs by major.
- pnpm, *Catalogs* — `catalog:` and `catalogs`, named catalogs, workspace and local entries, publish replacement, `catalog.mode`; accessed 2026-12-08: https://pnpm.io/catalogs.
- pnpm, *Settings* — workspace globs, `overrides`, hoisting, peer settings, lockfile settings and versioning settings; accessed 2026-12-08: https://pnpm.io/settings.
- npm CLI v11.21.3, *Workspaces* — `workspaces` field, auto-symlinking, `-w`, `--workspaces`, `--if-present` and run order; last edited 2026-02-11, accessed 2026-12-08: https://docs.npmjs.com/cli/v11/using-npm/workspaces.
- Yarn Classic, *Workspaces* — root `private: true`, glob patterns, hoisting, version-mismatch fallback to the registry, publishing caveats and no nested workspaces; accessed 2026-12-08: https://classic.yarnpkg.com/lang/en/docs/workspaces/.
- Changesets v3.1.0, *Getting Started*, *Versioning and Publishing* and *Automating Changesets* — changeset files, `version`/`publish`, `pkg@X.Y.Z` tags, `publishConfig.directory`, `changeset status --since`, `--empty`, fixed/linked packages and trusted publishing; accessed 2026-12-08: https://changesets.dev/guide/getting-started, https://changesets.dev/guide/versioning-and-publishing, https://changesets.dev/guide/automating. CLI and package versions move independently.
- release-please 17.12.0, repository README and manifest documentation — Conventional Commits, release PR lifecycle, `Release-As`, multi-artifact manifest configuration and separation from publication; accessed 2026-12-08: https://github.com/googleapis/release-please. Confirm the installed action or CLI version.
- Semantic Versioning 2.0.0 — breaking-change vocabulary for version policy; accessed 2026-12-08: https://semver.org/.

Manager defaults, catalog syntax and publish conversion change across majors. Confirm the installed manager and release-tool version before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Workspace protocols](references/workspace-protocols.md) | You are choosing `workspace:` forms, catalogs, overrides, linker or hoisting policy, or diagnosing a local-versus-registry resolution. |
| [Versioning and publishing](references/versioning-and-publishing.md) | You are choosing fixed, independent or linked versions, wiring Changesets or release-please, or defining publish order and partial-failure handling. |
| [Failure modes](references/failure-modes.md) | A phantom dependency, protocol leak, catalog drift, lockfile conflict or out-of-order publish needs diagnosis and recovery. |
| [Sources](references/sources.md) | You need the dated register, version gates or the rule for citing manager behavior. |
