# Discovery method

Use this reference when the question is broad, when several manifests disagree, or when the project is polyglot. The goal is the smallest evidence set that proves the stack, versions, entrypoints and conventions.

## Evidence order

Read in this order and stop when the question is answered:

1. Root manifest and workspace definition.
2. Committed lockfile(s) and tool-version files.
3. Build, framework, test and deployment configuration.
4. Code entrypoints and package exports.
5. CI configuration, which shows the versions and commands that actually run.
6. Repository instruction files and prose documentation, which state intent but can be stale.
7. The local environment, via read-only version commands.

A lower item never overrides a higher one without an explicit conflict note. Documentation is the weakest evidence for behavior; CI is stronger than a local machine for what the project expects.

## Ecosystem manifest fields

| Ecosystem | Primary files | Fields that matter |
|---|---|---|
| JavaScript / TypeScript | `package.json`, `pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, `bun.lock`/`bun.lockb`, `tsconfig.json` | `name`, `packageManager`, `engines`, `workspaces`, `scripts`, `main`, `module`, `exports`, `bin`, dependency groups; lockfile format version |
| Python | `pyproject.toml`, `requirements*.txt`, `Pipfile`, `setup.cfg`, `uv.lock`, `poetry.lock`, `Pipfile.lock` | `requires-python`, build backend, dependency groups, optional extras, tool configuration, index or source settings |
| Go | `go.mod`, `go.sum`, `vendor/modules.txt` | `go` directive, `toolchain`, module path, `require`, `replace`, vendoring |
| Rust | `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`, `rust-toolchain` | `rust-version`, `edition`, workspace members, features, target configuration |
| JVM | `pom.xml`, `build.gradle`, `build.gradle.kts`, `gradle/wrapper/gradle-wrapper.properties`, `.java-version`, `.sdkmanrc` | Java or Kotlin release target, wrapper version, toolchains, parent POM, BOM imports |
| .NET | `*.csproj`, `*.fsproj`, `global.json`, `Directory.Build.props`, `packages.lock.json` | target framework moniker, SDK version and roll-forward, central package versions, runtime identifier |
| Ruby | `Gemfile`, `Gemfile.lock`, `.ruby-version`, `.tool-versions` | Ruby requirement, source, groups, platform pins, bundler version |
| PHP | `composer.json`, `composer.lock` | `require.php`, `config.platform`, autoload, scripts, allow-plugins, locked package versions |
| Elixir | `mix.exs`, `mix.lock`, `.tool-versions` | Elixir and Erlang requirements, releases, aliases, environment config |
| Swift | `Package.swift`, `Package.resolved`, `.swift-version` | tools version, platform minimums, resolved pins |
| Dart / Flutter | `pubspec.yaml`, `pubspec.lock` | `environment.sdk`, Flutter constraint, dependency overrides, locked versions |
| Containers | `Dockerfile`, `compose.yaml`/`docker-compose.yml`, `.dockerignore`, devcontainer files | base image digest or tag, build stages, target platform, exposed ports, declared services and volumes |
| Task runners | `Makefile`, `justfile`, `Taskfile.yml`, `mise.toml` | canonical build, test, lint and run targets, tool versions |

This table is a starting point, not a license to infer. Open the file and read the field. If a field is absent, record it as absent rather than assuming a default from another project.

## Workspaces and monorepos

- Read the workspace definition first: `workspaces` in `package.json`, `pnpm-workspace.yaml`, Cargo workspace members, Go workspace files, Gradle settings, Nx or Turborepo configuration, or a documented directory convention.
- The root lockfile usually governs the whole workspace. A nested lockfile means a separate install root unless the workspace configuration says otherwise.
- Identify shared packages, generated packages and vendored code. Do not report a generated package's stale manifest as the source of truth.
- For a polyglot repository, report one row per ecosystem and state which one the requested change touches. Do not collapse them into a single "stack".
- Record the package path when a command is package-local. A root script named `test` may run every package or none.

## Declared, installed, CI and production

Keep four columns even when they look identical:

| View | Evidence | Use it for |
|---|---|---|
| Declared | `engines`, `requires-python`, `rust-version`, `go` directive, `global.json`, tool-version files | Project intent and minimum support |
| Resolved | Lockfile package versions and lockfile format | What a reproducible install will produce |
| Installed | Read-only version commands on the current machine | Whether this machine can run the project now |
| CI | Workflow images, setup actions, matrix entries | What the project actually tests and ships |

A mismatch is a finding. For example, a declared minimum of Node 20, an `.nvmrc` of 18 and CI on 22 are three different claims; report all three and say which one governs the current task. Do not "fix" a version file during discovery.

## Entrypoints and commands

Trace from the manifest rather than from filenames:

- JavaScript: `scripts`, `bin`, `main`, `module`, `exports` and framework conventions such as route directories or server entry files.
- Python: console scripts, build backend entry points, ASGI/WSGI objects, task runner configuration.
- Go: `main` packages, `cmd/` layout, build tags and generated code.
- Rust: `[[bin]]`, workspace default members, feature-gated entrypoints.
- JVM: main classes, application plugins, framework bootstrap configuration.
- Containers and platforms: the command in the image, the compose service command, the platform's start command.

Then confirm the command exists. A script documented as `pnpm test` is unverified until the script is present in the manifest or workspace and the package manager is known. List background workers, scheduled jobs, CLI commands and migration commands separately from the web server; discovery that stops at the HTTP handler misses half the system.

## Environment contract

Record variable **names** and the service they configure. Sources include code references, configuration schemas, example files, deployment manifests and documentation.

- Compare the names the code reads with the names an example file documents.
- A name missing from the example file is a finding.
- A name present only in an example file may be obsolete; mark it as a question, not a requirement.
- Classify names by purpose: runtime, database, cache, queue, external API, feature flag, build-time public value.
- Never read a file whose purpose is to hold values, and never print an environment block to "check" it.

The companion reference covers safe commands and redaction.

## Conventions

Collect only conventions that change how a change should be made:

- Instruction and contribution files, including directory-scoped ones.
- Formatter, linter, type-check and editor configuration.
- Module layout, naming, test placement and fixture conventions.
- Generated files and the command that regenerates them.
- Branch, commit, review and release policy relevant to the task.
- Dependency policy: allowed registries, pinning, license checks and update cadence.

A convention stated in prose but contradicted by configuration is a conflict. Follow the enforced configuration for behavior and report the prose drift.

## Conflict resolution

When sources disagree, use this order for the relevant scope:

1. The manifest that governs the workspace or package being changed.
2. The committed lockfile for that install root.
3. CI configuration that actually runs.
4. Tool-version files and local configuration.
5. Prose documentation and comments.

State the conflict, the evidence for each side, the source you will follow and the consequence. If the conflict affects safety, cost or a public contract, ask before proceeding.

## Confidence labels

- **Verified** — read in a file, observed in a command output, or confirmed in CI.
- **Inferred** — a conclusion from several verified facts, with the reasoning stated.
- **Unknown** — no evidence, no access, or a command that could not be run safely.
- **Conflict** — two sources disagree; both are quoted.

Never present inferred or unknown material as verified. A brief with honest unknowns is more useful than a confident guess.

## Brief template

```markdown
# Project brief: <repository or package>

Checked: <YYYY-MM-DD> by <method>

## Stack
| Layer | Finding | Evidence | Confidence |
|---|---|---|---|
| Language / runtime | | | |
| Framework | | | |
| Package manager | | | |
| Data stores / queues | | | |
| Build and deploy | | | |

## Versions
| Component | Declared | Resolved | Installed | CI | Source |
|---|---|---|---|---|---|

## Commands
| Purpose | Command | Confirmed in | Notes |
|---|---|---|---|

## Environment contract
| Name | Purpose | Documented | Evidence |
|---|---|---|---|

## Conventions and constraints
- ...

## Conflicts and unknowns
| Item | Sources | Decision needed |
|---|---|---|

## Next action
...
```

Keep the brief short enough to read before a change. Link to raw evidence instead of pasting long files.

## Common traps

- Reading `package.json` but missing `pnpm-workspace.yaml`.
- Treating a lockfile as proof of the declared range rather than of resolved versions.
- Reporting the local machine's version as the project's requirement.
- Assuming a framework from a dependency name without checking how it is mounted.
- Missing generated code, migrations, workers or scheduled jobs.
- Listing environment variable names from a stale example file without checking code references.
- Running an install to "see what happens" during a read-only pass.
- Presenting a monorepo as a single application.
