---
name: cli-development-interface
description: "Design the user-visible and script-visible contract of a command-line tool: command, flag and argument grammar, help and discovery, output formats, TTY versus non-TTY behavior, prompts and confirmations, exit codes, and accessible terminal UX. Use when a CLI is hard to learn, breaks in pipes or CI, hangs on a prompt, hides machine output, or reports failure with the wrong status."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cli-development
  category: developer-tooling
  kind: capability
---

# CLI interface

## Purpose and activation

This capability owns what a caller sees and what a script can rely on: the command tree, the grammar of arguments and flags, help text, output streams and formats, interactive behavior when a terminal is present, exit status, and the accessibility of the terminal experience.

Activate it when:

- A new command, flag, argument or subcommand must be designed or reviewed.
- Help is missing, misleading, hard to scan or out of date.
- A script cannot parse output, or output changes between a terminal and a pipe.
- A prompt hangs CI, a confirmation is too easy to trigger, or `--no-input` is missing.
- Exit codes are undocumented, ambiguous or wrong on failure.
- Color, animation, width or screen-reader behavior makes the tool unusable for some users.
- A flag rename or output change needs a compatibility decision.

The outcome is a written interface contract, a small grammar or presentation change, and a verification matrix covering interactive, piped and failing runs. This capability is read-only by default: the user publishes, installs and changes configuration; never claim an interactive, packaging or accessibility check ran without recording the command and the observed result.

## When not to use

- **Config files, environment variables, precedence, profiles or validation.** Use `cli-development-configuration`.
- **Logging, error taxonomy, cancellation, idempotency or update checks.** Use `cli-development-operations`; this skill owns the exit status, not the runtime's full error policy.
- **Packaging, installers, completions, signing or upgrade paths.** Use `cli-development-distribution`.
- **A broad CLI architecture or multi-capability redesign.** Start with `cli-development`.
- **HTTP API shapes, browser accessibility or GUI component design.** Use `backend`, `frontend-accessibility` or the relevant frontend skill.
- **Test strategy or review method.** Use `testing` or `software-engineering-code-review`.

## Project discovery

Read the actual parser and run the actual command. Do not infer grammar from a README example.

| Area | Evidence to collect |
|---|---|
| Parser and runtime | Framework name and installed version, Node line, TypeScript or JavaScript entrypoint |
| Command tree | Commands, aliases, nesting, default command, hidden commands and deprecations |
| Grammar | Positional arguments, required versus optional, variadic forms, flag syntax, `--` handling |
| Help | Top-level and per-command help, examples, exit behavior for `--help` and `help <command>` |
| Output | Default human format, machine mode, quiet and verbose modes, stdout versus stderr |
| Terminal behavior | `isTTY` checks, color, animation, paging, width and Unicode assumptions |
| Prompts | Which inputs prompt, password echo, confirmation text, `--no-input`, non-TTY fallback |
| Exit codes | Success, usage error, runtime error, cancellation, partial failure and signal status |
| Accessibility | Color-only signals, screen-reader output, motion, line width, locale and plain-text fallback |
| Verification | Existing snapshots, fixtures, TTY tests, pipe tests and CI platforms |

Useful read-only checks:

```bash
node --version
node -p "JSON.stringify({type:require('./package.json').type,deps:require('./package.json').dependencies},null,2)"
./bin/<cli> --help
./bin/<cli> <command> --help
./bin/<cli> <invalid invocation>; echo "exit=$?"
./bin/<cli> <command> | cat
```

If the project uses a framework with generated help, inspect the generated text rather than the source description alone.

## Workflow

1. **Write the interface contract.** Name the invocation, inputs, outputs, streams, exit status and interactive behavior. State which parts scripts may depend on.
2. **Baseline the current behavior.** Capture help, a success run, a usage error, a runtime error and a non-TTY run. Keep the outputs as fixtures where possible.
3. **Design the grammar.** Prefer flags to positional arguments for optional or growing input. Use subcommands for distinct verbs. Reuse standard flag names; reserve short flags for common options.
4. **Design discovery.** Provide concise help when a command is run with missing input, full help for `--help`, per-command help, examples and a support or documentation link.
5. **Define output modes.** Keep primary data on stdout and messages on stderr. Add a documented machine mode such as `--json` and a plain mode when human formatting breaks line-oriented tools.
6. **Define terminal behavior.** Detect TTY per stream. Disable color and animation when not interactive, respect `NO_COLOR` and `FORCE_COLOR`, and never rely on color alone.
7. **Define prompts.** Prompt only when stdin is a TTY and the value was not supplied. Provide `--no-input`; fail with the missing flag instead of hanging. Confirm destructive actions and offer a dry run.
8. **Define exit codes.** Map success and each failure class. Keep the map stable and test every branch.
9. **Implement one layer.** Grammar, help, output, prompts or accessibility separately. Avoid a combined rewrite.
10. **Verify the matrix and report.** State what was tested in a terminal, a pipe, CI, a failing run and at least one narrow terminal width.

### Interface decisions

| Decision | Choose when | Trade-off |
|---|---|---|
| Flag or positional argument | Input is optional, named or likely to grow | More typing, clearer intent |
| Subcommand or flag | Verbs have distinct inputs or side effects | More help and discovery surface |
| Human default or machine default | People are the primary audience | Scripts need an explicit mode |
| Prompt or required flag | Interactive setup is common | Scripts must pass the flag; avoid required prompts |
| Color or plain | Interactive terminal and color-capable | Must degrade cleanly when piped |
| Pager or direct output | Output is long and interactive | Pagers complicate automation; bypass when not a TTY |

## Correctness, security, performance and operations

**Correctness**

- Parse edge cases deliberately: empty values, repeated flags, `--`, negative numbers, Unicode, spaces in paths and options after positionals.
- Keep stdout machine-readable when a machine mode is requested; one document, stable keys, no progress noise.
- Help and errors must match the parser's real behavior. Test the generated text, not the intended text.
- A flag rename, output-key change or exit-code change is a compatibility event. Add an alias or deprecation window before removal.
- Handle a closed pipe (`EPIPE`) without a stack trace.

**Security**

- Never accept passwords, tokens or keys as command-line arguments. Use a file, stdin or a secret store; argv is visible in process listings and shell history.
- Do not interpolate untrusted values into a shell. Use argument arrays for child processes.
- Validate paths and identifiers before filesystem or network access; confine them to a documented root.
- Do not echo secrets in prompts; disable terminal echo for password input where the platform supports it.
- Make destructive confirmations specific. Require the resource name or an explicit `--confirm=<value>` for severe actions.

**Performance and terminal UX**

- Keep `--help` and startup fast; a heavy parser or plugin graph penalizes every invocation.
- Stream large output and respect backpressure. Do not buffer a whole result to format a table.
- Use terminal width when interactive and a safe default when not; wrap rather than truncate critical text.
- Avoid animation, spinners and cursor movement when the stream is not a TTY.
- Provide a plain-text mode and a stable ordering for screen readers and line-oriented tools.
- Do not use color, emoji or symbols as the only signal. Pair them with words.
- Respect `NO_COLOR`, `FORCE_COLOR`, `TERM=dumb` and a project-specific no-color variable where documented.

**Operations**

- Exit `0` only on success; use documented non-zero codes for usage, runtime and partial failure.
- Let `SIGINT` stop the command and restore terminal state. Do not trap the user in a prompt.
- Keep errors actionable: what failed, which input, what to try next. Keep stack traces behind a debug flag.
- Treat prompts, pagers and update notices as interactive-only behavior; suppress them in scripts and CI.

**Version-dependent.** Parser help formatting, color libraries and Node TTY APIs change by version. Confirm the installed version and mark behavior that depends on it.

## Failure modes and recovery

| Failure | Symptom | Safe recovery |
|---|---|---|
| Prompt in CI | Job hangs with no output | Detect `stdin.isTTY`, fail with the missing flag, support `--no-input` |
| ANSI codes in logs | Piped output contains escape sequences | Disable color when the stream is not a TTY; honor `NO_COLOR` |
| Machine output changed | Consumer script breaks after a release | Restore the old key or add the new one compatibly; version the schema |
| Exit `0` on failure | Automation continues after an error | Set the documented code on every error path and test it |
| Help omits a command | Users cannot discover functionality | Generate help from the command tree; test top-level and per-command help |
| Ambiguous positional input | Users guess the order or cannot add an input | Move optional input to named flags; keep positionals short and stable |
| Secret in shell history | Credential passed with a flag | Rotate it, then accept it through a file, stdin or secret store |
| Confirmation too easy | Destructive action triggered by a stray keypress | Show the target, require explicit confirmation and offer a dry run |
| Broken pipe crash | Piping the CLI to `head` prints an exception | Catch `EPIPE`, stop writing and exit cleanly |

When blocked, report the unverified terminal, platform or parser behavior and the exact command that could not be run. Never claim a TTY-only path passed because a piped run succeeded.

## Verification and completion criteria

Run the command through a small matrix and keep the evidence:

```bash
./bin/<cli> --help
./bin/<cli> <command> --help
./bin/<cli> <valid invocation> > /tmp/out.txt 2> /tmp/err.txt; echo "exit=$?"
./bin/<cli> <invalid invocation>; echo "exit=$?"
./bin/<cli> <command> | cat
NO_COLOR=1 ./bin/<cli> <command>
printf '' | ./bin/<cli> <interactive command>
```

- Assert stream separation: data on stdout, diagnostics on stderr.
- Assert exit status for success, usage error, runtime error and cancellation.
- Run with stdout piped, stdin closed and a narrow terminal width; record the differences.
- Check help for every command and alias, including the default command.
- Check that a destructive action shows the target and requires the documented confirmation.
- Check that no secret appears in argv, output, history or logs.

Complete when the interface contract is written; the grammar, help, output modes, prompts and exit codes are explicit; interactive and non-interactive paths are verified; color and motion degrade cleanly; and untested platforms or screen readers are listed.

## Related first-party skills

- `cli-development` — family entry point and capability selection.
- `cli-development-configuration` — where values come from and how precedence is resolved.
- `cli-development-operations` — logging, error taxonomy, cancellation, idempotency and update behavior.
- `cli-development-distribution` — packaging, installers, completions, signing and upgrades.
- `software-engineering` — discovery, scoped change and evidence discipline; `software-engineering-code-review` for a read-only review.
- `testing` and `testing-end-to-end`, `testing-regression` — test strategy and output snapshots beyond the smoke matrix.
- `security-secrets` — secret storage, prompt handling and redaction; `security` for threat framing.
- `nodejs` and `nodejs-runtime` — TTY, signals, streams and process behavior on the detected runtime.
- `typescript-configuration` — typed parser definitions and declaration output.
- `frontend-accessibility` — accessibility principles that transfer to terminal UX; `observability-logging` — structured diagnostics.
- `package-managers` (planned) — registry and install policy; not owned here.

## External recommendations

None. The detected parser's official documentation, the Node.js TTY and process documentation, and the Command Line Interface Guidelines are authoritative. Do not bundle an external CLI-design skill; if the project already uses one, cite its exact ID and installed version and keep the verification matrix here.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: help, output, errors, arguments and flags, interactivity, subcommands, color and accessibility.
- Node.js v26.14.0, TTY — https://nodejs.org/api/tty.html — accessed 2026-12-08: `isTTY`, raw mode, color depth, window size and `resize`.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: exit codes, signals, `process.exitCode` and stream notes.
- Commander.js README — https://github.com/tj/commander.js — accessed 2026-12-08; npm registry shows 15.1.0, ESM-only and Node `>=22.12.0`.
- yargs README — https://github.com/yargs/yargs — accessed 2026-12-08; npm registry shows 18.2.1 and its Node range.
- oclif Flags and Configuring Your CLI — https://oclif.io/docs/flags and https://oclif.io/docs/configuring_your_cli — pages last updated 2026-12-04, accessed 2026-12-08: flag relationships, help options and configurable exit codes.
- npm CLI v11.21.3, package.json — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08: `bin` and published file set.

Version-dependent note: parser majors and Node TTY/color behavior change. Record the exact versions and re-check the matching documentation before recommending a default.

## Reference map

| File | Load when |
|---|---|
| [Command design](references/command-design.md) | You are choosing command, flag and argument grammar, naming, aliases or help structure. |
| [Output and exit codes](references/output-and-exit.md) | You need stream rules, output modes, exit-code maps, TTY detection or script-compatibility checks. |
| [Terminal UX and accessibility](references/terminal-ux.md) | You are designing prompts, confirmations, color, width, motion or screen-reader behavior. |
| [Failure modes](references/failure-modes.md) | An interface symptom needs diagnosis or the work is blocked. |
| [Sources](references/sources.md) | You need the version anchors and source register behind an interface claim. |
