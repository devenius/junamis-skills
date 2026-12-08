# CLI failure modes and recovery

## When to load this reference

Load this when a CLI behaves differently from its documentation, when a script or CI pipeline misreads it, or when the safe next step is unclear. Diagnose from evidence before changing grammar, output, configuration or packaging.

## Diagnosis order

1. Record the exact invocation, working directory, shell, platform, terminal state and CLI version.
2. Identify the parser and runtime versions actually loaded.
3. Capture stdout and stderr separately, plus the exit status.
4. Reproduce with a TTY and with stdin/stdout redirected; note the difference.
5. Inspect the effective configuration sources and the winning value.
6. Only then change one layer and re-run the same matrix.

Do not "fix" a parsing problem by allowing unknown options, a stream problem by merging stderr into stdout, or a config problem by hardcoding the value.

## Common failures

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| Help or error text does not match the docs | Parser version or custom help changed | Read the installed version, capture `--help`, update docs or code deliberately |
| Script sees banners in parsed data | Human output written to stdout | Move data to stdout, diagnostics to stderr, add a plain or JSON mode |
| CI reports success after a failed command | Error path exits `0` or swallows the rejection | Set a non-zero code on every failure path and test it |
| CI hangs | Prompt waits on a non-TTY stdin | Detect `stdin.isTTY`, fail with the missing flag, support `--no-input` |
| Piping to `head` throws `EPIPE` | Write does not handle a closed pipe | Catch `EPIPE`, stop writing and exit cleanly |
| Same key resolves differently per machine | Undocumented precedence or a stray env var | Print the resolved source, document the order, test each layer |
| Flag rename breaks scripts | Old name removed without an alias or major release | Add an alias and deprecation window, or make a documented breaking release |
| Installed command fails, repo command works | Packed artifact omits a file or dependency | Inspect the tarball, install it cleanly and test the installed entrypoint |
| Destructive action surprises the user | No confirmation, dry run or explicit non-interactive flag | Stop, show the planned change, require confirmation or an explicit flag |
| Secret appears in process list or history | Secret passed as a flag | Rotate it, then accept the secret through a file, stdin or secret store |

## Blocked work

Report `blocked` when the parser, runtime, platform, credential or environment needed for verification is unavailable. Include:

- what was attempted and the exact error or missing dependency;
- the versions and platform observed;
- which checks passed and which did not run;
- the smallest decision or access needed to continue.

Never claim an interactive, packaging or cross-platform check passed when it was not run.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: errors, output streams, exit codes, interactivity and destructive-action guidance.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: exit codes, signals and uncaught-exception behavior.
- Node.js v26.14.0, TTY — https://nodejs.org/api/tty.html — accessed 2026-12-08: `isTTY` and terminal state.
- npm CLI v11.21.3, package.json — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08: `bin` and always-included files.
