# Resolution and lockfiles

## The three states

| Layer | What it says | Where it lives |
|---|---|---|
| Manifest | what versions are allowed | `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Gemfile`, `composer.json`, `pom.xml`, `build.gradle`, `*.csproj` |
| Lock state | what the resolver chose, with integrity | `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `poetry.lock`, `uv.lock`, `Pipfile.lock`, `Gemfile.lock`, `Cargo.lock`, `go.sum`, `composer.lock`, `gradle.lockfile`, `packages.lock.json` |
| Installed tree | what is on disk and importable | `node_modules`, `.venv`, `vendor`, `target`, module cache, `~/.m2`, `~/.gradle`, `~/.nuget` |

Always identify which layer changed. A diff in the installed tree with no lock change means the installer was not frozen. A lock change with no manifest change means the resolver or registry metadata moved.

## Range semantics are not universal

- **node-semver (npm, pnpm, Yarn, Bun).** `^1.2.3` allows changes that do not modify the left-most non-zero element; upper bounds carry a `-0` so the next major's prereleases are excluded; prereleases match only when the range names a prerelease on the same major.minor.patch.
- **Cargo.** A bare `1.2.3` is `^1.2.3`. The 0.x rule tightens the caret: `0.2.3` allows `0.2.x` but not `0.3.0`, and `0.0.3` is effectively exact. `~` allows patch-level changes.
- **Go modules.** Versions are exact and immutable; `go.mod` lists minimum requirements and resolution uses minimal version selection. A module at major 2+ uses a `/v2` path suffix. `go.sum` holds content hashes.
- **Python (PEP 440).** `==`, `~=`, `!=`, `>=`, markers (`python_version`, `sys_platform`). Poetry adds caret and tilde too.
- **RubyGems.** Pessimistic operator `~>`: `~> 1.2` allows `1.x`, `~> 1.2.3` allows `1.2.x`.
- **Composer.** Caret and tilde, plus stability flags (`@dev`, `@beta`) and `config.platform`.
- **Maven.** Exact versions, ranges `[1.0,2.0)`, and `LATEST`/`RELEASE`; avoid the dynamic ones.
- **Gradle.** Exact, dynamic (`1.+`, `latest.release`), rich versions (`[1.0,2.0)`), plus constraints and platforms.
- **NuGet.** Exact or bracket ranges `[1.0,2.0)`, floating `1.*`, and central package management.

When translating between ecosystems, do not assume `^` means the same thing. Read the actual comparator.

## Dependency-graph vocabulary

- **Direct** vs **transitive**: declared vs pulled in.
- **dev**: needed to build/test, not to run.
- **optional**: installed only when the consumer wants it or the platform matches.
- **peer**: provided by the host; the plugin declares a contract.
- **Diamond**: one package required through two paths. The resolver must pick one (or several).
- **Dedupe**: collapse compatible copies to one.
- **Singleton**: a package where two copies break identity (React, a database driver, a native addon).
- **Phantom**: importable only because a parent hoisted it, never declared.
- **Platform package**: selected by `os`/`cpu`/target triple (native binaries).

## Why resolutions differ

1. **Different algorithms.** Go MVS takes the highest minimum. Maven takes the nearest definition. Gradle usually takes the highest. Cargo unifies semver-compatible versions. NuGet lets a direct reference win. pip and Poetry backtrack.
2. **Different metadata.** A mirror, a yanked release, a mutable tag or a stale index changes the candidate set.
3. **Different tool versions.** A lockfile written by another major may be migrated or ignored.
4. **Different environment.** Python markers, OS/arch, JDK version and target framework change what is applicable.

## Lockfile review checklist

- Every changed package is intended; no unexpected new registry host.
- Integrity/checksum fields changed only for packages that changed.
- No package moved from a private scope to the public registry (dependency confusion).
- No new install script or build plugin without a reason.
- The lockfile's format version matches the tool that will run in CI.
- The diff is reproducible: regenerate it once and confirm it is stable.

## Reproducibility checklist

1. Pin the manager version (manifest field, wrapper, toolchain file or CI image).
2. Commit the authoritative lockfile.
3. Install with the frozen/immutable/locked flag.
4. Clear or ignore the resolved-tree cache for the verification run.
5. Confirm the lockfile is byte-identical after install.
6. Run the build and tests, not only install.
7. Record OS/arch, runtime version and what was not tested.

## Reading a lockfile diff

```bash
git diff --stat -- '*lock*' '*sum*'
git diff -- package-lock.json pnpm-lock.yaml yarn.lock bun.lock
git diff -- Cargo.lock go.sum composer.lock Gemfile.lock poetry.lock uv.lock
```

For large diffs, filter for version lines, integrity lines and source URLs rather than reading every entry:

```bash
grep -E '^\+.*(resolved|integrity|version|source)' <(git diff -- package-lock.json)
```

Always pair this with the manager's own graph command (`npm ls`, `cargo tree -d`, `mvn dependency:tree`, `go mod graph`) so the diff is interpreted, not guessed.
