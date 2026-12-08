# Manifests and lockfiles

The manifest declares intent; the lockfile records one resolution; the CI file records what actually runs. Read all three, and keep them separate.

## Node.js / TypeScript

| File | Fields that matter |
|---|---|
| `package.json` | `name`, `version`, `private`, `type` (module/commonjs), `engines` (node, npm, pnpm...), `devEngines`, `packageManager` (manager plus version, sometimes a hash), `workspaces`, `scripts`, `main`/`module`/`exports`/`bin`, dependency groups, `overrides`/`resolutions` |
| `pnpm-workspace.yaml` | `packages`, catalogs, pnpm settings; pnpm reads the workspace here, not from `package.json` `workspaces` |
| `pnpm-lock.yaml` | `lockfileVersion`, importer entries per workspace, resolved packages, patched dependencies |
| `package-lock.json` | `lockfileVersion` (1 legacy, 2/3 modern), root `packages[""]`, resolved tree |
| `yarn.lock` | Yarn classic (v1) or Berry; the format differs by major |
| `.npmrc` | Registry and install policy. May contain auth tokens: read names only, never values |
| `.nvmrc`, `.node-version` | Node version for nvm/fnm/asdf-style tools |
| `bun.lockb` / `bun.lock` | Bun lockfile |

Rules:

- `engines` is often advisory unless the project enables strict engine checking. A declaration is not an enforcement.
- `packageManager` names the manager the project intends; a different lockfile is a conflict.
- More than one of `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock` and `bun.lock*` means the project has no single answer. Report all of them and the one CI uses.
- `workspaces` in `package.json` and `packages` in `pnpm-workspace.yaml` can disagree. pnpm warns and reads only `pnpm-workspace.yaml`.
- Never read `.npmrc` auth values or `_authToken` lines.

## Python

| File | Fields that matter |
|---|---|
| `pyproject.toml` | `[build-system]` backend, `[project]` name/version/`requires-python`/dependencies/optional-dependencies/scripts/entry-points, `[dependency-groups]`, `[tool.uv]`, `[tool.poetry]` (Pre-2.0 style) |
| `uv.lock` | `version` (lockfile schema), `revision`, resolved packages; universal, cross-platform |
| `poetry.lock` | Lock format version, content hash, resolved packages |
| `requirements*.txt` / `requirements*.in` | Pinned or ranged dependencies; often an export, not the source of truth |
| `.python-version` | Interpreter selected by uv/pyenv/mise |
| `Pipfile` / `Pipfile.lock` | Pipenv |
| `setup.py`, `setup.cfg` | Legacy metadata; may still hold entry points |

Rules:

- Poetry before 2.0 used `[tool.poetry]`; 2.0 also supports `[project]`. Read which one the project uses.
- `requires-python` is a range for consumers, not the version CI tests. Record both.
- A committed `uv.lock` plus a `requirements.txt` may be an export. Do not assume the txt governs.
- `poetry check --lock` verifies lock freshness read-only; only run it if Poetry is already installed.

## Go

| File | Fields that matter |
|---|---|
| `go.mod` | `module`, `go` directive, `toolchain`, `require`, `replace`, `exclude` |
| `go.sum` | Cryptographic hashes of module content and `go.mod` files |
| `go.work` / `go.work.sum` | Multi-module workspace |

Rules:

- The `go` directive is a minimum language version, not a maximum.
- `toolchain` can select a newer toolchain than `go`.
- `replace` can point at a local path; the graph then differs from the published one.
- `go.sum` is integrity data, not a list of direct dependencies.
- `go list -m all` is read-only and useful when the toolchain already exists.

## Rust

| File | Fields that matter |
|---|---|
| `Cargo.toml` | `[package]` name/version/`edition`/`rust-version`, `[workspace]` members and `workspace.dependencies`, `[dependencies]`, `[[bin]]`, `[lib]`, `[profile.*]` |
| `Cargo.lock` | Exact resolved versions for a workspace |
| `rust-toolchain.toml` / `rust-toolchain` | Channel and components |
| `.cargo/config.toml` | Registry, target and build configuration |

Rules:

- `rust-version` is the minimum supported Rust version, not the installed one.
- A virtual manifest has `[workspace]` but no `[package]`.
- `cargo metadata --no-deps` is read-only and lists workspace members; only run it if Cargo exists.

## Java / Kotlin / .NET / others

| Ecosystem | Manifest | Tooling |
|---|---|---|
| Java (Maven) | `pom.xml` | `mvn` wrapper (`mvnw`) |
| Java/Kotlin (Gradle) | `build.gradle(.kts)`, `settings.gradle(.kts)`, `gradle/libs.versions.toml` | `gradlew` |
| .NET | `*.csproj`, `*.sln`, `Directory.Build.props`, `Directory.Packages.props` | `dotnet` |
| Ruby | `Gemfile`, `Gemfile.lock`, `.ruby-version` | Bundler |
| PHP | `composer.json`, `composer.lock` | Composer |
| Elixir | `mix.exs`, `mix.lock`, `.tool-versions` | Mix |
| Containers | `Dockerfile`, `compose.yaml`/`docker-compose.yml` | Docker/BuildKit |

For each, read the declared version constraints and the lockfile header, and name the wrapper version if a wrapper is committed.

## Lockfile ownership

For every workspace, answer:

1. Which manifest is authoritative?
2. Which package manager does `packageManager`, CI or the lockfile imply?
3. Which lockfile would that manager read?
4. Are there other lockfiles? Where?
5. Is the lockfile current with the manifest? Do not regenerate to find out; compare the manifest's declared ranges to the resolved versions and look for an explicit freshness check.

## Environment files

- Read `.env.example`, `.env.sample` or `*.env.template` for **names** only.
- Never open `.env`, `.env.local`, `.env.production` or any file whose purpose is to hold values.
- Framework config may reference variable names; record the names, not the values.
