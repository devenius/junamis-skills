# Validation and profiles

## When to load this reference

Load this when you are defining a configuration schema, safe defaults, unknown-key policy, error diagnostics, profile overlays or a config migration. Verify the schema library and file parser actually installed.

## Schema design

Give every key an explicit contract:

| Property | Must decide |
|---|---|
| Type | String, number, boolean, list, map, path, duration, enum |
| Presence | Required, optional or required in some profiles |
| Default | Value used when absent, and whether it is documented |
| Range | Minimum, maximum, allowed choices, pattern |
| Normalization | Trim, case-fold, resolve path, expand environment references |
| Unknown | Error, warn or preserve |
| Sensitivity | Whether the value must be redacted and kept out of files |
| Deprecation | Old name, replacement, removal version |

- Validate after merging the final source, not each source separately, unless the contract says otherwise.
- Fail on an invalid explicit value. Do not fall back to the default when the user supplied something wrong.
- Validate once at startup and pass a typed object to the rest of the program.
- Keep defaults in one place so help, docs and validation agree.

## Unknown keys

| Policy | Choose when | Consequence |
|---|---|---|
| Error | The file is a strict contract and typos are dangerous | A newer file may not work with an older tool |
| Warn | Mixed versions are common | Warnings can be ignored or buried |
| Preserve | Another tool shares the file | Hidden state and unclear ownership |
| Ignore | The file is deliberately extensible | Typos silently use defaults |

Whichever policy you choose, test it and name it in the diagnostic.

## Error diagnostics

A useful configuration error includes:

- the file path or environment variable that supplied the value;
- the canonical key and, if renamed, the deprecated key;
- the expected type or allowed values;
- the received shape, redacted if sensitive;
- the config line or a stable pointer when the format supports it;
- what the user can change next.

Do not print the whole file or a secret value. Do not report only "invalid configuration".

## Profiles

A profile is a named overlay, not a second hidden configuration system.

1. Start from the base config.
2. Select a profile explicitly by name, flag or environment.
3. Apply the overlay with documented merge rules.
4. Validate the merged result.
5. Report the active profile in diagnostics and, if useful, in `--version` or a status command.

Rules:

- An unknown profile name is an error, not a silent fallback to base.
- Profiles must not introduce a credential value; they may select a secret reference.
- Decide whether a profile can be nested and whether it inherits another profile.
- Decide whether lists append or replace; do not leave users guessing.
- Keep profile names stable and avoid environment names (`prod`, `staging`) if the tool is used across providers with different labels.
- Test profile plus flag, profile plus env and profile plus missing base.

## Schema versioning and migration

- Put a schema version in the file when the format is likely to evolve.
- Support the previous version for a stated window; warn on read and migrate on explicit write.
- Never rewrite a user file silently during a read-only command.
- A removed key is an error with the replacement, not a silent drop.
- Keep a fixture for every supported version and test the migration both ways where rollback is promised.

## Checklist

- [ ] Every key has a type, default and required status.
- [ ] Invalid explicit values fail; defaults apply only when absent.
- [ ] Unknown-key policy is documented and tested.
- [ ] Errors name the source, key and expected shape, with secrets redacted.
- [ ] Profiles are explicit overlays with defined merge behavior.
- [ ] Unknown profiles fail.
- [ ] Schema versions and deprecated keys have a migration path.
- [ ] Help, sample config and validation agree on defaults.

## Sources

- XDG Base Directory Specification 0.8 — https://specifications.freedesktop.org/basedir-spec/latest/ — published 2021-05-08, accessed 2026-12-08: user and system configuration locations.
- Command Line Interface Guidelines — https://clig.dev/ — accessed 2026-12-08: defaults, errors and configuration usability.
- oclif Configuring Your CLI — https://oclif.io/docs/configuring_your_cli — page last updated 2026-12-04, accessed 2026-12-08: rc files and configurable CLI behavior.
- Node.js v26.14.0, Command-line API — https://nodejs.org/api/cli.html — accessed 2026-12-08: environment and command-line option parsing context.
