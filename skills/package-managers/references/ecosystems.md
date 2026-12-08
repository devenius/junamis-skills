# Ecosystems at a glance

One row per manager, with the file that records the decision and the command that reproduces it. Versions were checked on 2026-12-08; always confirm against the installed tool.

| Ecosystem | Manager | Lock state | Frozen/verify command | Graph command |
|---|---|---|---|---|
| Node | npm | `package-lock.json`, `npm-shrinkwrap.json` | `npm ci` | `npm ls` |
| Node | pnpm | `pnpm-lock.yaml` | `pnpm install --frozen-lockfile` | `pnpm why` |
| Node | Yarn Berry | `yarn.lock` (YAML) | `yarn install --immutable` | `yarn why` |
| Node | Yarn Classic | `yarn.lock` | `yarn install --frozen-lockfile` | `yarn why` |
| Node | Bun | `bun.lock` (text); legacy `bun.lockb` | `bun install --frozen-lockfile` | `bun pm ls` |
| Python | pip | `requirements.txt` (pins) / `constraints.txt` | `pip install -r requirements.txt --require-hashes` | `pipdeptree` |
| Python | uv | `uv.lock` | `uv sync --locked` | `uv tree` |
| Python | Poetry | `poetry.lock` | `poetry install --no-root` | `poetry show --tree` |
| Ruby | Bundler | `Gemfile.lock` | `bundle install --frozen` | `bundle list` |
| Rust | Cargo | `Cargo.lock` | `cargo build --locked` | `cargo tree -d` |
| Go | go command | `go.mod` + `go.sum` | `go build -mod=readonly ./...` | `go mod graph` |
| PHP | Composer | `composer.lock` | `composer install` | `composer show --tree` |
| JVM | Maven | none by default (`dependencyManagement`) | `mvn -B -ntp verify` | `mvn dependency:tree -Dverbose` |
| JVM | Gradle | optional `gradle.lockfile` | `./gradlew build --write-locks` (only with locking) | `./gradlew dependencyInsight` |
| .NET | NuGet | `packages.lock.json` (opt-in) | `dotnet restore --locked-mode` | `dotnet list package --include-transitive` |

## Notes per ecosystem

### Python

- pip installs into the active environment; isolation comes from `venv`/`virtualenv`. `--require-hashes` needs every requirement pinned with a hash.
- uv maintains a universal lockfile across platforms and Python versions, supports workspaces and `override-dependencies`/`constraint-dependencies`.
- Poetry groups dependencies (`main`, `dev`, custom groups) and records markers in `poetry.lock`; use `poetry install --no-root` in CI.

### Ruby

- Bundler is a default gem; `bundle exec` runs in the locked set. `--deployment`/`--frozen` forbids lock changes. Bundler 4 records checksums for content-addressed rows (`bundle lock --add-checksums`).

### Rust

- `Cargo.lock` is committed for binaries and applications; library authors usually leave it out so consumers resolve their own.
- `cargo update -p crate --precise <version>` is the surgical update. `[patch]` replaces a source for the whole workspace.
- Rust 1.100 stabilized `registry.global-min-publish-age`, a dependency cooldown.

### Go

- Modules are content-addressed and immutable. `go mod tidy` reconciles `go.mod`/`go.sum`.
- `GOPROXY` controls the proxy, `GOSUMDB` the checksum database, `GOPRIVATE` exempts private modules from both.
- `go.sum` contains hashes of module content and `go.mod` files, not a selected tree.

### PHP

- Composer reads `composer.json`, resolves into `composer.lock`, and `composer install` installs exactly that. `composer update` is the only command that should rewrite the lock.
- `config.platform` pins a simulated PHP version so CI and production resolve the same dependencies.

### JVM

- Maven has no lockfile; reproducibility comes from exact versions, `dependencyManagement`, the enforcer plugin and a pinned repository mirror.
- Gradle can enable dependency locking per configuration and writes `gradle.lockfile` (or `dependencies.lock`). The wrapper pins Gradle itself.
- Both download plugins as dependencies; pin plugin versions too.

### .NET

- `PackageReference` is the modern form; `packages.config` is legacy.
- Central package management puts versions in `Directory.Packages.props`.
- `packages.lock.json` is enabled with `RestorePackagesWithLockFile` and enforced with `RestoreLockedMode`/`--locked-mode`.

## Audit tooling

| Ecosystem | Built-in | Third-party |
|---|---|---|
| Node | `npm audit`, `pnpm audit`, `yarn npm audit`, `bun audit` | osv-scanner |
| Python | `pip check` | `pip-audit`, `uv`/`poetry` show commands |
| Ruby | `bundle check` | `bundler-audit` |
| Rust | `cargo tree` | `cargo audit`, `cargo deny` |
| Go | `go list -m all` | `govulncheck` |
| PHP | `composer audit` | osv-scanner |
| JVM | `mvn dependency:tree` | OWASP dependency-check, Gradle `dependencyCheckAnalyze` |
| .NET | `dotnet list package --vulnerable` | osv-scanner |

An audit reports advisories for the versions you resolved; it does not prove the build is safe. Pair it with lockfile review and install-script policy.
