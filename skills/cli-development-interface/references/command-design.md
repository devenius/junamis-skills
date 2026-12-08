# Command design

## When to load this reference

Load this when you are defining command names, subcommands, positional arguments, flags, aliases or help text. Verify every parser-specific form against the installed framework; the guidance here is about the user contract, not a particular API.

## Command tree

| Shape | Good for | Watch out for |
|---|---|---|
| Single command plus flags | One action with modifiers | Ambiguity as inputs grow |
| Verb subcommands | Distinct actions with different inputs | Shared global flags and help |
| Noun-verb subcommands | Many objects with repeated verbs | Depth and discovery cost |
| Default command | A useful no-argument action | Command list becomes less visible |

- Name commands with verbs or noun-verb pairs that match the user's language.
- Keep one name per concept; do not mix synonyms across subcommands.
- Use aliases for migration or a widely expected shorthand, and document both names.
- Hide a command only when it is internal or deprecated, and still make it testable.
- If a command is destructive, its name should say so. Do not rely on a flag to reveal danger.

## Arguments and flags

Prefer flags for optional, named or growing input. Use positional arguments for a short, stable and obvious order.

| Input | Prefer | Reason |
|---|---|---|
| Source and destination of a copy | Positional | Short, conventional and unambiguous |
| A list of files to process | Variadic positional or repeated flag | Works with globbing; decide deliberately |
| Output format, profile, region, verbosity | Flag | Named, optional and order-independent |
| A secret or password | File or stdin | Argv leaks through process listings and history |
| A boolean switch | Long flag, optional short alias | Clear in scripts and help |

- Give every flag a long form. Add a short form only for common, stable options.
- Follow established names: `--help`, `--version`, `--json`, `--quiet`, `--dry-run`, `--force`, `--output`.
- Make `--` end option parsing.
- Define repeated-flag behavior: last wins, append or error.
- Treat absent, empty and explicitly false as distinct where the domain needs it.
- Accept `-` for stdin or stdout when the input or output is a stream.
- Reject unknown flags rather than silently ignoring them, unless pass-through is an explicit feature.

## Help that works

Help is part of the interface, not an afterthought.

1. **Concise help when input is missing.** Show what the tool does, one or two examples, the main flags and how to get full help.
2. **Full help on `--help`.** Show usage, description, arguments, options, commands and examples.
3. **Per-command help.** Support both `tool help <command>` and `tool <command> --help` where the parser allows.
4. **Examples first.** Show the common complex invocation, not only the trivial one.
5. **Suggest a correction.** For a near-miss command or flag, offer the likely intended name without executing it.
6. **Support path.** Include a documentation or issue link in top-level help.
7. **Stable wording.** Snapshot the generated help in tests so a parser upgrade does not silently change it.

Do not overload `-h`; it should mean help. Do not print a full manual for a usage error unless the user asked for help.

## Compatibility

- Adding a command, flag or output field is usually additive.
- Renaming or removing a flag, changing a default, changing an exit code or changing a machine-output key is breaking for callers.
- Prefer an alias plus a deprecation warning, then removal in a major release.
- Keep the old and new forms testable during the overlap.
- Document whether a default is a compatibility promise or a tunable.

## Review checklist

- [ ] Commands and flags use consistent names and verb order.
- [ ] Optional input is a named flag, not an accidental positional.
- [ ] Every flag has a long form and a description.
- [ ] `--` and repeated-flag behavior are defined and tested.
- [ ] Help covers top level, every command and at least one example.
- [ ] No secret is accepted through argv.
- [ ] Renames have an alias or a documented breaking release.

## Sources

- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: arguments and flags, help, subcommands and naming conventions.
- Commander.js README — https://github.com/tj/commander.js — accessed 2026-12-08: command, option, argument and help concepts; confirm the installed version.
- yargs README — https://github.com/yargs/yargs — accessed 2026-12-08: commands, positional arguments and generated help.
- oclif Flags and Command Arguments — https://oclif.io/docs/flags and https://oclif.io/docs/args — pages last updated 2026-12-04, accessed 2026-12-08.
