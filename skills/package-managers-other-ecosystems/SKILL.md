---
name: package-managers-other-ecosystems
description: "Work with non-JavaScript dependency managers: pip, uv and Poetry for Python; Bundler; Cargo; Go modules; Composer; Maven and Gradle; NuGet. Read the real lockfile, compare resolution models, pin and verify installs, audit dependencies and configure CI caches. Use when a Python environment drifts, Gemfile.lock or composer.lock conflicts, Cargo.lock or go.sum disagrees, a Maven/Gradle/NuGet transitive version is surprising, or an install must be reproducible and cached in CI. Defers cross-ecosystem theory to package-managers."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: package-managers
  category: developer-tooling
  kind: capability
---

# Package managers for other ecosystems

Every ecosystem solves the same problem differently. Go picks the highest minimum; Maven picks the nearest; Cargo unifies compatible versions; NuGet and Gradle have their own conflict rules. The algorithm matters more than the command name.

## Purpose and activation

Use this skill to make a non-JavaScript install reproducible, explain a resolution difference, and change dependencies safely across Python, Ruby, Rust, Go, PHP, JVM and .NET projects.

Activate when:

- a Python virtualenv resolves differently from `requirements.txt`, `poetry.lock` or `uv.lock`;
- `Gemfile.lock` or `composer.lock` conflicts, or `bundle install`/`composer install` picks unexpected versions;
- `Cargo.lock` or `go.sum` disagrees, a `cargo update` changes more than expected, or a Go module path has a `/v2` suffix;
- a Maven/Gradle/NuGet transitive version is older or newer than declared, or a BOM/platform pins something silently;
- an install must be frozen, offline, hash-verified or cached in CI;
- an audit (`pip-audit`, `cargo audit`, `govulncheck`, `composer audit`, `dotnet list package --vulnerable`) needs triage.

Outcome: one authoritative lock state, a reviewed diff and a reproducible, cached install.

## When not to use

- **A JavaScript/TypeScript project.** Use `package-managers-javascript`.
- **Cross-ecosystem theory, lockfile review policy or general CI cache design.** Use `package-managers`.
- **Language or framework idioms.** Use `python`, `ruby`, `rust`, `go`, `php`, `java`, `kotlin` or `csharp`.
- **Version policy, upgrade cadence or CVE triage.** Use `software-engineering-dependency-management`; provenance and registry trust use `security-supply-chain`.
- **Secret leakage from a registry config.** Use `security-secrets` and rotate.
- **Publishing to a registry or deploying an artifact.** Use `devops-ci-cd`; this skill stops at a verified install.

## Project discovery

1. **Identify every manager.** Look for `pyproject.toml`, `requirements*.txt`, `poetry.lock`, `uv.lock`, `Pipfile.lock`, `Gemfile`, `Gemfile.lock`, `Cargo.toml`, `Cargo.lock`, `go.mod`, `go.sum`, `composer.json`, `composer.lock`, `pom.xml`, `build.gradle(.kts)`, `gradle.lockfile`, `*.csproj`, `Directory.Packages.props`, `packages.lock.json`, `NuGet.config`. A project may have several.
2. **Record the actual tool versions.** `python -V`, `pip -V`, `uv --version`, `poetry --version`, `ruby -v`, `bundle -v`, `cargo -V`, `go version`, `php -v`, `composer --version`, `mvn -v`, `./gradlew -v`, `dotnet --info`.
3. **Find the authoritative lock.** Identify what CI runs and whether the lockfile is committed. Cargo libraries often omit `Cargo.lock`; Go has no lockfile and relies on `go.mod` + `go.sum`.
4. **Registry and auth.** `pip.conf`/`uv.toml` indexes, `~/.gem/credentials`, `.cargo/config.toml` and `~/.cargo/credentials.toml`, `GOPROXY`/`GOSUMDB`/`GOPRIVATE`, `auth.json`, `~/.m2/settings.xml`, `gradle.properties`, `NuGet.config`. Never print a secret.
5. **Workspace/multi-module shape.** Cargo `[workspace]`, Go multi-module repos, Maven/Gradle multi-project builds, .NET solutions, Python workspaces (uv/Poetry).
6. **Platform constraints.** Python version and platform markers, Ruby/JDK/.NET SDK versions, target triples, OS-specific packages.
7. **CI command and cache.** The exact install command and what is cached; a cache that restores resolved trees can hide a stale lock.

## Workflow

1. **Reproduce with the pinned tool.** Use the version from the lockfile header, `.tool-versions`, `rust-toolchain.toml`, `global.json`, the Gradle wrapper or the Maven wrapper.

   ```bash
   uv sync --locked                 # Python (uv)
   poetry install --no-root         # Python (Poetry)
   pip install -r requirements.txt --require-hashes   # Python (pip)
   bundle install --frozen          # Ruby
   cargo build --locked             # Rust
   go build -mod=readonly ./...     # Go
   composer install --no-dev        # PHP
   mvn -B -ntp dependency:go-offline # Maven
   ./gradlew dependencies --write-locks   # Gradle (only if locking is enabled)
   dotnet restore --locked-mode     # .NET
   ```

2. **Read the resolution.** `uv tree`, `poetry show --tree`, `pipdeptree`, `bundle list`, `cargo tree -d`, `go mod graph`, `composer show --tree`, `mvn dependency:tree -Dverbose`, `./gradlew dependencyInsight --dependency <name> --configuration runtimeClasspath`, `dotnet list package --include-transitive`.
3. **Classify the cause.** Range conflict, duplicate major, platform marker, yanked or missing version, registry mirror drift, BOM/constraint pin, workspace shadowing, or a lockfile from another tool major.
4. **Choose the smallest intervention.**

   | Cause | Prefer | Avoid |
   |---|---|---|
   | Transitive conflict | align the direct requirement | hand-editing the lockfile |
   | Duplicate major (JVM/.NET) | `dependencyManagement`/platform/BOM or a constraint | excluding blindly until it compiles |
   | Python marker mismatch | fix the marker or Python floor | installing an incompatible wheel |
   | Go version too old | `go get module@version` | editing `go.sum` by hand |
   | Cargo multi-version | `cargo update -p crate` or `[patch]` | deleting `Cargo.lock` |
   | Yanked package | upgrade to a supported version | forcing the yanked artifact |
   | Gradle dynamic version | dependency locking or a constraint | relying on `latest.release` |

5. **Re-resolve one dependency.** `uv lock --upgrade-package <pkg>`, `poetry update <pkg>`, `bundle update <gem>`, `cargo update -p <crate>`, `go get <module>@<version>`, `composer update <vendor/pkg>`, `mvn versions:use-latest-releases` (review output), `./gradlew dependencyUpdates` (plugin), `dotnet add package <id> --version <v>`.
6. **Verify.** Reinstall frozen/locked/offline where supported and confirm the lockfile does not change; run build and tests.
7. **Report.** Tool versions, commands, before/after versions, cache used, and untested platforms.

## Correctness, security and operations

**Correctness**

- **Python.** pip follows PEP 440 (`==`, `~=`, `!=`, markers) and may backtrack to older versions; uv writes a universal `uv.lock` and is fast because it resolves once; Poetry locks groups and markers. Compare the lock, not only `pyproject.toml`.
- **Ruby.** Bundler resolves the whole `Gemfile` and records `Gemfile.lock`; `bundle install` honors it, `bundle update` rewrites it. Platform-specific gems appear under the lock's platform sections.
- **Rust.** Cargo unifies semver-compatible versions and allows several major versions at once; a bare `1.2.3` is caret. `Cargo.lock` is committed for binaries and usually not for libraries.
- **Go.** Minimal version selection chooses the maximum of the minimum versions, so an old `go.mod` can still build a newer transitive; `/v2` is part of the module path; `go.sum` records content hashes, not a resolved tree.
- **PHP.** Composer resolves `composer.json`, writes `composer.lock`, and `composer install` uses it; `config.platform` can simulate another PHP version.
- **JVM.** Maven uses nearest-definition wins plus `dependencyManagement`; Gradle resolves conflicts differently (usually highest) and supports constraints, platforms and optional locking. Neither has a native lockfile by default.
- **.NET.** NuGet uses `PackageReference` ranges with bracket notation, supports central package management and an optional `packages.lock.json`; a direct reference can override a transitive one.

**Security**

- Review lockfile diffs: integrity hashes, sources and new packages are supply-chain changes.
- Prefer hash-checked installs where supported (`pip --require-hashes`, `bundle lock --add-checksums`, Cargo's checksummed registry, Go's checksum database, NuGet signed packages, Maven/Gradle checksum and signature verification).
- Keep credentials in `settings.xml`/`NuGet.config`/env vars with least privilege. Never disable TLS or checksum verification to force an install.
- Build scripts and plugins execute code: Composer `scripts`, Gradle build scripts, Maven plugins, `setup.py`, `build.rs`. Review or disable where the project permits.
- Watch dependency confusion: private feeds/indices must be scoped and ordered before public ones. Respect `GOPRIVATE` for private modules.

**Operations**

- Cache packages, not resolved trees. Key on the lockfile hash and tool version.
- Maven and Gradle builds are plugin graphs; pin plugin versions and use wrappers.
- A cold-cache install is the honest reproducibility test.

## Failure modes and recovery

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| Python resolves a different version than the lock | `pip install` re-resolved instead of syncing | use `uv sync --locked`/`poetry install`; check the interpreter |
| `ResolutionImpossible` (Poetry/pip) | incompatible markers or ranges | pin the conflicting direct dependency; inspect the tree |
| `bundle install` changed `Gemfile.lock` | loose Gemfile ranges or Bundler version | use `--frozen`; pin Bundler; review the diff |
| Cargo updated many crates | `cargo update` without `-p` | revert the lock and update one crate |
| Go build wants to change `go.mod` | missing requirement or `-mod=mod` | `go mod tidy` on the branch, commit both files |
| `checksum mismatch` (Go) | proxy or cache corruption | clear the module cache, verify `GOSUMDB`, investigate before `GONOSUMCHECK` |
| Maven picks an old transitive | nearest-wins | add `dependencyManagement`; run `dependency:tree -Dverbose` |
| Gradle resolves a surprise version | highest-version conflict strategy | constraint/platform or locking; use `dependencyInsight` |
| NuGet restore changes versions | no lock file or floating range | enable lock file and `--locked-mode`; pin centrally |

If an install cannot be verified, report the exact tool versions, command, error and unknown. Never claim an audit or a locked install passed without running it.

## Verification and completion criteria

- Locked/frozen/offline install succeeds from a clean cache and leaves the lock state unchanged.
- The graph shows the intended versions; unintended duplicates are explained.
- The lockfile diff is limited to intended changes with reviewed integrity hashes and sources.
- Hash/signature verification is on where supported, or its absence is stated.
- Audit was run and triaged, or reported as not run.
- CI cache restores packages only and is keyed on the lockfile.
- Supported platforms and language/SDK versions are tested or declared untested.

Complete when install is reproducible, the diff is explainable, and remaining risk is written down.

## Related first-party skills

- `package-managers` (ready) — the cross-ecosystem model.
- `package-managers-javascript` (ready) — when the repository also has a JS toolchain.
- `software-engineering-dependency-management` (ready) and `security-supply-chain` (ready) — policy, triage and provenance.
- `python`, `ruby`, `rust`, `go`, `php`, `java`, `kotlin`, `csharp` (all ready) — language and build context; load only the detected stack.
- `devops-ci-cd` (ready) — pipeline and cache wiring.

## External recommendations

None. No `catalog/external-skills.yaml` entry applies to these package managers; use official documentation.

## Sources

- pip 26.3 (2026-11-02), uv 0.13.13 (2026-12-04), Poetry 2.5.2 (2026-11-21) — official docs and changelogs; accessed 2026-12-08: https://pip.pypa.io/, https://docs.astral.sh/uv/, https://python-poetry.org/
- Bundler/RubyGems 4.1.1 (2026-11-25) — Bundler docs and RubyGems blog; accessed 2026-12-08: https://bundler.io/, https://blog.rubygems.org/
- Cargo 1.100 / Rust 1.100.1 (2026-11-27) — *The Cargo Book* and changelog; accessed 2026-12-08: https://doc.rust-lang.org/cargo/, https://blog.rust-lang.org/
- Go 1.27.5 (2026-12-04) — *Go Modules Reference* and release history; accessed 2026-12-08: https://go.dev/ref/mod, https://go.dev/doc/devel/release
- Composer 2.11.3 (2026-11-24) — docs and changelog; accessed 2026-12-08: https://getcomposer.org/, https://getcomposer.org/changelog/2.11.3
- Apache Maven 3.10.2 (2026-11-18), Gradle 9.9.3 (2026-11-27), NuGet 8.0.0 (NuGet.CommandLine, 2026-11-10) — official release pages; accessed 2026-12-08: https://maven.apache.org/download.cgi, https://gradle.org/releases, https://www.nuget.org/, https://learn.microsoft.com/nuget/

Version-dependent note: resolution rules, lockfile formats and flags change across majors. Confirm against the installed tool; exact versions are recorded in `references/sources.md`.

## Reference map

| File | Load when |
|---|---|
| [Ecosystems](references/ecosystems.md) | You need lockfile names, install/update/verify commands and audit tools per ecosystem. |
| [Resolution differences](references/resolution-differences.md) | You need to compare resolution algorithms (MVS, nearest-wins, unification, backtracking) and predict which version wins. |
| [CI caching](references/ci-caching.md) | You are configuring cache paths, keys and restore behavior for CI. |
| [Failure modes](references/failure-modes.md) | A concrete install or resolution error needs diagnosis. |
| [Sources and evidence](references/sources.md) | You need exact versions, URLs and dates. |
