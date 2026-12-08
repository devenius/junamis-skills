# Configuration precedence

## When to load this reference

Load this when a CLI has more than one configuration source, when users disagree about which value should win, or when you need to document and test the resolution order. Verify parser and platform behavior against the installed versions.

## Source inventory

For every key, record:

| Field | Question |
|---|---|
| Name | What is the canonical key, and is it case-sensitive? |
| Sources | Flag, env, project file, user file, system file, profile, default |
| Type | String, number, boolean, list, map, path, duration, enum |
| Required | Does the tool fail when it is absent? |
| Default | What is the built-in value, and is it documented? |
| Secret | Is the value sensitive? If yes, it must not live in config or argv. |
| Merge | Replace the whole value, or merge maps and lists? |
| Deprecated | Is there an old name or location, and when does it stop working? |

## Recommended order

A practical baseline, from highest to lowest priority:

1. CLI flag for this invocation.
2. Environment variable for this process.
3. Project configuration file.
4. User configuration file.
5. Built-in default.

State this order in `--help`, the sample config and the documentation. Do not assume it is universal: some tools intentionally let the environment override a flag, and some treat the project file as the only source.

## Merge semantics

| Kind | Safe default | Must specify |
|---|---|---|
| Scalar | Replace | Empty string versus absent |
| Map | Shallow replace or explicit deep merge | Which keys are removed |
| List | Replace | Whether a higher layer appends or replaces |
| Path | Resolve against the defining file | Absolute versus relative |
| Null | Explicit unset, if supported | Otherwise treat as invalid |

"Deep merge" is not a specification until add, update, delete and list behavior are written down and tested.

## Environment mapping

- Use one stable prefix, for example `MYTOOL_`, and one case convention.
- Map nested keys with a documented separator such as `__` or `_`; do not invent a second scheme per command.
- Parse booleans strictly; decide whether `1`, `true`, `yes` and `on` are accepted, and reject the rest.
- Parse numbers and durations with ranges; reject `NaN`, negatives and overflow.
- Define list separators and whether an empty env var clears or is invalid.
- Do not let a generic variable such as `DEBUG`, `TOKEN` or `HOME` silently control the tool unless that is the documented contract.
- List variable names in diagnostics, never values.

## Precedence tests

Build a matrix with one row per layer and one conflicting value per row.

| Case | Flag | Env | Project | User | Expected |
|---|---|---|---|---|---|
| Default only | — | — | — | — | Built-in default |
| User overrides default | — | — | — | value | User value |
| Project overrides user | — | — | value | other | Project value |
| Env overrides project | — | value | other | other | Env value |
| Flag overrides env | value | other | other | other | Flag value |
| Empty env | — | `""` | value | value | Documented empty behavior |
| Invalid env | — | `bad` | value | value | Error naming the env var |

Add cases for profile selection, an explicit `--config` path, a missing file and a deprecated key.

## Source attribution

When the tool can show a resolved view, include the source for each key:

```text
key: output
value: json
source: environment (MYTOOL_OUTPUT)
```

Redact values for secret keys and show only the source and a fingerprint. If no resolved view exists, the error message must still name the source.

## Sources

- XDG Base Directory Specification 0.8 — https://specifications.freedesktop.org/basedir-spec/latest/ — published 2021-05-08, accessed 2026-12-08: directory importance and precedence.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: `process.env` and environment behavior.
- Node.js v26.14.0, Command-line API — https://nodejs.org/api/cli.html — accessed 2026-12-08: command-line versus environment precedence for Node options.
- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: defaults and configuration guidance.
- oclif Configuring Your CLI — https://oclif.io/docs/configuring_your_cli — page last updated 2026-12-04, accessed 2026-12-08: rc files and project configuration locations.
