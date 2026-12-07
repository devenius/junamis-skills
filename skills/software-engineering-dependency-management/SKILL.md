---
name: software-engineering-dependency-management
description: "Change, audit, or pin dependencies deliberately. Upgrade one package to a named version, resolve a security advisory, review a lockfile change, or make installs reproducible. Use when a manifest, lockfile, advisory, peer constraint, or CI install behavior is involved. Verifies the target version, keeps lockfile churn scoped, and records the evidence and rollback path."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: capability
---

# Software engineering: dependency management

## Purpose and activation

Change dependencies on purpose, prove that only the intended packages moved, and leave the install reproducible. Dependencies are supply-chain and runtime decisions, not chores.

Activate when:

- A package must move to a named version, a range, or a supported baseline.
- A security advisory needs triage, a fixed version, or a documented exception.
- A lockfile changed unexpectedly and the cause must be explained.
- Installs are not reproducible across machines or CI.
- A peer, engine, or workspace constraint blocks an upgrade.

Do not activate for a feature that happens to need a new library unless the dependency choice itself is being reviewed; that is a design decision first.

## When not to use

- Adding a library as part of feature design belongs to `software-engineering-implementation` (planned) and `software-architecture`; select the dependency, then use this skill to add it safely.
- Migrating package managers, changing registry topology, or restructuring a monorepo belongs to `package-managers` (planned) and `monorepo` (planned).
- Runtime version upgrades and environment compatibility belong to `project-discovery-compatibility` and the language tooling skills.
- Deep supply-chain threat assessment belongs to `security-supply-chain` (planned).
- License policy decisions belong to the project's legal or architecture process; this skill records the license, it does not choose policy.
- Bulk "update everything" is not one task. Split it by package, by risk, or by workspace.

## Project discovery

Record these before changing a manifest:

1. **Package manager and version**: from the lockfile format, `packageManager` field, or toolchain file. Do not use a different manager than the project.
2. **Lockfile**: which file is authoritative, whether it is committed, and whether CI installs from it frozen.
3. **Current constraint**: the manifest range and the resolved version, which can differ.
4. **Engines and peers**: runtime constraints, peer dependency ranges, and workspace protocol usage.
5. **Registry**: public or private registry, mirror, scoped packages, and how credentials are supplied. Never print a token or embed one in a URL.
6. **Baseline checks**: test, build, type-check, lint, and audit commands, and their current results.
7. **Support policy**: LTS policy, semver expectations, allowed major-version cadence, license allowlist.
8. **Rollback**: the manifest and lockfile state to restore, and whether a release has already shipped.

## Workflow

1. **Define the target and the reason.** One package and one target version (or advisory ID plus the fixed version named by the advisory). Reasons: feature need, advisory, support baseline, routine maintenance. If the target is missing, ask; never silently take "latest" for a major version.
2. **Capture the baseline.** Run the project's test and build commands and record the exact result. If the baseline is red, stop and report it; an upgrade on a red baseline cannot be verified.
3. **Read upstream for every version between current and target.** Release notes or changelog, breaking changes, deprecations, migration notes. Record the source URL and the versions covered.
4. **Check constraints.** Peer dependencies, engine ranges, workspace peers, and transitive requirements of the new version. Report conflicts before installing.
5. **Plan the change.** Direct or transitive, required peer updates, codemods, and whether call sites must change. For an advisory, confirm the fixed version from the advisory itself rather than guessing from the package name.
6. **Apply the minimal edit.** Change only that package's constraint in the manifest. Add a new package only when the task is to add it, with a stated reason and a check that no existing dependency already covers the need.
7. **Install with the project's package manager** so the lockfile updates through the normal resolution path. Do not delete the lockfile, disable frozen installs, or mix managers to force a result.
8. **Diff the lockfile.** Expected: the target package, its version, and the transitive changes it requires. Unexpected: unrelated packages, integrity changes, or registry URL changes. Revert and investigate any unexpected churn.
9. **Fix code impact.** Search for imports and API names the changelog lists as breaking. Change only the call sites the breaking change requires; unrelated cleanup is a separate task.
10. **Verify.** Re-run tests, build, type-check, audit, and any packaging check. Compare with the baseline. For frontend or bundled packages, compare bundle size when the project tracks it.
11. **Report and record rollback.** Version before and after, advisory IDs, source URLs, commands run, lockfile summary, remaining warnings, and the exact revert (manifest plus lockfile).

### Major versions

A major bump is a decision, not a maintenance step. If the target range crosses a major version and the changelog lists breaking changes, stop and ask unless the user already named that major. Present the breaking changes, the call sites affected, and the fallback (stay on the previous major with a documented exception).

### Transitive and forced resolutions

- Prefer upgrading the direct dependency that pulls in the transitive package.
- Use overrides, resolutions, or pins only when the direct path cannot move, and only with approval.
- Every forced resolution needs a reason, an owner, and a review date. A permanent override hides a conflict.
- Removing a forced resolution is part of the upgrade's completion, not a later cleanup.

## Correctness, security and operations

- **Correctness**: the resolved version matches the manifest intent, the lockfile is internally consistent, and the application behavior is unchanged except for documented breaking changes.
- **Security**: verify advisories against the affected range and the resolved version; do not accept an advisory because the package name matches. Review new install scripts, maintainer changes, and provenance signals for unfamiliar packages. Never run exploit code.
- **Performance**: a dependency change can alter bundle size, startup time, memory, or query behavior. Measure when the package is on a hot path or a budget exists.
- **Maintainability**: prefer the smallest upgrade that fixes the need, keep dependency lists intentional, and remove a package when the code no longer uses it rather than leaving it pinned forever.
- **Operations**: dependency changes deployed with application code need the same rollout and rollback as code. CI must install from the lockfile with a frozen mode so a drifted lockfile fails instead of silently resolving.
- **Version-dependent advice**: lockfile formats, resolution strategies, and audit output differ by package manager version. Confirm the discovered version before recommending a flag or command.

## Failure modes and recovery

| Failure | Consequence | Recovery |
|---|---|---|
| Lockfile churn across unrelated packages | The install did more than asked | Revert manifest and lockfile; retry with a frozen, isolated install |
| Upgrading on a red baseline | Failures cannot be attributed | Stop, report the baseline, fix or isolate it first |
| Guessing the fixed version | Advisory remains open or breaks the app | Read the advisory's fixed version and affected range |
| Forcing a resolution to silence a conflict | Hidden incompatibility surfaces later | Remove the override; upgrade the direct path or document an approved exception |
| Deleting the lockfile to "fix" install | Non-reproducible and unreviewable resolution | Restore it; fix the actual conflict |
| Mixing package managers | Conflicting lockfiles and phantom dependencies | Use only the project's manager; remove stray lockfiles only with approval |
| Ignoring peer warnings | Runtime failure in a path the tests miss | Resolve peers or record a verified exception |
| Unpinned or floating CI install | Different versions per run | Install from the lockfile in CI |
| Credentials in a registry URL | Secret leakage in the lockfile or logs | Rotate the credential, remove it, use the environment's auth mechanism |
| Bulk upgrade in one change | Impossible to bisect a regression | Split by package or risk group |
| Major bump without a decision | Unexpected breaking behavior in production | Stop; present breaking changes and get a named approval |

If the upgrade cannot be verified because a check cannot run, report `blocked` with the missing check. Do not call the upgrade complete.

## Verification and completion criteria

Evidence required:

- Baseline and post-change results for the project's test, build, and type-check commands.
- Manifest diff shows only the intended constraint change.
- Lockfile diff shows only the target package and the transitive changes it requires, with unexpected entries explained or reverted.
- For an advisory: the advisory ID, affected range, fixed version, and a post-change audit showing it resolved or a documented exception.
- Peer and engine constraints satisfied, or exceptions recorded with a reason.
- Rollback: the exact files to revert and the command to reinstall.

Complete when the intended version is resolved, the evidence above is recorded, and a reviewer can reproduce the install from the committed manifest and lockfile.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `software-engineering` — parent workflow, risk classes, and reporting.
- `package-managers` (planned) — the canonical guidance for package manager behavior, workspaces, and lockfile semantics.
- `security-supply-chain` (planned) — when the question is package trust, provenance, or install-time code.
- `security-auditing` — when an advisory needs impact and exploitability analysis beyond version matching.
- `testing` (planned) — when the upgrade needs new regression coverage around the changed dependency.
- `devops-ci-cd` (planned) — when CI install, caching, or frozen-lockfile behavior must change.
- `monorepo` (planned) — when workspace versioning or coordinated releases are involved.
- `git` (planned) — for inspecting the manifest and lockfile history and preparing a revert.

## External recommendations

None. Dependency management is governed by the project's package manager, registry, and support policy; no reviewed external skill replaces that context.

## Sources

- `library/skills/dependency-upgrade/SKILL.md` version 1.0.0 — single-package scope, baseline-first, changelog reading, peer checks, lockfile diff, major-version decision, override caution. Read 2026-12-07.
- Semantic Versioning 2.0.0 (semver.org, published 2013-06-20) — major, minor, and patch semantics and range interpretation.
- OSV (osv.dev) and the GitHub Advisory Database — advisory sources to verify affected ranges and fixed versions; consult the ecosystem's audit command for the project's dependency graph.
- `docs/composition.md` — dependency management's boundary with package-managers and supply-chain security. Read 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| `references/upgrade-procedure.md` | Executing a single-package upgrade and recording the evidence, including lockfile diff review |
| `references/vulnerability-triage.md` | Triaging an advisory, deciding reachability, or writing an exception |
| `references/reproducibility.md` | Installs differ across machines or CI, or lockfile and pinning policy must be set |
