# Configuration failure modes

## When to load this reference

Load this when a resolved value is surprising, a profile misbehaves, validation accepts the wrong input or a credential is exposed. Diagnose from the source inventory and the effective value before changing the schema.

## Diagnosis order

1. List every source for the key: flag, env, project file, user file, profile and default.
2. Capture the effective value and, if available, the source attribution.
3. Check for empty strings, whitespace, quoting and type coercion.
4. Check the working directory and the base used for relative paths.
5. Check the active profile and its merge behavior.
6. Read the validation error, then change one layer and re-run the matrix.

Do not "fix" a precedence surprise by hardcoding the value. Do not print a secret to debug it.

## Failures and recovery

| Symptom | Likely cause | Safe recovery |
|---|---|---|
| Flag does not override the file | Documented order differs from implementation | Publish the order, add source attribution, test each layer |
| Env var appears ignored | Wrong prefix, case or separator | List variable names, confirm the mapping and test with one key |
| Empty value falls back to default | Empty and absent are conflated | Define empty semantics and reject or apply it explicitly |
| `"false"` becomes true | String used as a boolean | Parse strictly and reject unknown boolean spellings |
| Number or duration is `NaN` | No range or type validation | Validate the type and range; name the source and key |
| Typo silently uses default | Unknown keys are ignored | Error or warn according to policy; add the key to diagnostics |
| Profile has no effect | Wrong name, wrong base or replace semantics | List profiles, fail on unknown names, test the overlay |
| List duplicates or disappears | Merge behavior undefined | Specify append versus replace and test a conflict |
| Relative path resolves oddly | Base is the process cwd instead of the config file | Resolve against the defining file and test from another directory |
| Secret appears in logs or repo | Value stored in config or argv | Treat as disclosed, rotate, move to a secret reference, purge artifacts |
| Old key still wins | Deprecated key not removed or mapped | Migrate on read, warn, and test the removal window |

## Compatibility triage

- Adding a key with a safe default is additive.
- Changing a default, renaming a key, changing a type or changing merge behavior is breaking for existing files.
- Support the old key with a deprecation warning before removal.
- Keep fixtures for every supported schema version.
- Never rewrite a user file silently during a read-only command.

## Blocked work

Report the missing file, platform, parser, schema library or secret store, plus the command that could not run. State which layers were verified and which were not. Never expose a credential to prove a diagnosis.

## Sources

- XDG Base Directory Specification 0.8 — https://specifications.freedesktop.org/basedir-spec/latest/ — published 2021-05-08, accessed 2026-12-08: configuration locations and directory precedence.
- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: defaults, errors and secret handling.
- Node.js v26.14.0, Process — https://nodejs.org/api/process.html — accessed 2026-12-08: environment variables and process behavior.
- oclif Configuring Your CLI — https://oclif.io/docs/configuring_your_cli — page last updated 2026-12-04, accessed 2026-12-08: rc files and configurable behavior.
