# Environment checks

These checks establish whether the current environment can run the project. They are read-only and produce evidence, not repairs. Never install, upgrade or switch a tool as part of a check.

## Check sequence

1. Declared requirements: manifest fields and tool-version files.
2. Installed runtime: a read-only version command for each runtime the project claims.
3. Package manager: the declared manager and version versus the one on `PATH`.
4. Lockfile: exactly one governing lockfile for the declared manager, and its format version.
5. Environment variables: names only, compared with an example file or deployment configuration.
6. Declared services: only those the user named or the project configuration declares.
7. Scripts: the build, test, lint and run commands named in the project's documentation or CI.
8. Platform: operating system, architecture, container base image and any native build prerequisites.

Stop at the first check that cannot be run safely. Report it as `unknown` or `blocked`, not as a pass.

## Runtimes

Use the command the ecosystem documents; never install a runtime to make the command work.

| Ecosystem | Read-only command |
|---|---|
| Node.js | `node --version` |
| Python | `python3 --version` |
| Go | `go version` |
| Rust | `rustc --version`; `cargo --version` |
| Java | `java -version` |
| .NET | `dotnet --version`; `dotnet --list-sdks` |
| Ruby | `ruby --version` |
| PHP | `php --version` |
| Elixir | `elixir --version` |
| Swift | `swift --version` |
| Dart / Flutter | `dart --version`; `flutter --version` |

Record the output verbatim. Compare the major and minor against the declared constraint, not against the latest release. If several runtimes are installed through a version manager, record which one is active and how it was selected, without changing the selection.

## Package manager

- Read the declared manager and version (`packageManager`, `engines`, `composer.json`, `Gemfile.lock`, `global.json`, wrapper files).
- Run the manager's version command: `pnpm --version`, `npm --version`, `yarn --version`, `bun --version`, `composer --version`, `bundle --version`, `uv --version`, `poetry --version`, `mvn --version`, `gradle --version`.
- A manager present on `PATH` but absent from the declaration is a finding. A declared manager that is absent is a blocked check; print the version the project expects, do not install it.
- Check the lockfile format against the manager version. A lockfile written by a newer major may not be readable by an older manager.

## Lockfile

```bash
git ls-files | grep -Ei '(^|/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|Cargo\.lock|poetry\.lock|uv\.lock|Pipfile\.lock|composer\.lock|Gemfile\.lock|go\.sum|packages\.lock\.json|pubspec\.lock)$'
```

- Exactly one lockfile should govern each install root for the declared manager.
- Zero lockfiles is a reproducibility finding, not necessarily a failure.
- More than one lockfile for the same root is a finding. Report which one the project actually uses and ask before deleting any.
- Nested lockfiles can be legitimate in a monorepo with separate install roots. Confirm against the workspace definition.
- Do not run an install or regenerate a lockfile to test compatibility.

## Environment variable names

Inspect names only. Never read, print, diff or copy a value file, and never dump the process environment.

```bash
# Names read by code (adapt the pattern to the language).
grep -RhoE 'process\.env\.[A-Za-z_][A-Za-z0-9_]*' src | sort -u

# Names documented in an example file, keys only.
grep -oE '^[A-Za-z_][A-Za-z0-9_]*=' .env.example | tr -d '=' | sort -u
```

Compare the two sets:

- Required by code but undocumented: finding.
- Documented but unused: possible stale documentation; mark as a question.
- Present in deployment configuration but not in the example: finding for local setup.
- Secret-looking name: record the name and purpose only; never the value.

For Python, search `os.environ`, `os.getenv` and the settings module. For Go, search `os.Getenv` and the configuration library. For JVM and .NET, read the configuration keys the project registers. Do not broaden the search into build output or dependency directories.

## Services

- Check only services the user named or the project configuration declares: database, cache, queue, object store, search, mail or external API.
- Record the declaration and the expected endpoint class, not credentials.
- A bounded reachability check is optional and must be read-only. Do not start, restart or migrate a service.
- If a service is absent, report `not running` and the command the project would use to start it; do not run it.
- Do not probe production. Use configuration evidence for deployed services.

## Scripts

- Confirm the project's documented `dev`, `build`, `test`, `lint` and `typecheck` commands exist in the manifest or task runner.
- A documented command with no matching script is a finding.
- Do not run the script to verify it; existence and wiring are enough for a discovery check. Running it is a separate, approved action.
- Note the package or workspace a script belongs to. A root command may not run the package the task touches.

## Platform and native prerequisites

- Record the operating system, architecture and container base image.
- Note native toolchains required by the dependency graph: compiler, Python headers, OpenSSL, database client libraries.
- Check whether the lockfile contains platform-specific optional dependencies. A lockfile generated on another platform may omit packages this platform needs.
- For containers, record the base image tag or digest and whether it is supported by the runtime vendor.

## Recording results

Use one row per check:

```markdown
| Check | Result | Evidence | Fix command (not run) |
|---|---|---|---|
| Node runtime | pass | `node --version` -> v22.14.0; `engines` >=20 | none |
| Package manager | fail | `packageManager` pnpm@10; `pnpm --version` -> 9.15.0 | `corepack prepare pnpm@10 --activate` |
| Lockfile | pass | `pnpm-lock.yaml` only, lockfileVersion 9.0 | none |
| Env names | warning | code reads `STRIPE_KEY`; absent from `.env.example` | document the name in the example file |
| Database | unknown | declared in compose; not running | start only with owner approval |
```

`Result` is `pass`, `fail`, `warning`, `unknown` or `blocked`. A fix command is a recommendation for the user; this skill does not run it.

## Failure handling

| Situation | Report |
|---|---|
| Runtime missing | `blocked`; state the declared requirement and the install command the user can choose |
| Runtime too old | `fail`; include observed and required versions |
| Manager mismatch | `fail`; include both versions and the lockfile implication |
| Multiple lockfiles | `warning` or `fail`; name the governing file and do not delete |
| Example file missing | `warning`; the code's required names are still recorded |
| Service not running | `unknown` or `fail` according to the project's startup contract |
| Command would mutate state | `blocked`; name the command and ask before running it |
| No access to the deployment environment | `unknown`; use configuration evidence and say so |

Never turn a blocked check into a pass because the project "usually works". Never claim a command ran when it did not.
