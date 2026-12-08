---
name: cli-development-operations
description: "Make a command-line tool dependable in real use: structured logging and human errors, exit codes, cancellation and signal handling, idempotent and resumable operations, update and version checks, privacy-bounded telemetry, and support diagnostics. Use when a CLI hangs on Ctrl-C, repeats work after a retry, leaks secrets in logs, writes confusing errors, auto-updates unsafely, or cannot be debugged from a user report. Does not own command grammar, config precedence, or packaging and signing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cli-development
  category: developer-tooling
  kind: capability
---

# CLI operations

A CLI is operated by strangers on machines you cannot see. This capability makes its runtime behavior predictable: what it prints, what it returns, what happens when it is interrupted, whether repeating it is safe, and what evidence a supporter can collect.

## Purpose and activation

Activate when the task is about how an existing command behaves while running, not how its flags are shaped:

- a command hangs, ignores Ctrl-C, leaves partial state, or exits with the wrong status;
- a retry duplicates a create, charge, deploy, or migration;
- logs mix human prose and machine data, or expose tokens, paths, or personal data;
- a version or update check is noisy, blocking, or executes downloaded code;
- telemetry is proposed without consent, retention, or an opt-out;
- a user report cannot be reproduced because diagnostics are missing.

Outcome: an operation contract covering error taxonomy, exit codes, cancellation, idempotency, logging, update checks, telemetry, and a support bundle, plus evidence from non-TTY, signal, retry, and failure-path runs.

## When not to use

- Command names, flags, help text, prompts, and output formats belong to `cli-development-interface`.
- Config files, environment precedence, profiles, and config validation belong to `cli-development-configuration`.
- Artifacts, installers, completions, signing, release channels, and upgrade mechanics belong to `cli-development-distribution`.
- Application or service observability belongs to `observability`; incident response belongs to `reliability`.
- Secret storage, rotation, and redaction policy belong to `security-secrets`. This skill applies the boundary but does not design the vault.
- Shell-script portability, CI pipeline design, or registry outages are not CLI runtime design. Route to `devops` or the failing system's owner.
- A broad CLI redesign belongs to `cli-development`; do not load the whole family for one narrow symptom.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Framework and runtime | CLI framework and exact version, Node.js or other runtime floor, ESM/CommonJS shape, async action support. Commander 15.1.0 is ESM-only and declares Node `>=22.12.0`; verify what is installed rather than assuming it. |
| Command surface | Top-level and nested commands, which mutate local state, remote state, or both, and which are safe to repeat. |
| Existing output | Logger, color library, progress renderer, `stdout`/`stderr` split, JSON mode, verbosity flags, debug env var. |
| Exit behavior | Current exit codes, uncaught-error handling, `process.exit()` call sites, whether `process.exitCode` is used, and how async failures propagate. |
| Signals | Handlers for `SIGINT`, `SIGTERM`, `SIGHUP`, `SIGBREAK`; cleanup work; child processes; terminal raw mode. |
| Idempotency surfaces | Creates, updates, deletes, uploads, payments, migrations, locks, temp files, resumable checkpoints. |
| Update path | Check mechanism, cache, channel, signature verification, auto-apply policy, offline behavior. |
| Telemetry | What is collected, consent model, endpoint, retention, identifiers, opt-out, failure behavior. |
| Support | `doctor`/`diagnose` command, log locations, correlation IDs, redaction, bug-report template. |
| Constraints | Regulated data, air-gapped installs, proxy-only networks, accessibility of terminal output, supported platforms. |

Read the entry point and one representative subcommand end to end before proposing changes. Record the framework version and runtime floor; signal and exit behavior differ by platform.

## Workflow

1. **Classify each operation.** Read-only, local mutation, remote mutation, or destructive. Classification decides whether the command needs confirmation, a dry run, an idempotency key, a lock, or a resumable checkpoint. Do not apply remote-mutation machinery to a pure query.
2. **Capture the baseline.** Run the current command with `stdout` piped, with `stderr` captured, with an invalid input, and with a signal. Record exit codes and exact output. Keep this evidence; it is the comparison for every later change.
3. **Define the error taxonomy first.** Separate usage errors, invalid input, missing dependency, permission failure, conflict, transient network failure, cancellation, and internal defect. Give each a stable machine code and a documented exit status. One failure must not masquerade as another.
4. **Design output channels.** Primary results go to `stdout`; diagnostics, progress, warnings, and errors go to `stderr`. Human output is concise by default; `--json` or the project's machine mode emits one parseable document and no banners. Disable color when not a TTY, when `NO_COLOR` is non-empty, when `TERM=dumb`, or when `--no-color` is set; check `stdout` and `stderr` separately.
5. **Make cancellation real.** Accept an abort signal through the call graph; stop starting new work; cancel in-flight requests; close files and child processes; release locks; flush a final status. Handle `SIGINT` and `SIGTERM`, and `SIGBREAK` where Windows is supported. On non-Windows platforms Node's default `SIGINT`/`SIGTERM` behavior exits with `128 + signal number`; installing a listener removes that default, so the handler must exit deliberately. Treat a second signal as immediate termination.
6. **Design idempotency at the effect boundary.** Prefer a client-generated operation ID or idempotency key carried to the remote API. For local effects, use check-then-act with a lock, write-temp-and-rename, and a recorded completion marker. A retry must either reuse the same key or prove the first attempt had no effect.
7. **Make long operations resumable.** Persist a checkpoint outside the user's data, record the input identity, and verify that the checkpoint still matches before reuse. Refuse to resume when the target changed; offer a clean restart instead of guessing.
8. **Bound update and version checks.** Update checks are opt-in or clearly disclosed, cached, time-limited, non-blocking, and never execute downloaded code without signature or checksum verification. A failed check must not fail the command. Respect offline and pinning.
9. **Design telemetry as a product decision.** Default to off or explicit consent consistent with project policy. Send no secrets, file contents, command arguments, hostnames, or stable user identifiers. Bound payload size and retention, make opt-out persistent, and never block or fail the command on telemetry errors.
10. **Build supportability in.** Provide a diagnostics command that prints version, commit, build date, platform, runtime, config source names (not secret values), feature flags, and recent redacted errors. Give every failure a correlation or operation ID the user can quote.
11. **Verify and report.** Exercise the failure, signal, retry, non-TTY, offline, and permission paths. State which platforms and scenarios were not run.

### Exit-code contract

| Situation | Status | Notes |
|---|---|---|
| Success, including a no-op that satisfied intent | `0` | Define whether "nothing to do" is success; keep it stable. |
| Usage or invalid argument | Non-zero, distinct | The interface skill owns the value; this skill enforces consistency. |
| User declined or cancelled | Non-zero, distinct | Do not report cancellation as success in scripts. |
| Interrupted by signal | Conventionally `128 + signal` | Follow the project's documented convention if it differs. |
| Transient failure after retries | Non-zero, retryable code | State that retrying is safe and whether a key is reused. |
| Partial completion | Non-zero with a machine-readable progress record | Never claim atomic success for a partial write. |

Reserve codes for stable meanings. A script must be able to branch on the code without parsing prose.

### Logging and error rules

- Write one event per line in machine mode; include timestamp, level, event name, operation ID, and structured fields. Do not embed a JSON document inside a human sentence.
- Human errors answer: what failed, what was expected, what the user can do, and where to find details. Put the actionable line last.
- Never print stack traces by default. Put them behind `--verbose`, `--debug`, or a log file, and say how to attach them.
- Redact at the sink, not only at the call site. Test redaction with a synthetic secret so a missed field is visible.
- Do not log entire request or response bodies, environment maps, authorization headers, cookies, or config files. Log field names and lengths instead.
- A progress display must degrade to periodic lines when `stderr` is not a TTY. Do not emit ANSI animation into CI logs.

## Correctness, security and operations

**Correctness**

- Handle rejection and thrown errors at the command boundary; set a non-zero `process.exitCode` rather than calling `process.exit()` before pending writes finish. Node documents that `'exit'` listeners must be synchronous and that resuming after `'uncaughtException'` is unsafe.
- Await every write before exit, including `stderr`. A truncated error message is a support defect.
- Make the success signal match the effect. Printing "done" before a rename, upload, or transaction commit is a lie under failure.
- Keep retries bounded and classify retryable versus permanent failures. Do not retry validation, authorization, or conflict errors blindly.

**Security**

- Treat logs, crash reports, telemetry, and diagnostics as publication surfaces. Redact credentials, tokens, cookies, private URLs, and personal data; rotate anything that leaked.
- Validate destinations before writing: refuse to follow unexpected symlinks, write outside the tool's directories, or overwrite a file the user did not name.
- Do not read secrets from flags, because they appear in process listings and shell history. Prefer a file descriptor, stdin, or the platform keychain, and document the choice.
- Verify update payload signatures or checksums before execution. Never disable TLS verification to make an update check pass.

**Performance**

- Keep startup work off the critical path: defer update checks, telemetry, and heavy imports until after the requested command begins.
- Bound concurrency and buffer sizes. Stream large output rather than accumulating it.
- Measure the cost of logging at debug level; a disabled logger must not format expensive payloads.

**Operations and supportability**

- Make verbosity discoverable and consistent across subcommands. Document the log path and retention.
- Provide a deterministic `doctor` output suitable for pasting into an issue, with redaction applied.
- Document offline, proxy, and air-gapped behavior for every network-dependent operation.
- Version the diagnostic format so a supporter can parse old reports.

Version-dependent advice: signal availability, `AbortSignal` integration, TTY detection, and framework async behavior vary by runtime and CLI framework. Verify the installed versions; do not transfer Commander 15 behavior to an older or different framework.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Ctrl-C leaves a lock, temp file, or partial write | Install signal handlers that release resources; use temp-and-rename and a stale-lock policy; test with a kill during the write. |
| Retry creates a duplicate | Introduce or reuse an idempotency key at the remote boundary; record the completed operation and test a repeated invocation. |
| Exit code is zero after failure | Fix the command boundary, set `process.exitCode`, and add a test that asserts the exact status. |
| JSON mode includes banners or progress | Route all non-result output to `stderr`; add a parser test against real output. |
| Secret appears in logs or diagnostics | Remove the field, redact at the sink, rotate the exposed value, and add a synthetic-secret regression test. |
| Update check blocks startup or fails the command | Cache the result, apply a short timeout, and treat failure as non-fatal; add an offline test. |
| Telemetry sends identifiers or arguments | Stop sending, document the change, honor deletion policy, and reduce the payload to aggregate counters. |
| Resume applies a checkpoint to different input | Store and compare an input identity; refuse mismatches and require explicit restart. |
| Error message says only "failed" | Add the operation, cause, next action, and diagnostics location; keep the stack behind verbose mode. |
| Platform-specific signal missing on Windows | Test the supported platform matrix; handle `SIGBREAK` and document what cannot be interrupted. |

Report blocked work explicitly: unknown framework/runtime version, no way to exercise a real signal or TTY, unavailable staging endpoint, or a policy decision on telemetry or data retention.

## Verification and completion criteria

Use the project's commands; record exact commands and results. These are patterns, not claims that they were run here:

```bash
node --version
mycli --version
mycli <command> --json | jq .          # machine output stays parseable
mycli <command> >/dev/null             # human text must not contaminate stdout
mycli <command> 2>/tmp/err.log; echo $?
kill -INT <pid>                        # after starting a long operation
NO_COLOR=1 TERM=dumb mycli <command>   # no ANSI or animation
mycli doctor --redact                  # diagnostics contain no secret values
```

Add project-native tests for: success, invalid input, permission denied, conflict, transient failure then success, cancellation mid-operation, repeated invocation, resumed invocation with changed input, offline update check, and telemetry failure. Assert exit codes and parsed output, not log prose.

Complete when:

- every operation is classified and has a documented exit status and error code;
- cancellation releases resources and a second signal exits immediately;
- retries are safe by key, lock, or recorded completion, and resume validates input identity;
- `stdout` is machine-clean in machine mode, and diagnostics go to `stderr`;
- logs and diagnostics pass a synthetic-secret redaction test;
- update checks cannot execute unverified code and cannot fail the command;
- telemetry has consent, opt-out, bounded data, and failure isolation, or is explicitly out of scope;
- the tested platforms, TTY modes, signals, and unverified scenarios are listed in the handoff.

## Related first-party skills

Load only what the task needs; genuinely planned IDs are marked `(planned)`.

- `cli-development` — family entry point when the task spans interface, configuration, operations, and distribution.
- `cli-development-interface` — flags, help, prompts, output formats, and exit-code vocabulary.
- `cli-development-configuration` — config precedence, profiles, env vars, and secret boundaries.
- `cli-development-distribution` — artifacts, installers, signing, channels, update delivery, and uninstall.
- `nodejs-runtime` — process, signal, stream, and TTY mechanics when the CLI is Node.js.
- `observability` and `observability-logging` — shared logging schema, correlation, and retention policy.
- `reliability` and `reliability-incident-response` — incident handling when a CLI failure affects production.
- `security-secrets` — secret lifecycle, redaction policy, and leak response.
- `testing` and `testing-integration` — test strategy and end-to-end command tests.
- `software-engineering` — risk classification, approval gates, and verification discipline.

## External recommendations

None. Official CLI, runtime, and framework documentation is authoritative. If the project already uses an external CLI or observability skill, cite its exact ID and installed version, review its commands, and fall back to this skill and its references.

## Sources

- Command Line Interface Guidelines (`clig.dev`), sections on output, errors, interactivity and robustness; accessed 2026-12-08: https://clig.dev/
- Node.js v26.14.0, *Process* — `process.exitCode`, `'exit'`, `'uncaughtException'`, signal events and `128 + signal` behavior; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/process.html
- Node.js v26.14.0, *TTY* and *Readline* — terminal detection and interactive input; documentation index opened 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/tty.html
- Commander.js 15.1.0 — `--version` handling, async actions and `parseAsync`, help and error behavior; npm registry metadata and repository README accessed 2026-12-08: https://github.com/tj/commander.js
- Semantic Versioning 2.0.0 — version and pre-release semantics used in update and compatibility messages; accessed 2026-12-08: https://semver.org/
- npm CLI v11.21.3, *package.json* — `bin`, `man`, `engines`, `os`, `cpu` and `libc`; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json

Version note: Commander 15.1.0 is ESM-only and requires Node `>=22.12.0` per its published package metadata. The installed framework and runtime are authoritative; verify before applying framework-specific advice.

## Reference map

| File | Load when |
|---|---|
| [Operation contract](references/operation-contract.md) | Classifying operations, defining exit codes and error taxonomy, or writing the completion report |
| [Cancellation and idempotency](references/cancellation-and-idempotency.md) | Handling signals, aborting in-flight work, designing retries, locks, checkpoints, or resume |
| [Logging and supportability](references/logging-and-supportability.md) | Designing structured logs, redaction, diagnostics, update checks, telemetry, or a support bundle |
| [Failure modes](references/failure-modes.md) | A command hangs, duplicates work, leaks data, exits incorrectly, or cannot be diagnosed |
| [Sources](references/sources.md) | Checking the runtime or framework version behind a claim |
