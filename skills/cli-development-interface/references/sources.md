# Interface sources and version anchors

## When to load this reference

Load this when an interface decision depends on a parser or runtime version, or when you need the source behind a help, output, TTY or exit-code claim. The anchors are orientation, not installed versions.

## Version anchors observed

Checked against the npm registry and official documentation on 2026-12-08.

| Package or runtime | Version observed | Relevant fact |
|---|---|---|
| `commander` | 15.1.0 | `"type": "module"`, Node `>=22.12.0` |
| `yargs` | 18.2.1 | `"type": "module"`, Node 20.19+, 22.12+ or 23+ |
| `oclif` | 6.0.19 | Node `>=22.0.0`; uses `@oclif/core` 5.x |
| `@oclif/core` | 5.1.17 | Node `>=22.0.0`; flags, args, help and exit-code config |
| Node.js | 26.14.0 | TTY, process, signal and exit-code documentation line |

## Source register

| Source | Version or date | Used for |
|---|---|---|
| Command Line Interface Guidelines | Accessed 2026-12-08 | Help, output, errors, arguments, flags, interactivity, color and subcommands |
| Node.js TTY | v26.14.0, accessed 2026-12-08 | `isTTY`, raw mode, color depth, terminal size and resize |
| Node.js Process | v26.14.0, accessed 2026-12-08 | Exit codes, `process.exitCode`, signals and stream notes |
| Node.js Command-line API | v26.14.0, accessed 2026-12-08 | `NO_COLOR`, `FORCE_COLOR`, `NODE_DISABLE_COLORS` |
| Commander.js README | Accessed 2026-12-08; registry 15.1.0 | Command, option, argument, help and async action concepts |
| yargs README | Accessed 2026-12-08; registry 18.2.1 | Commands, options, positionals and generated help |
| oclif Flags, Configuring Your CLI | Pages last updated 2026-12-04; accessed 2026-12-08 | Flag properties, help options and configurable exit codes |
| npm package.json | CLI v11.21.3, accessed 2026-12-08 | `bin` and published file context |

## Evidence record

```text
CLI and version:
Runtime and version:
Parser and version:
Command and invocation:
Terminal or non-TTY:
stdout:
stderr:
Exit status:
Help captured:
Color behavior:
Prompt or --no-input behavior:
Narrow-width result:
Screen reader or accessibility check:
Modes not tested:
```

## Source-use rules

- Name the version you opened; do not write "latest".
- Distinguish documented framework behavior from this project's convention.
- Do not cite a blog or issue when official documentation answers the question.
- Never include a real token, password or customer value in an evidence record.
- A piped run does not prove the TTY path; a TTY run does not prove the CI path.

## Sources

- npm registry metadata for `commander`, `yargs`, `oclif` and `@oclif/core` — https://registry.npmjs.org/ — accessed 2026-12-08.
- Node.js v26.14.0 documentation — https://nodejs.org/api/tty.html, https://nodejs.org/api/process.html and https://nodejs.org/api/cli.html — accessed 2026-12-08.
- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08.
- oclif documentation — https://oclif.io/docs/flags and https://oclif.io/docs/configuring_your_cli — pages last updated 2026-12-04, accessed 2026-12-08.
- npm CLI v11.21.3 documentation — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08.
