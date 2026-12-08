---
name: cli-development-configuration
description: "Design and review how a command-line tool resolves configuration: config files and search paths, environment-variable mapping, explicit precedence, profiles and overlays, schema validation with safe defaults, and the boundary between configuration and secrets. Use when the same setting is read from several sources, a profile behaves unexpectedly, an invalid value is silently defaulted, or a credential is stored in a config file."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cli-development
  category: developer-tooling
  kind: capability
---

# CLI configuration

## Purpose and activation

This capability owns the path from "a value exists somewhere" to "the tool uses this effective value": which files are read, which environment variables map to which keys, which source wins, how profiles overlay a base, how invalid input is reported, and where the secret boundary sits.

Activate it when:

- A CLI reads configuration from a file, environment variables, flags or a profile and the order is unclear.
- Two environments resolve the same key differently, or a user cannot tell why a value was chosen.
- A new config key, file format, search path or environment variable must be added.
- A profile, overlay or per-project config file exists or is being designed.
- An invalid or unknown value is silently ignored or replaced by a default.
- A credential, token or password is stored in a config file, committed to a repository or passed through the environment.
- A config schema needs versioning, deprecation or migration.

The outcome is one documented resolution order, a validated schema, safe defaults, a clear secret boundary, and a test matrix that proves the winner at each layer. This capability is read-only by default: the user edits files, rotates credentials and changes environment configuration; never claim a migration, rotation or deployment ran.

## When not to use

- **Command, flag, help, output or exit-code design.** Use `cli-development-interface`; this capability consumes parsed flags but does not design them.
- **Logging, cancellation, idempotency, update checks or telemetry.** Use `cli-development-operations`.
- **Packaging, installers, completions, signing or upgrades.** Use `cli-development-distribution`.
- **Server or application runtime configuration.** Use `backend-configuration`; this capability is about a CLI's own settings.
- **Credential storage, rotation and redaction.** Use `security-secrets`; this capability defines the boundary and hands off the lifecycle.
- **CI/CD environment and deployment configuration.** Use `devops-environments` or `devops-ci-cd`.
- **A broad CLI redesign.** Start with `cli-development` and select one capability.

## Project discovery

Record the actual sources and the actual winner. Do not print secret values.

| Area | Evidence to collect |
|---|---|
| Sources | CLI flags, env vars, project file, user file, system file, profile, built-in default |
| File format | JSON, JSONC, TOML, YAML, INI or JavaScript; parser and version |
| Search paths | Working directory, project root, home directory, XDG or platform directories, explicit `--config` |
| Naming | File name, key naming style, environment prefix, case sensitivity, list separator |
| Precedence | Documented order, merge versus replace, profile interaction, empty-value handling |
| Schema | Types, required keys, enums, ranges, unknown-key policy, defaults, deprecations |
| Profiles | Base plus overlay, selection mechanism, nesting, inheritance, secret exclusions |
| Secrets | Which keys are secret, where they come from, whether they can appear in a file or env var |
| Diagnostics | Error format, source attribution, redaction, whether a resolved view exists |
| Verification | Existing tests, fixtures, sample configs, CI environments and acceptance criteria |

Useful read-only checks:

```bash
node -p "JSON.stringify({type:require('./package.json').type,deps:require('./package.json').dependencies},null,2)"
find . -maxdepth 3 -iname '*config*' -not -path '*/node_modules/*'
env | cut -d= -f1 | grep -i '^<PREFIX>_' | sort
./bin/<cli> --help
```

List environment variable names, never their values. If the tool has a documented resolved-config command, use it only after confirming it redacts secrets.

## Workflow

1. **Inventory the sources.** For each key, list every place it can be set, who sets it, and whether it is required. Mark secrets separately.
2. **Write the precedence contract.** State the order and the merge rule. A practical baseline is CLI flag, then environment, then project config, then user config, then built-in default, but confirm the project's actual order before changing it.
3. **Choose the file model.** Use a project file for shared, reviewable settings and a user file for personal defaults. Respect platform locations such as XDG on Linux; do not scatter files in the working directory.
4. **Define the schema.** Give each key a type, default, allowed values and required status. Decide whether unknown keys are an error, a warning or preserved. Reject wrong types rather than coercing silently.
5. **Map environment variables.** Use a stable prefix and case convention. Define how booleans, numbers, empty strings and lists are parsed and how a list is separated.
6. **Design profiles.** A profile is a named overlay on the base, selected explicitly. State whether maps merge or replace and whether lists append or replace. Do not let a profile hide a secret source.
7. **Draw the secret boundary.** Configuration may name a secret reference; it must not contain the secret value. Read credentials from a secret manager, OS keychain, protected file or stdin, and defer lifecycle to `security-secrets`.
8. **Make resolution observable.** Provide a resolved view or a diagnostic that shows the winning value and its source, with secrets redacted. Do not require users to guess.
9. **Test the matrix.** For each layer, set a conflicting value and assert the winner. Test absent, empty, invalid, unknown and deprecated keys.
10. **Report.** State the order, schema, profile semantics, secret boundary, commands run and any source or platform not exercised.

### Precedence baseline

| Layer | Typical use | Rule |
|---|---|---|
| CLI flag | One invocation | Highest; never silently overridden |
| Environment | CI, containers, per-shell override | Above files; empty string needs an explicit meaning |
| Project config | Shared, committed settings | Above user config; reviewable in the repository |
| User config | Personal defaults | Below project config; never committed |
| Built-in default | Works with no configuration | Lowest; documented and safe |

This is a recommended model, not a framework default. Some tools intentionally put environment above flags or merge lists differently. Write down the chosen order and test it.

### Validation decisions

| Decision | Choose when | Trade-off |
|---|---|---|
| Strict unknown keys | Config is a contract and typos are costly | Breaks forward compatibility with newer files |
| Warn on unknown keys | Mixed-version users are common | Warnings can be ignored |
| Preserve unknown keys | The file is shared with another tool | Hidden state and unclear ownership |
| Coerce strings to numbers | Environment input is the main path | Masks typos such as `"ten"` |
| Fail on invalid value | Correctness matters | A bad default cannot rescue the run |
| Default on absent only | The key is genuinely optional | Must not default on invalid input |

## Correctness, security, performance and operations

**Correctness**

- Resolution must be deterministic: same inputs, same effective config, same source attribution.
- Define merge semantics for maps and lists. "Deep merge" is not a specification until append, replace and delete are defined.
- Resolve relative paths against the config file's directory, not the process's current directory, and document the rule.
- Treat empty string, absent key and explicit null as distinct where the domain requires it.
- Validate once at startup and pass a typed object through the program; do not re-read and re-merge in every module.
- Version the schema and define how deprecated keys migrate or fail.

**Security**

- Never store passwords, tokens, private keys or session secrets in a config file or a committed sample.
- Never accept a secret as a command-line flag; argv is visible in process listings and shell history.
- Environment variables are a delivery mechanism, not a secure storage boundary; they can appear in crash dumps, debug output and child processes.
- Set restrictive permissions on user config and secret files where the platform supports it.
- Redact values in errors, resolved views, logs and support bundles. Show the key and source, not the secret.
- Validate file paths and symlinks before reading; do not follow an untrusted config path outside the allowed root.
- Defer storage, rotation and revocation of credentials to `security-secrets`.

**Performance**

- Resolve configuration once at startup. Avoid repeated filesystem walks, parsing and schema compilation per command.
- Cache only with an explicit invalidation rule; a stale config is worse than a slower start.
- Keep the resolved object small and pass it explicitly rather than reading global state throughout the program.

**Operations**

- Provide `config validate` or an equivalent check if the tool supports it; otherwise fail fast with a useful diagnostic.
- Name the file, key, expected type and source in an error. Redact the value when it is sensitive.
- Support an explicit `--config <path>` for automation when the tool needs one; do not guess an arbitrary path.
- Document precedence, profile semantics and defaults in the same place as the sample config.
- Treat a schema change as a compatibility event: add, deprecate, then remove.

**Version-dependent.** Config parsers, schema libraries and platform directories change by version. Confirm the installed parser and the target platform before recommending a format or location.

## Failure modes and recovery

| Failure | Symptom | Safe recovery |
|---|---|---|
| Precedence surprise | A flag or env var does not win as expected | Print the resolved source, document the order and test each layer |
| Empty string treated as absent | An override cannot clear a value | Define empty semantics explicitly and test it |
| Silent coercion | `"false"` or `"ten"` becomes an unexpected value | Parse strictly, reject invalid input and name the key |
| Unknown key ignored | A typo silently uses the default | Warn or fail according to the documented policy |
| Profile typo | The base config is used without notice | List available profiles and fail on an unknown name |
| Relative path mismatch | A path resolves from the wrong directory | Resolve against the config file and test from another directory |
| Secret in config | Credential committed or logged | Treat as disclosed, rotate, move to a secret store, purge artifacts |
| Stale cache | An old value survives a config change | Invalidate on file and environment change, or remove the cache |
| Merge ambiguity | Lists duplicate or maps lose keys | Specify append, replace and delete, then test conflicts |

When blocked, report the missing file, platform, parser or secret store and the exact check that could not run. Never print a secret value to prove a point.

## Verification and completion criteria

Build a small matrix and keep the evidence:

```bash
./bin/<cli> --config ./fixtures/base.json <command>
<PREFIX>_<KEY>=value ./bin/<cli> <command>
./bin/<cli> --<key> value <command>
./bin/<cli> --config ./fixtures/invalid.json <command>; echo "exit=$?"
./bin/<cli> --config ./fixtures/unknown-key.json <command>; echo "exit=$?"
```

- For each layer, set a different value and assert the documented winner.
- Test absent, empty, invalid type, unknown key, unknown profile and deprecated key.
- Assert errors name the file, key, expected type and source, with secret values redacted.
- Assert the resolved view never prints a secret.
- Run from a different working directory to catch relative-path mistakes.
- Check file permissions for user config and any secret-bearing file.

Complete when the source inventory and precedence order are documented; the schema and defaults are explicit; profile merge semantics are tested; secrets never live in config or argv; invalid input fails safely; and every unverified platform or source is listed.

## Related first-party skills

- `cli-development` — family entry point and capability selection.
- `cli-development-interface` — flags, environment-independent grammar, help and output.
- `cli-development-operations` — logging, error taxonomy, cancellation and idempotency.
- `cli-development-distribution` — packaging, installers, completions and upgrades.
- `security-secrets` — credential storage, injection, rotation, revocation and redaction.
- `backend-configuration` — server-side configuration layering; this capability is CLI-specific.
- `devops-environments`, `devops-ci-cd` — environment-scoped variables and pipeline injection.
- `typescript-contracts` — runtime schema validation and typed boundaries.
- `software-engineering` — discovery and scoped change; `testing` — test strategy and fixtures.
- `nodejs-runtime` — filesystem, environment and process behavior on the detected runtime.
- `package-managers` (planned) — install and registry policy; not owned here.

## External recommendations

None. The detected config parser, schema library and platform documentation are authoritative. Do not bundle an external configuration skill; if the project already uses one, cite its exact ID and installed version and keep the precedence matrix here.

## Sources

- XDG Base Directory Specification, version 0.8, 2021-05-08 — https://specifications.freedesktop.org/basedir-spec/latest/ — accessed 2026-12-08: config, data, state and cache directories and precedence between directories.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: `process.env`, environment visibility and process behavior.
- Node.js v26.14.0, Command-line API — https://nodejs.org/api/cli.html — accessed 2026-12-08: environment variables and command-line precedence notes.
- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: configuration, secrets in flags, environment variables and defaults.
- npm CLI v11.21.3, package.json — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08: `config`, `bin` and published file context.
- Commander.js README — https://github.com/tj/commander.js — accessed 2026-12-08; npm registry shows 15.1.0 and Node `>=22.12.0`.
- yargs README — https://github.com/yargs/yargs — accessed 2026-12-08; npm registry shows 18.2.1.
- oclif Configuring Your CLI — https://oclif.io/docs/configuring_your_cli — page last updated 2026-12-04, accessed 2026-12-08: rc files, precedence-adjacent config locations and exit-code configuration.

Version-dependent note: config parsers, schema validators and platform directory conventions change. Record the exact versions and re-check before applying a default.

## Reference map

| File | Load when |
|---|---|
| [Precedence](references/precedence.md) | You are defining or debugging the order of flags, environment, project and user config. |
| [Validation and profiles](references/validation-and-profiles.md) | You need a schema, safe defaults, unknown-key policy, diagnostics, profiles or migration. |
| [Secrets boundary](references/secrets-boundaries.md) | A credential is in config or env, or you must choose a safe injection path. |
| [Failure modes](references/failure-modes.md) | A resolution or validation symptom needs diagnosis or the work is blocked. |
| [Sources](references/sources.md) | You need version anchors and the source register behind a configuration claim. |
