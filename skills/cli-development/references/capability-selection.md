# Capability selection

## When to load this reference

Load this when a CLI task spans more than one concern, when the request uses broad language such as "make the CLI better", or when you must name the owning capability and hand off the rest without doing a large rewrite.

## Selection matrix

| Question | Capability | Typical artifacts |
|---|---|---|
| What commands, arguments and flags exist? How does help read? Where does output go? Which exit code? | `cli-development-interface` | Command definitions, help text, output schema, prompt flow, exit-code map |
| Where does a value come from, in what order, and how is it validated? | `cli-development-configuration` | Config schema, search paths, env mapping, profile model, precedence tests |
| What happens after parsing: logs, errors, cancellation, retries, updates, telemetry? | `cli-development-operations` | Error taxonomy, logger, signal handling, idempotency guard, update policy |
| How is the tool built, installed, completed, signed and upgraded? | `cli-development-distribution` | Package manifest, installer, completion scripts, signing pipeline, release channel |

If the task is still unclear, stay in `cli-development` and spend the discovery pass on the runtime, parser, command tree, config sources and packaging path. Then select one starting point.

## Routing examples

- "Add a `--json` flag and make errors exit non-zero." → interface.
- "The same setting is read from a file, an env var and a flag; decide which wins." → configuration.
- "The command hangs in CI and ignores Ctrl-C." → operations, with an interface check for prompts.
- "`npm install -g` puts the binary somewhere unexpected and completions are missing." → distribution.
- "The tool needs a new `deploy` subcommand with its own flags, config and retry behavior." → start with interface; add configuration or operations only for the parts that need them.
- "We need to rename a flag without breaking scripts." → interface for the alias and deprecation, family for the compatibility decision.

## Handoff contract

When splitting work, leave the next owner a short note:

```text
Observed contract:
Owning capability:
Why this capability:
Inputs the owner needs:
Files or tests already changed:
What must not change:
Acceptance check:
Open risks:
```

Do not edit another capability's area to make your change work. A help fix that requires a config change becomes two changes with two owners.

## Anti-patterns

- Loading all four children because the tool is "a CLI".
- Treating a flag rename as a packaging change.
- Hiding a config precedence fix inside an output-format refactor.
- Adding telemetry before the error taxonomy and exit codes are stable.
- Rewriting the command tree to avoid designing one flag.
- Calling a workspace install or a local `--help` a release verification.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: the interface concerns used to separate routing examples.
