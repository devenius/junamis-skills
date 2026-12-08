# Output formats and exit codes

## When to load this reference

Load this when you are defining stdout and stderr behavior, adding a machine-readable mode, mapping exit codes or testing how a CLI behaves in a pipe, CI or a terminal. Verify TTY and exit behavior against the installed Node line and parser.

## Stream contract

| Stream | Content | Rule |
|---|---|---|
| stdout | Primary data, requested records, machine output | Stable enough to pipe; no banners or progress |
| stderr | Errors, warnings, prompts, progress, verbose diagnostics | Never consumed as data by a well-written pipeline |
| exit status | Success or a documented failure class | `0` only for success |

A command that changes state should say what changed on stderr or in human stdout, but must not pollute machine output.

## Output modes

| Mode | Audience | Shape |
|---|---|---|
| Human default | A person at a terminal | Readable, aligned, color only when the stream is a TTY |
| Machine (`--json` or documented equivalent) | Scripts and integrations | One document, stable keys, no decorative text |
| Plain | Line-oriented tools | One record per line, no wrapping that breaks `awk` or `cut` |
| Quiet | Scripts that only need status | Suppress non-essential output, keep errors and exit status |
| Verbose or debug | Support and diagnosis | Extra detail on stderr, never secrets |

- Give the machine mode a documented schema and a compatibility rule.
- Put the same facts in human and machine output; do not require scraping the human text.
- Do not switch the default to JSON without treating it as a breaking change.
- Handle a closed pipe: stop writing on `EPIPE` instead of printing an exception.
- Test with `| cat`, `| head`, `> file` and `2> file` so the stream split is visible.

## Exit-code map

Define codes by failure class and keep them stable.

| Code | Meaning | Typical cause |
|---|---|---|
| `0` | Success | Requested work completed |
| `1` | General failure | Unhandled runtime error or failed operation |
| `2` | Usage error | Unknown flag, missing argument, invalid value |
| other documented values | Specific classes | Not found, conflict, permission, partial failure |
| `128 + signal` | Signal exit | Terminated by a signal, per shell convention |

- Print a short, actionable message on stderr; reserve stack traces for a debug mode.
- A partial success is not exit `0` unless the contract says so. State what completed and what did not.
- Do not reuse one code for unrelated conditions if callers must branch.
- Test success, usage error, runtime error and cancellation separately.
- Document signal behavior separately from application exit codes.

## TTY detection

Node exposes `process.stdout.isTTY`, `process.stderr.isTTY`, `process.stdin.isTTY` and `tty.isatty(fd)`.

- Decide per stream, not globally. stdout may be piped while stderr is still a terminal.
- Disable color, spinners, cursor movement and pagers when the relevant stream is not a TTY.
- Do not assume a TTY means a wide terminal; read columns with a safe fallback.
- In CI, expect no TTY and possibly no stdin. Do not prompt.
- Treat `TERM=dumb` as no color or advanced formatting.

## Compatibility checks

- Snapshot machine output for a representative success and failure.
- Assert that no diagnostic text appears on stdout in machine mode.
- Assert that changing verbosity does not change the data schema.
- Assert that a new field is additive and an old field is not silently repurposed.
- Record the parser and Node versions used for the snapshot.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: output, machine-readable output, color, exit codes and errors.
- Node.js v26.14.0, TTY — https://nodejs.org/api/tty.html — accessed 2026-12-08: `isTTY`, `getColorDepth`, `hasColors`, `columns`, `rows` and `resize`.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: exit codes, signals, `process.exitCode`, stdout and stderr notes.
- Node.js v26.14.0, Command-line API — https://nodejs.org/api/cli.html — accessed 2026-12-08: `NO_COLOR`, `FORCE_COLOR` and `NODE_DISABLE_COLORS`.
- oclif Configuring Your CLI — https://oclif.io/docs/configuring_your_cli — page last updated 2026-12-04, accessed 2026-12-08: configurable exit codes and help stream behavior.
