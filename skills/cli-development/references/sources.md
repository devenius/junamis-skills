# CLI sources, version anchors and evidence

## When to load this reference

Load this when a decision depends on a parser or runtime version, when you need the exact source behind a claim, or when you must record what was verified for a handoff. Do not treat the anchors below as installed versions.

## Version anchors observed

Checked against the npm registry and official documentation on 2026-12-08. These are orientation, not a support promise.

| Package or runtime | Version observed | Relevant fact |
|---|---|---|
| `commander` | 15.1.0 | `"type": "module"`, Node `>=22.12.0`, ESM-only orientation |
| `yargs` | 18.2.1 | `"type": "module"`, Node 20.19+, 22.12+ or 23+ |
| `oclif` | 6.0.19 | Node `>=22.0.0`; uses `@oclif/core` 5.x |
| `@oclif/core` | 5.1.17 | Node `>=22.0.0`; flags, args, config and help API |
| Node.js | 26.14.0 | Current documentation line used for process, TTY and CLI behavior |

The project may use an older major or a different parser entirely. Discover first.

## Source register

| Source | Version or date | Used for |
|---|---|---|
| Command Line Interface Guidelines | Accessed 2026-12-08 | Human-first design, composability, help, output, errors, arguments, interactivity, subcommands |
| Commander.js README and repository | Accessed 2026-12-08; registry 15.1.0 | Command, option, argument, help and async action concepts |
| yargs README and documentation index | Accessed 2026-12-08; registry 18.2.1 | Commands, options, positional arguments, help and completion concepts |
| oclif Introduction, Flags, Configuring Your CLI | Pages last updated 2026-12-04; accessed 2026-12-08 | Command classes, flags, exit-code configuration and help options |
| Node.js v26.14.0 Process | Accessed 2026-12-08 | Exit codes, `process.exitCode`, signals, `SIGINT`/`SIGTERM` |
| Node.js v26.14.0 TTY | Accessed 2026-12-08 | `isTTY`, raw mode, color depth and window size |
| Node.js v26.14.0 Command-line API | Accessed 2026-12-08 | `--`, `--input-type`, env vars and option precedence |
| npm CLI v11.21.3 package.json | Accessed 2026-12-08 | `bin`, `files`, `engines`, `os`, `cpu` and file inclusion |
| XDG Base Directory Specification 0.8 | Published 2021-05-08; accessed 2026-12-08 | User config, data, state and cache directories |
| Microsoft SignTool | Updated 2026-11-20; accessed 2026-12-08 | Windows signing, timestamping and verification boundary |

## Evidence record

Copy this into the change or review note. Mark anything not run as unverified.

```text
CLI and version:
Commit:
Runtime and version:
Parser and version:
Platform and terminal:
Invocation:
stdout:
stderr:
Exit status:
Non-TTY result:
Configuration sources and winning values:
Cancellation result:
Packed artifact inspected:
Installed-command result:
Modes or platforms not tested:
Known compatibility changes:
```

## Source-use rules

- Name the version you actually opened; "latest" is not a version.
- Separate a documented default from a project convention. A project may intentionally differ.
- Do not cite a blog, issue thread or external skill when official documentation answers the question.
- Never paste real credentials, tokens or customer data into an evidence record.
- Treat registry metadata as a version anchor, not proof that the package is installed or supported by the project.

## Sources

- npm registry metadata for `commander`, `yargs`, `oclif` and `@oclif/core` — https://registry.npmjs.org/ — accessed 2026-12-08.
- Node.js v26.14.0 documentation — https://nodejs.org/api/ — accessed 2026-12-08.
- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08.
- oclif documentation — https://oclif.io/docs/ — pages last updated 2026-12-04, accessed 2026-12-08.
- npm CLI v11.21.3 documentation — https://docs.npmjs.com/cli/v11/ — accessed 2026-12-08.
