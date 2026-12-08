# Ecosystems

Per-manager files, commands and audit tools. Versions checked 2026-12-08; confirm against the installed tool.

## Python

### pip (26.3)

- Manifest: `pyproject.toml` (`[project] dependencies`), `requirements.txt`, `constraints.txt`.
- No native lockfile. Reproducibility comes from fully pinned requirements plus hashes.
- Commands: `python -m venv .venv`, `pip install -r requirements.txt`, `pip install --require-hashes -r requirements.txt`, `pip freeze`, `pip check`, `pipdeptree`.
- Range syntax is PEP 440 (`==`, `~=`, `!=`, `>=`, markers).

### uv (0.13.13)

- Manifest: `pyproject.toml`; lock: `uv.lock` (universal across platforms/Python versions).
- Commands: `uv sync`, `uv sync --locked`, `uv sync --frozen`, `uv add <pkg>`, `uv lock --upgrade-package <pkg>`, `uv tree`, `uv export`.
- Workspaces and `override-dependencies`/`constraint-dependencies` are supported.

### Poetry (2.5.2)

- Manifest: `pyproject.toml` (`[tool.poetry]` or `[project]`); lock: `poetry.lock`.
- Commands: `poetry install --no-root`, `poetry add <pkg>`, `poetry update <pkg>`, `poetry show --tree`, `poetry export` (via the export plugin in Poetry 2.x).
- Groups (`main`, `dev`, custom) and markers are recorded in the lock.

## Ruby

### Bundler (4.1.1)

- Manifest: `Gemfile`; lock: `Gemfile.lock`.
- Commands: `bundle install`, `bundle install --frozen` (or `--deployment`), `bundle update <gem>`, `bundle exec <cmd>`, `bundle list`, `bundle lock --add-checksums`, `bundle config set --local path vendor/bundle`.
- Platforms are recorded in the lock; `bundle lock --add-platform` adds them.

## Rust

### Cargo (Rust 1.100.1, cargo 0.101.0)

- Manifest: `Cargo.toml`; lock: `Cargo.lock`.
- Commands: `cargo build --locked`, `cargo update -p <crate> --precise <ver>`, `cargo tree -d`, `cargo metadata`.
- Workspace: `[workspace]` in the root manifest. Patch: `[patch.<registry>]`.
- `cargo audit` (RustSec) and `cargo deny` are separate tools.

## Go

### go command (1.27.5)

- Manifest: `go.mod`; hashes: `go.sum`.
- Commands: `go build -mod=readonly ./...`, `go get <module>@<version>`, `go mod tidy`, `go mod verify`, `go mod graph`, `go list -m all`.
- Env: `GOPROXY`, `GOSUMDB`, `GOPRIVATE`, `GONOSUMDB`, `GONOPROXY`, `GOFLAGS`.
- Major version 2+ is a path suffix (`example.com/mod/v2`).
- `govulncheck` is the official vulnerability tool.

## PHP

### Composer (2.11.3)

- Manifest: `composer.json`; lock: `composer.lock`.
- Commands: `composer install`, `composer install --no-dev`, `composer update <vendor/pkg>`, `composer show --tree`, `composer validate`, `composer audit`, `composer outdated`.
- `config.platform` simulates a PHP version; `config.platform-check` controls enforcement.

## JVM

### Maven (3.10.2; 4.0.0-rc-7 preview)

- Manifest: `pom.xml`. No native lockfile.
- Commands: `mvn -B -ntp verify`, `mvn dependency:tree -Dverbose`, `mvn dependency:analyze`, `mvn -o` (offline), `mvn versions:display-dependency-updates`.
- `dependencyManagement` controls transitive versions; the enforcer plugin can ban ranges and duplicates.
- Reproducibility aids: pin plugin versions, use a mirror, `maven.build.timestamp` for reproducible builds.

### Gradle (9.9.3; 8.14.8 maintenance)

- Manifest: `build.gradle(.kts)`, `settings.gradle(.kts)`, `gradle/libs.versions.toml` (version catalog), `gradle/wrapper/gradle-wrapper.properties`.
- Commands: `./gradlew dependencies`, `./gradlew dependencyInsight --dependency <name> --configuration runtimeClasspath`, `./gradlew build --write-locks` (when locking is enabled), `./gradlew dependencyVerification` (with verification metadata), `./gradlew --offline`.
- Locking: `dependencyLocking { lockAllConfigurations() }` writes `gradle.lockfile`.
- Conflict strategy is configurable; the default picks the highest version.

## .NET

### NuGet (NuGet.CommandLine 8.0.0; SDK-bundled version may differ)

- Manifest: `*.csproj`/`*.fsproj` (`PackageReference`), `Directory.Packages.props` (central package management), `NuGet.config`.
- Lock: `packages.lock.json` (opt-in via `RestorePackagesWithLockFile`).
- Commands: `dotnet restore`, `dotnet restore --locked-mode`, `dotnet list package --include-transitive`, `dotnet list package --vulnerable --include-transitive`, `dotnet nuget locals all --clear`.
- Range syntax uses brackets: `[1.0.0]` exact, `[1.0,2.0)` range, `1.*` floating.
