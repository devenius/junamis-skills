# Sources and version record

## When to load this reference

Load when checking which runtime or framework version supports a claim about signals, exit codes, TTY behavior, async commands, or update output. Also load when filling the verification record for a review.

## Verification record

| Item | Value observed | How to observe |
|---|---|---|
| CLI framework | `<name and version>` | Manifest, lockfile, `--version` |
| Runtime | `<node --version or other>` | `node --version` |
| Runtime floor declared | `<engines or equivalent>` | Manifest |
| Async command support | `<parse/parseAsync or equivalent>` | Framework docs and types |
| Supported platforms | `<os/arch matrix>` | Release workflow, package metadata |
| TTY test environment | `<terminal or pipe>` | `stdout`/`stderr` redirected or not |
| Signal test method | `<pid + kill, container stop>` | Record exact command |
| Update channel | `<stable/beta/nightly>` | Release config |
| Telemetry state | `<off/opt-in/on>` | Config and docs |

## Version-dependent claims

- Commander 15.x is ESM-only and declares Node `>=22.12.0`. Earlier Commander majors and other frameworks differ; verify the installed version before recommending `parseAsync` or ESM-only packaging.
- Node's default signal exit is `128 + signal` on non-Windows platforms. Installing a listener removes the default, so the application must exit itself.
- `SIGTERM` can be listened to on Windows but is not supported as a native termination signal; platform behavior must be tested.
- `process.exit()` can truncate pending asynchronous writes; prefer setting `process.exitCode` and letting the event loop drain, unless immediate termination is intentional.

## Limits

This record documents documentation review, not execution. No signal, TTY, retry, telemetry, or update test was run while authoring this skill. Run the project's checks and record the observed output in the handoff.
## Sources

- Command Line Interface Guidelines (`clig.dev`) — human-first design, output streams, errors, interactivity, robustness; accessed 2026-12-08: https://clig.dev/
- Node.js v26.14.0, *Process* — `process.exitCode`, `'exit'`, `'uncaughtException'`, signal events, `SIGTERM` on Windows, `128 + signal`; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/process.html
- Node.js v26.14.0, *TTY* — terminal detection and raw mode; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/tty.html
- Node.js v26.14.0, *Readline* — interactive input and prompt behavior; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/readline.html
- Node.js v26.14.0, *Command-line options* — runtime flags and unhandled-rejection modes; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/cli.html
- Commander.js 15.1.0 — `--version`, async actions with `parseAsync`, help and error output; README and npm registry metadata accessed 2026-12-08: https://github.com/tj/commander.js
- Semantic Versioning 2.0.0 — major/minor/patch and pre-release precedence; accessed 2026-12-08: https://semver.org/
- npm CLI v11.21.3, *package.json* — `bin`, `man`, `engines`, `os`, `cpu`, `libc`; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json

