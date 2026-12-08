# Interface failure modes

## When to load this reference

Load this when a command is hard to use, a script misreads it, a prompt hangs, help is wrong or an exit status is misleading. Diagnose the interface before changing the parser or the runtime.

## Diagnosis order

1. Record the invocation, parser version, runtime version, shell, platform and terminal state.
2. Capture stdout, stderr and the exit status separately.
3. Compare a terminal run with a piped run and a run with stdin closed.
4. Read the generated help for the exact command, not only the top-level help.
5. Check whether a prompt, pager or color library is active.
6. Change one interface layer and re-run the same matrix.

## Failures and recovery

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| Prompt hangs CI | No `stdin.isTTY` check | Detect the TTY, fail with the missing flag, support `--no-input` |
| Escape codes in a log file | Color enabled regardless of stream | Disable color when the stream is not a TTY; honor `NO_COLOR` |
| Piping to `head` throws | Unhandled `EPIPE` | Stop writing on a closed pipe and exit cleanly |
| Machine output breaks a consumer | Key rename, type change or extra banner | Restore the old shape or add compatibility; keep stdout clean |
| Exit `0` after failure | Error path does not set the status | Map the failure class, set the code, test the branch |
| Help omits a command or flag | Help is hand-written and stale | Generate help from the command tree and snapshot it |
| User cannot tell what will be deleted | Confirmation is generic | Show the target and require explicit confirmation or a dry run |
| Secret shown in `ps` or history | Secret accepted as a flag | Rotate it, then use a file, stdin or secret store |
| Table unreadable on a narrow terminal | Fixed width or no fallback | Read columns, wrap safely and offer a plain mode |
| Output changes with verbosity | Verbose text mixed into data | Send diagnostics to stderr and keep the data schema stable |

## Compatibility triage

- A new flag or output field is usually additive.
- A renamed flag, changed default, changed exit code or removed output key is breaking.
- Add an alias and a deprecation warning before removal.
- Keep old and new forms under test during the overlap.
- If the change already shipped, restore the old behavior or publish a migration note and a new major.

## Blocked work

Report what could not be tested: the missing TTY, platform, screen reader, shell or parser version. State which checks passed and which did not run. Never claim an interactive or accessibility check passed because a piped smoke test succeeded.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: help, errors, output, interactivity and destructive actions.
- Node.js v26.14.0, TTY — https://nodejs.org/api/tty.html — accessed 2026-12-08: `isTTY` and terminal capabilities.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: exit codes and signals.
- oclif Configuring Your CLI — https://oclif.io/docs/configuring_your_cli — page last updated 2026-12-04, accessed 2026-12-08: configurable exit codes and help options.
