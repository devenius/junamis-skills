# Command model

## When to load this reference

Load this when you are defining or revising the shape of a CLI: its command tree, argument and flag grammar, output streams, exit codes, cancellation path or packaging boundary. Use it with the detected parser's documentation; the examples are framework-neutral and do not assert a parser default.

## Command tree

Choose the smallest tree that keeps verbs and objects clear.

| Shape | Use when | Cost |
|---|---|---|
| Single command with flags | One action, modifiers only | Grows ambiguous as inputs multiply |
| Verb subcommands (`tool build`, `tool deploy`) | Distinct actions with different inputs or side effects | Global flags and help must be shared deliberately |
| Noun-verb subcommands (`tool container create`) | Many objects and repeated operations | Deep help and discovery burden |
| Aliases | Migration or common shorthand | Two names to document and test forever |
| Default command | The tool is useful with no subcommand | Hides the command list; make `--help` obvious |

Rules of thumb:

- One command, one job. If a command needs two unrelated input groups, it may be two commands.
- Prefer named flags for optional input and positionals for a short, stable order.
- Keep global flags to genuinely global concerns: verbosity, config file, profile, output mode.
- Make order independent where the parser allows it. If not, document the exception and test it.
- Reserve short flags for common, stable options. Follow existing conventions for `--help`, `--version`, `--json`, `--quiet`, `--dry-run` and `--force`.

## Grammar checklist

- Required and optional arguments are distinct in help and in errors.
- Only the last argument is variadic; a variadic flag stops at the next option or `--`.
- `--` ends option parsing; remaining tokens are positional.
- Repeated flags have a defined result: last wins, append or error.
- Boolean negation (`--no-<name>`) is explicit if supported.
- Empty string, missing value and flag absent are three different states.
- Negative numbers and values beginning with `-` are accepted where the type requires them.
- Case, Unicode, whitespace and path separators are handled consistently.
- Usage errors name the offending token and print the one-line usage, not a stack trace.

## Output contract

| Channel | Content | Never |
|---|---|---|
| stdout | Primary data, requested records, machine output | Banners, progress, warnings, debug logs |
| stderr | Errors, warnings, prompts, progress, verbose diagnostics | Data a pipeline expects to parse |
| Exit status | Success or a documented failure class | Zero for a failed or partial operation |

Recommended modes:

- **Human default** — readable, aligned, color only when the stream is a TTY.
- **Machine mode** — `--json` or an equivalent documented flag, stable keys, one document.
- **Plain mode** — one record per line for `grep`, `awk` and `cut`, when human formatting breaks it.
- **Quiet mode** — suppress non-essential output but keep errors and exit status.
- **Dry run** — show the planned mutation without performing it.

Document whether machine output is a stable API, which fields are guaranteed and how additions are handled.

## Exit-code map

Define the map before implementation. A workable baseline:

| Code | Meaning |
|---|---|
| `0` | Success; requested work completed |
| `1` | General runtime failure |
| `2` | Usage or validation error, if the parser consistently uses it |
| other small integers | Documented classes such as not found, conflict, permission denied or partial failure |
| `128 + signal` | Terminated by a signal, following shell convention |

Do not invent a code you will not test. Do not reuse `1` for every failure if callers must distinguish them. Document signal behavior separately from application errors.

## Cancellation and idempotency

- Long-running work needs a cancellation path: `SIGINT`, a deadline or both.
- On cancellation, stop accepting new work, finish or fail in-flight work within a bound, release resources and exit non-zero.
- A retryable mutation needs an idempotency key, a natural key or a check-before-write guard. State the deduplication window.
- A destructive mutation needs confirmation, an explicit non-interactive flag, or both. `--yes` is not a substitute for showing what will change.
- A partial failure must be visible: list what succeeded, what failed and what can be retried.

## Packaging boundary

The command contract includes how the tool is installed and found.

- `bin` maps command names to entrypoints; each entrypoint needs a shebang and executable mode.
- `files` controls the published set; inspect the packed artifact, not the workspace.
- `engines`, `os` and `cpu` state support that is actually tested.
- Completions, man pages, update checks and installers are part of the user contract but belong to `cli-development-distribution`.
- A package that works through a workspace link is not evidence that the installed command works.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: philosophy, help, output, errors, arguments, interactivity, subcommands.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: exit codes, `process.exitCode`, signals and `SIGINT`/`SIGTERM` behavior.
- Node.js v26.14.0, TTY — https://nodejs.org/api/tty.html — accessed 2026-12-08: `isTTY`, raw mode, color depth and terminal size.
- npm CLI v11.21.3, package.json — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08: `bin`, `files`, `engines`, `os` and `cpu`.
- Commander.js, yargs and oclif documentation — https://github.com/tj/commander.js, https://github.com/yargs/yargs and https://oclif.io/docs/ — accessed 2026-12-08: parser capabilities referenced without asserting project defaults.
