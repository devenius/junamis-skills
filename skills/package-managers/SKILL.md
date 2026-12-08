---
name: package-managers
description: "Manage reproducible dependency installations across ecosystems: read the actual lockfile and resolver, reason about semver ranges and the dependency graph, handle peer/optional/dev dependencies and workspaces, and make installs reproducible and auditable in CI. Use when a lockfile churns or conflicts, an install resolves differently on two machines, a peer or optional dependency is missing or duplicated, a workspace links the wrong package, or you need to decide how to pin, override, cache or audit dependencies. Defers ecosystem-specific commands to package-managers-javascript and package-managers-other-ecosystems."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: package-managers
  category: developer-tooling
  kind: domain
---

# Package managers

A package manager is a resolver plus a recorded decision. The manifest states what is allowed; the lockfile states what was chosen; the installed tree shows what actually runs. Most dependency bugs come from treating those three as one thing.

## Purpose and activation

Use this skill to make dependency installation reproducible and explainable in any ecosystem, and to select the right child capability when the task is concrete.

Activate when:

- the same commit installs different versions on a developer machine, CI and production;
- a lockfile changes without a manifest change, or a manifest change produces a huge unexpected lockfile diff;
- resolution fails (`ERESOLVE`, backtracking exhaustion, version conflict, "no matching distribution");
- a peer dependency is missing, duplicated or silently downgraded, or an optional/platform dependency breaks installs on one OS;
- a monorepo workspace links a stale, duplicate or wrong package;
- you must decide how to pin, override, dedupe, cache or audit dependencies;
- an install script, registry credential or integrity failure needs triage.

Outcome: a documented resolution, a reviewed lockfile diff, and an install that is reproducible from a clean cache.

## When not to use

- **A JavaScript or TypeScript project with a concrete npm/pnpm/Yarn/Bun problem.** Use `package-managers-javascript`; this skill supplies the cross-ecosystem model.
- **Python, Ruby, Rust, Go, PHP, JVM or .NET specifics.** Use `package-managers-other-ecosystems`.
- **Version policy, upgrade cadence or vulnerability triage rather than mechanics.** Use `software-engineering-dependency-management`; provenance and registry trust belong to `security-supply-chain`.
- **A leaked credential.** Use `security-secrets` and rotate first; this skill only explains where the credential was read from.
- **Publishing, release tagging or deployment.** Use `devops-ci-cd` or the release skill; this skill stops at a verified install.
- **A package's own `exports`/module-resolution contract.** Use `nodejs-packaging` or the relevant language skill.

## Project discovery

Establish these facts before changing anything:

1. **Which manager and version.** Read the manifest field (`packageManager`, `engines`, `tool.versions`), the lockfile header, and the actual binary (`npm -v`, `pnpm -v`, `yarn -v`, `bun -v`, `pip -V`, `uv --version`, `poetry --version`, `bundle -v`, `cargo -V`, `go version`, `composer --version`, `mvn -v`, `./gradlew -v`, `dotnet --info`). Do not assume the newest release is installed.
2. **Which lockfile is authoritative.** List every lockfile and manifest at the root and in subdirectories. A stale lockfile from another manager is worse than none; decide which one CI uses.
3. **Registry and auth.** Read registry configuration (`.npmrc`, `.yarnrc.yml`, `pip.conf`, `uv.toml`, `~/.m2/settings.xml`, `gradle.properties`, `NuGet.config`, `.cargo/config.toml`, `composer` auth, `Gemfile` source, `go env GOPROXY GOSUMDB GOPRIVATE`). Never print a token; name where it is read from.
4. **Workspace layout.** Find workspace declarations and whether packages are linked by name, by `workspace:` protocol, by path, or by a Maven/Gradle multi-module build.
5. **Graph shape.** Record direct, transitive, dev, optional and peer dependencies. Identify platform-specific packages and native build steps.
6. **Reproducibility state.** Does CI install from the lockfile or re-resolve? Is there a cache? Is `node_modules`/`vendor`/`target` committed or restored?
7. **Acceptance criteria.** Supported OS/arch, runtime versions, offline or air-gapped constraints, audit threshold, and who approves a dependency change.

## Workflow

1. **Reproduce from the recorded state.** Run the CI install command from a clean checkout and an empty cache where feasible. Capture the exact command, manager version and error.

   ```bash
   rm -rf node_modules && npm ci          # or: pnpm install --frozen-lockfile
   rm -rf .venv && uv sync --locked       # or: pip install -r requirements.txt --require-hashes
   cargo build --locked                  # or: go build -mod=readonly ./...
   ```

2. **Read the resolution, not just the error.** Inspect the lockfile entry for the failing package and use the manager's graph command (`npm ls`, `pnpm why`, `yarn why`, `mvn dependency:tree`, `gradle dependencies`, `cargo tree`, `go mod graph`, `composer show --tree`, `bundle list`, `poetry show --tree`, `uv tree`, `dotnet list package --include-transitive`).

3. **Classify the cause.** Common classes:
   - range too wide or too narrow for an actual transitive constraint;
   - two versions of a singleton package (React, a native module, a logging facade);
   - peer range mismatch between a plugin and its host;
   - optional/platform package missing for the current OS/arch;
   - workspace package shadowing a published version;
   - lockfile written by a different manager major;
   - registry mirror missing a version or serving different metadata.

4. **Choose the smallest intervention.**

   | Situation | Prefer | Avoid |
   |---|---|---|
   | Transitive range conflict | align the direct dependency, then re-resolve | blind `--force`/`--legacy-peer-deps` |
   | Duplicate singleton | dedupe via your own range or an override | deleting lockfile entries by hand |
   | Peer mismatch | upgrade the plugin/host pair | pinning a peer the host does not support |
   | Platform binary | declare it optional, or install on the target platform | committing one OS's binary tree |
   | Workspace shadowing | fix the workspace name/range | publishing a temporary version |
   | Registry metadata drift | use one registry and pin integrity | disabling TLS or checksum checks |

5. **Re-resolve deliberately.** Change the manifest, then regenerate with the manager's update command for that package only (`npm update <pkg>`, `pnpm update <pkg>`, `yarn up <pkg>`, `cargo update -p <crate>`, `go get <module>@<version>`, `composer update <vendor/pkg>`, `bundle update <gem>`, `poetry update <pkg>`, `uv lock --upgrade-package <pkg>`). Review the lockfile diff, not only the manifest diff.

6. **Verify reproducibility.** Install again from the lockfile with the frozen/immutable/locked flag, ideally in a fresh cache or container. The second install must not modify the lockfile.

7. **Record evidence.** State manager versions, the commands run, the resolved versions before/after, what was cached, and what could not be checked.

## Correctness, security and operations

**Correctness**

- A lockfile is only meaningful with the manager version that wrote it. Cross-major lockfile changes are migration events, not noise.
- Range semantics differ per ecosystem: npm uses node-semver (caret locks the left-most non-zero element, upper bounds exclude next-major prereleases, prereleases are opt-in); Cargo treats a bare version as caret; Go modules use minimal version selection and a major-version suffix in the path; Maven and Gradle resolve differently from each other. Read the actual constraint, do not translate by intuition.
- Deduplication is not always correct: native modules and stateful singletons may require exactly one instance, while other packages tolerate several.
- Peer dependencies express a host contract; satisfying them with an incompatible major may install but break at runtime.
- Optional dependencies are for genuinely optional functionality and platform variants; a required import must not hide behind one.

**Security**

- Treat the lockfile as reviewed code: every new integrity hash and registry URL is a supply-chain change. Review lockfile diffs.
- Keep credentials out of manifests and lockfiles. Use scoped registry auth with environment variables, least-privilege tokens and short lifetimes.
- Prefer integrity verification (lockfile hashes, checksum databases, signed metadata) and fail closed. Never disable verification to make an install pass.
- Install scripts execute code. Review them, use `--ignore-scripts` where the project permits, and rely on allow-listing mechanisms where the manager provides them.
- Watch for typosquatting and dependency confusion: a private package name must resolve from the private registry, and a public scope must not unexpectedly win.
- Record provenance and trust signals where the ecosystem supports them; provenance attests origin, not safety.

**Performance and operations**

- Cache package downloads, not resolved trees. Key the cache on the lockfile hash and manager version; restore-only caches for base branches.
- A cold-cache install is the honest measurement; a warm developer install is not.
- Avoid restoring `node_modules`, `target`, `.venv` or `vendor` across unrelated lockfiles; it hides missing declarations.
- Audit regularly and on dependency change, but do not auto-apply major upgrades during an install fix.

## Failure modes and recovery

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| `ERESOLVE` / peer conflict | host and plugin peer ranges disagree | upgrade the pair, or align the direct range; use the override only with a reason |
| Lockfile changes on every install | different manager version or registry metadata | pin the manager via the manifest/version manager and use one registry |
| Works on one machine, not CI | cache or existing `node_modules` masked a missing declaration | clean install with frozen lockfile and empty cache |
| Duplicate singleton / `instanceof` fails | two resolved copies | dedupe or override to one version; verify at runtime |
| Optional binary missing | wrong OS/arch or unsupported platform | install on target platform; declare optional; do not commit a foreign tree |
| Integrity/checksum mismatch | corrupted cache, changed tarball or proxy | clear the cache, verify the registry, investigate before bypassing |
| Auth failure in CI | token scope, expired secret or wrong registry URL | fix the secret reference; never commit the token |
| Workspace package not linked | name/version mismatch or wrong workspace root | fix the workspace declaration and reinstall |

If a resolution or install cannot be verified, report the exact command, manager version, error and what remains unknown. Never present a warm-cache install as reproducible, and never claim an audit or benchmark ran when it did not.

## Verification and completion criteria

- Clean install with the frozen/immutable/locked flag succeeds and leaves the lockfile byte-identical.
- The manager's graph command shows the intended versions and no unintended singleton duplicates.
- The lockfile diff contains only intended package, version, integrity and registry changes.
- Registry auth is exercised without exposing a secret, and install scripts are either reviewed or disabled with a stated reason.
- The audit command was run or explicitly reported as not run, with its exit status.
- Supported OS/arch and runtime versions are tested or declared untested.

Complete when the recorded state installs identically from a clean cache, the diff is explainable, and the remaining risk is written down.

## Related first-party skills

Load only what the task needs; these are advisory, not transitive dependencies.

- `package-managers-javascript` and `package-managers-other-ecosystems` — the concrete ecosystem mechanics for this family. Select one from the stack; load both only for a genuinely cross-ecosystem task.
- `software-engineering-dependency-management` (ready) — version policy, upgrade cadence, deprecation and vulnerability triage.
- `security-supply-chain` (ready) — provenance, registry trust, signing and supply-chain incident response.
- `monorepo-workspaces` (ready) — workspace topology and task orchestration beyond dependency linking.
- `devops-ci-cd` (ready) — pipeline structure, cache configuration and artifact promotion.
- `nodejs-packaging` (ready) — how a Node package's `exports` and dependencies interact with resolution.
- `python`, `ruby`, `rust`, `go`, `java`, `php`, `csharp` (all ready) — language and build-system context; load the one matching the stack.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to package management, so use the managers' official documentation and this repository's first-party skills. Do not install or copy an external skill to fill the gap.

## Sources

- Semantic Versioning 2.0.0 — version precedence and compatibility vocabulary; accessed 2026-12-08: https://semver.org/
- npm, *About semantic versioning* and node-semver range grammar (npm 12.2.3) — caret/tilde expansion, prerelease opt-in; accessed 2026-12-08: https://docs.npmjs.com/about-semantic-versioning, https://github.com/npm/node-semver
- pnpm 12.26.0 release notes (2026-12-02) and pnpm documentation — frozen lockfile, overrides, workspaces; accessed 2026-12-08: https://pnpm.io/, https://github.com/pnpm/pnpm/releases
- npm CLI 12.2.3 changelog (2026-11-11) — current npm behavior; accessed 2026-12-08: https://docs.npmjs.com/cli/v12/using-npm/changelog/
- The Cargo Book, *Specifying dependencies* and Cargo 1.100 changelog (2026-11-12) — caret default, `[patch]`, `min-publish-age`; accessed 2026-12-08: https://doc.rust-lang.org/cargo/reference/specifying-dependencies.html, https://doc.rust-lang.org/1.100.0/cargo/CHANGELOG.html
- Go, *Go Modules Reference* and Go 1.27.5 release notes (2026-12-04) — minimal version selection, `go.sum`, proxies; accessed 2026-12-08: https://go.dev/ref/mod, https://go.dev/doc/devel/release
- Apache Maven 3.10.2 (2026-11-18) and Gradle 9.9.3 (2026-11-27) release pages — resolution models and current versions; accessed 2026-12-08: https://maven.apache.org/download.cgi, https://gradle.org/releases

Version-dependent note: every command, flag and default in this skill must be checked against the installed manager. The exact per-ecosystem versions verified for these ecosystems are in the child skills' `references/sources.md`.

## Reference map

| File | Load when |
|---|---|
| [Resolution and lockfiles](references/resolution-and-lockfiles.md) | You need the resolver mental model, semver dialects, dependency-graph vocabulary, lockfile anatomy or a reproducibility checklist. |
| [Ecosystems](references/ecosystems.md) | You need the cross-ecosystem comparison table: lockfiles, resolution model, workspaces and audit commands for each manager. |
| [Supply chain and CI](references/supply-chain-and-ci.md) | You are hardening registry auth, integrity/provenance, install scripts or CI caching. |
| [Failure modes](references/failure-modes.md) | An install, resolution, workspace or integrity failure needs diagnosis and a safe fix. |
| [Sources and evidence](references/sources.md) | You need exact versions, URLs, dates and the verification record. |
