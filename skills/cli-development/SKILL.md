---
name: cli-development
description: "Build and review professional command-line tools as a whole system: command model, argument and flag grammar, output and exit-code contracts, configuration precedence, cancellation and idempotency, and packaging boundaries. Use when a CLI task is broad, when several of those concerns interact, or when you must choose between the interface, configuration, operations and distribution capabilities."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cli-development
  category: developer-tooling
  kind: workflow
---

# CLI development

A command-line tool is a contract with three audiences at once: a person at a terminal, a script that pipes it, and an operating system that starts, signals and packages it. This family treats that contract as one design problem and selects the smallest capability that can change it safely.

## Purpose and activation

Use this skill to shape or assess a CLI end to end: what commands exist, how arguments and flags are parsed, what goes to stdout and stderr, which exit code signals which outcome, how configuration is resolved, how work is cancelled or retried, and how the artifact is installed and upgraded.

Activate it when:

- A CLI is being designed, split into subcommands, or reviewed before a release.
- The task crosses interface, configuration, logging, cancellation or packaging concerns and the owner is not yet clear.
- A tool behaves differently in a terminal, a pipe, CI or Windows and the contract must be made explicit.
- A change would alter flag names, output shape, exit codes, config precedence or install behavior.
- You need to choose among `cli-development-interface`, `cli-development-configuration`, `cli-development-operations` and `cli-development-distribution`.

The outcome is a named command contract, a capability decision, a small verifiable change, and evidence from both interactive and non-interactive runs. This family is read-only by default: the user publishes, signs, installs and changes configuration; never claim a build, publish, install or completion-generation step ran without the command and its output.

## When not to use

- **Command, flag, help, output-format, prompt or exit-code design.** Use `cli-development-interface`; this family only sets the shared contract and selection.
- **Config files, environment variables, precedence, profiles, secret boundaries or schema validation.** Use `cli-development-configuration`.
- **Logging, error taxonomy, cancellation, idempotency, update checks or telemetry.** Use `cli-development-operations`.
- **Packaging, installers, shell completions, signing, notarization, release channels or upgrade paths.** Use `cli-development-distribution`.
- **A narrow bug with a known owner.** Load that child directly; do not route everything through the family.
- **HTTP API, service configuration or deployment design.** Use `backend`, `backend-configuration` or `devops-deployment`.
- **Test strategy, review method or dependency policy.** Use `testing`, `software-engineering-code-review` or `software-engineering-dependency-management`.

## Project discovery

Record these facts before recommending a command model. Read manifests and run help; do not infer a framework from a folder name.

| Area | Evidence to collect |
|---|---|
| Runtime and package | `node --version`, `package.json` `type`, `engines`, `packageManager`, lockfile, build output |
| CLI framework | Declared dependency and installed version for Commander, yargs, oclif or another parser; the entrypoint that calls it |
| Command tree | Top-level commands, nested commands, aliases, default command, hidden commands, deprecations |
| Grammar | Positional arguments, required versus optional, variadics, flag forms, `--` handling, repeated flags |
| Output contract | Human format, machine format, stdout versus stderr, quiet and verbose modes, color and width behavior |
| Exit codes | Documented map, success and usage-error codes, signal behavior, script expectations |
| Configuration | Files, search paths, environment variables, profiles, precedence, validation and secret sources |
| Execution | Cancellation path, retries, idempotency keys or guards, partial-failure behavior |
| Packaging | `bin`, `files`, install method, supported platforms, completions, update mechanism, signing |
| Verification | Existing tests, fixtures, snapshots, TTY tests, CI matrix and acceptance criteria |

Useful read-only checks:

```bash
node --version
node -p "JSON.stringify({type:require('./package.json').type,engines:require('./package.json').engines,bin:require('./package.json').bin,deps:require('./package.json').dependencies},null,2)"
./bin/<cli> --help
./bin/<cli> --version
```

Framework versions change defaults and runtime floors. Commander 15.1.0 is ESM-only and declares Node `>=22.12.0`; yargs 18.2.1 and oclif 6.x have their own floors. Treat those as orientation only and verify the version actually installed.

## Workflow

1. **Write the contract.** One paragraph: who invokes the tool, in which environment, with which inputs, producing which output and exit status, and what side effects are allowed. Name the acceptance check.
2. **Discover the stack and baseline.** Identify the parser, runtime, config sources and packaging path. Capture current help text, success output, a usage error, a runtime error and a non-TTY run before editing.
3. **Classify the concern.** Use the selection table below. Name the owner explicitly; a broad task may need one change per capability, not one large rewrite.
4. **Choose the smallest change.** Preserve existing grammar and output where possible. A new flag is additive; renaming a flag, changing an exit code or altering machine output is a compatibility decision.
5. **Apply one layer at a time.** Grammar, output, configuration, cancellation and packaging change independently. Keep unrelated refactors out of the diff.
6. **Verify both modes.** Run the command in an interactive terminal and in a pipe or CI, with stdin closed and with invalid input. Assert exit codes, stream separation and config precedence.
7. **Report.** State the contract, changed files, commands run, observed results and every mode or platform not exercised.

### Capability selection

| Task | Load | Why |
|---|---|---|
| Command names, flag and argument grammar, help, prompts, output formats, exit codes, terminal accessibility | `cli-development-interface` | Owns the user-visible and script-visible interface. |
| Config files, env vars, precedence, profiles, validation, secret boundaries | `cli-development-configuration` | Owns how a value becomes effective configuration. |
| Logging, error taxonomy, cancellation, idempotency, update/version checks, telemetry, supportability | `cli-development-operations` | Owns runtime behavior after parsing. |
| Packaging, installers, completions, signing, notarization, release channels, upgrades | `cli-development-distribution` | Owns the artifact and its delivery. |
| No clear owner yet, or several concerns interact | Stay in this family | Discover first, then select at most one starting child. |

Do not load all four. A help-text fix does not need packaging guidance; a signing failure does not need a grammar redesign.

### Design decisions

- **Subcommands or flags?** Use subcommands when verbs have distinct inputs, permissions or side effects. Use flags for modifiers of one action.
- **Flags or positional arguments?** Prefer named flags for optional or growing inputs; reserve positionals for a small, stable, obvious order.
- **Human default or machine default?** Default to readable output for people; provide an explicit machine mode rather than making every default parseable.
- **One config file or layered sources?** Layer only when real deployments need it, and document the exact order and merge rules.
- **Cancel or let it finish?** Long or remote work needs a cancellation path; destructive or retryable work needs an idempotency guard.
- **Package or single binary?** Choose from the supported platforms and update model, not from preference; hand the artifact decision to distribution.

## Correctness, security, performance and operations

**Correctness**

- Keep the grammar stable and unambiguous. Support `--` as the end of options, repeated flags deliberately, and negative numbers where relevant.
- Send primary data to stdout and diagnostics to stderr. A pipeline must be able to consume output without banners, progress bars or warnings.
- Exit `0` only on success. Usage errors, runtime failures, cancellation and partial failure need distinct, documented non-zero codes.
- Machine output is a schema. Version it or add fields compatibly; never silently change key names or types.
- Make retryable and destructive operations idempotent, or require an explicit key or confirmation.

**Security**

- Never accept secrets as command-line arguments; argv is visible in process listings and shell history. Use a file, stdin or a secret store.
- Validate paths and identifiers at the boundary, resolve them against a documented root, and avoid shell interpolation. Use argument arrays for child processes.
- Keep credentials out of config files, logs, error payloads, telemetry and support bundles. Redaction belongs at the emitter.
- Treat update checks, installers, completions and shell hooks as executable supply-chain surface; they need their own review.

**Performance**

- Measure startup before optimizing. A large parser or plugin graph delays every invocation, including `--help`.
- Stream large output; do not buffer a whole result just to print it. Bound memory for input, recursion and concurrency.
- Cache only with a documented invalidation rule; a stale config or version cache is worse than a slower start.

**Operations and accessibility**

- Handle broken pipes and `EPIPE` without a stack trace. Let `SIGINT` stop work and restore terminal state.
- Log enough to support the user without turning stderr into a debug dump. Gate verbose output behind a flag.
- Respect non-TTY output, `NO_COLOR`, terminal width and screen readers. Color must never be the only carrier of meaning.
- Record platform support honestly. Windows signal, path and console behavior differs from POSIX.

**Version-dependent.** Parser defaults, Node APIs, color handling and packaging tools change by version. Confirm each claim against the installed version, and mark advice that depends on it.

## Failure modes and recovery

| Failure | Symptom | Safe recovery |
|---|---|---|
| Assumed framework defaults | Flags, help or error text differ from the plan | Read the installed parser version and its docs; re-baseline `--help` and a bad invocation. |
| Output on the wrong stream | Piped data contains banners or errors disappear | Move data to stdout, diagnostics to stderr, and retest through a pipe. |
| Exit `0` after failure | CI and shell scripts report success | Define the code map, set the code on every error path, and test each branch. |
| Prompt in a non-interactive run | CI hangs waiting for input | Detect `stdin.isTTY`; fail with the missing flag or support `--no-input`. |
| Config precedence drift | Two environments resolve the same key differently | Publish the order, add a resolved-config view, and test each layer. |
| Broken pipe crash | Piping the CLI to `head` prints an exception | Handle `EPIPE`, stop writing and exit cleanly. |
| Silent destructive action | Data loss without a dry run or confirmation | Require confirmation or an explicit flag; offer `--dry-run` and a reversible path. |
| Unverified package artifact | Works from the repo, fails after install | Inspect the packed artifact and test it in a clean environment. |

When blocked, report the missing runtime, parser version, platform or access, the evidence collected and the smallest decision needed. Never present an unrun interactive or packaging check as passed.

## Verification and completion criteria

Run the project's own commands, then the smallest CLI-specific matrix:

```bash
./bin/<cli> --help
./bin/<cli> <command> --help
./bin/<cli> <valid invocation>
./bin/<cli> <invalid invocation>; echo "exit=$?"
printf '' | ./bin/<cli> <command>
./bin/<cli> <command> | cat
NO_COLOR=1 ./bin/<cli> <command>
```

- Capture stdout and stderr separately; assert the exit code for success, usage error and runtime failure.
- Run once with a TTY and once with stdin or stdout redirected. Record which behavior changed.
- Exercise each configuration layer with a conflicting value and confirm the documented winner.
- Send `SIGINT` during long work and confirm cleanup and exit status.
- Inspect the package or installer artifact and test the installed command, not only the source entrypoint.

Complete when the command contract is written; each changed concern has one owning capability; success, error, non-TTY and cancellation paths are verified; no secret appears in argv, config, output or logs; and unverified platforms or modes are listed.

## Related first-party skills

Load one child by task, never the set:

- `cli-development-interface` — grammar, help, prompts, output formats, TTY behavior, exit codes and terminal accessibility.
- `cli-development-configuration` — config files, env vars, precedence, profiles, validation and secret boundaries.
- `cli-development-operations` — logging, error taxonomy, cancellation, idempotency, update checks and telemetry.
- `cli-development-distribution` — packaging, installers, completions, signing, release channels and upgrades.

Cross-domain, only when the task needs them:

- `software-engineering` — discovery, risk classification, scoped change and evidence discipline; `software-engineering-code-review` for a read-only diff review.
- `testing` and its children — test strategy, fixtures and regression levels beyond the CLI smoke matrix.
- `security-secrets` — credential storage, rotation and redaction; `security` for threat framing.
- `nodejs`, `nodejs-runtime`, `nodejs-packaging` — runtime behavior, signals, module shape and published file set.
- `typescript-configuration` — typed parser configuration, declaration output and consumer type checks.
- `devops-release`, `devops-deployment` — release gates and rollout; `observability-logging` — structured logs and telemetry design.
- `reliability-rollback`, `reliability-incident-response` — recovery when a release or destructive command goes wrong.
- `package-managers` (planned) — registry, lockfile and workspace policy; this family does not own it.

## External recommendations

None. Use the detected parser's official documentation, the Node.js runtime documentation and the project's packaging tool. Do not bundle or copy an external CLI skill; if the project already uses one, cite its exact ID and installed version and keep this family's evidence checks as the fallback.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: human-first design, composability, help, output, errors, arguments, interactivity and subcommands.
- Commander.js repository and README — https://github.com/tj/commander.js — accessed 2026-12-08; npm registry shows 15.1.0, `"type": "module"` and Node `>=22.12.0`.
- yargs README and documentation index — https://github.com/yargs/yargs and https://yargs.js.org/ — accessed 2026-12-08; npm registry shows 18.2.1 and Node 20.19+, 22.12+ or 23+.
- oclif documentation, Introduction and Configuring Your CLI — https://oclif.io/docs/introduction and https://oclif.io/docs/configuring_your_cli — pages last updated 2026-12-04, accessed 2026-12-08; npm registry shows oclif 6.0.19 and @oclif/core 5.1.17, Node `>=22.0.0`.
- Node.js v26.14.0, Process, TTY and Command-line API — https://nodejs.org/api/process.html, https://nodejs.org/api/tty.html and https://nodejs.org/api/cli.html — accessed 2026-12-08: exit codes, signals, `process.exitCode`, `isTTY`, raw mode, color variables.
- npm CLI v11.21.3, package.json — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08: `bin`, `files`, `engines`, `os`, `cpu` and always-included files.
- XDG Base Directory Specification, version 0.8, 2021-05-08 — https://specifications.freedesktop.org/basedir-spec/latest/ — accessed 2026-12-08: user config, data, state and cache locations.
- Microsoft SignTool — https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool — updated 2026-11-20, accessed 2026-12-08: signing, timestamping and verification boundary.

Version-dependent note: parser majors, Node floors and packaging behavior change. Record the exact installed versions and re-check the matching documentation before applying a default.

## Reference map

| File | Load when |
|---|---|
| [Command model](references/command-model.md) | You need the grammar, output, exit, cancellation and packaging decision tables for a new or revised CLI. |
| [Capability selection](references/capability-selection.md) | The task is broad or several concerns overlap and you must choose one child and define the handoff. |
| [Failure modes](references/failure-modes.md) | A CLI symptom needs diagnosis, or work is blocked and must be reported safely. |
| [Sources and evidence](references/sources.md) | You need the version anchors, source register or an evidence record for the handoff. |
