# Configuration sources and version anchors

## When to load this reference

Load this when a configuration decision depends on a parser, schema library, platform directory convention or source date, or when you need an evidence record for the resolution order. The anchors are orientation, not installed versions.

## Version anchors observed

Checked against the npm registry and official documentation on 2026-12-08.

| Package or runtime | Version observed | Relevant fact |
|---|---|---|
| `commander` | 15.1.0 | `"type": "module"`, Node `>=22.12.0` |
| `yargs` | 18.2.1 | `"type": "module"`, Node 20.19+, 22.12+ or 23+ |
| `oclif` | 6.0.19 | Node `>=22.0.0`; uses `@oclif/core` 5.x |
| `@oclif/core` | 5.1.17 | Node `>=22.0.0`; rc-file and `package.json` config support |
| Node.js | 26.14.0 | Process and environment documentation line |

The project may use another config parser or schema library. Discover first.

## Source register

| Source | Version or date | Used for |
|---|---|---|
| XDG Base Directory Specification | Version 0.8, published 2021-05-08; accessed 2026-12-08 | Config, data, state and cache directories; precedence between directories |
| Node.js Process | v26.14.0, accessed 2026-12-08 | `process.env`, environment visibility and process behavior |
| Node.js Command-line API | v26.14.0, accessed 2026-12-08 | Environment variables and command-line precedence notes |
| Command Line Interface Guidelines | Accessed 2026-12-08 | Defaults, errors, configuration and secret handling |
| npm package.json | CLI v11.21.3, accessed 2026-12-08 | `config`, `bin` and published file context |
| oclif Configuring Your CLI | Page last updated 2026-12-04; accessed 2026-12-08 | rc files, `package.json` configuration and exit codes |
| Commander.js README | Accessed 2026-12-08; registry 15.1.0 | Option and environment concepts; confirm installed version |
| yargs README | Accessed 2026-12-08; registry 18.2.1 | Command and option configuration concepts |

## Evidence record

```text
CLI and version:
Runtime and version:
Config parser and version:
Schema library and version:
Platform:
Config files read:
Environment prefix:
Active profile:
Winning value and source per key:
Invalid-value result:
Unknown-key result:
Secret redaction result:
File permissions checked:
Layers or platforms not tested:
```

## Source-use rules

- Name the version you opened; do not write "latest".
- Separate platform convention from project convention. A project may choose a different search path deliberately.
- Treat the XDG specification as a Linux convention; macOS and Windows use different locations.
- Do not paste real values into the evidence record, especially for sensitive keys.
- A documented default is not proof that the installed version applies it.

## Sources

- npm registry metadata for `commander`, `yargs`, `oclif` and `@oclif/core` — https://registry.npmjs.org/ — accessed 2026-12-08.
- XDG Base Directory Specification 0.8 — https://specifications.freedesktop.org/basedir-spec/latest/ — published 2021-05-08, accessed 2026-12-08.
- Node.js v26.14.0 documentation — https://nodejs.org/api/process.html and https://nodejs.org/api/cli.html — accessed 2026-12-08.
- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08.
- oclif documentation — https://oclif.io/docs/configuring_your_cli — page last updated 2026-12-04, accessed 2026-12-08.
- npm CLI v11.21.3 documentation — https://docs.npmjs.com/cli/v11/configuring-npm/package-json — accessed 2026-12-08.
