# Formatting failure modes

## When to load this reference

Load when formatting is unstable, slow, or inconsistent between machines, or when a large diff appeared unexpectedly.

## Diagnostic order

Always check these in order before changing config:

1. Which tools run, with which versions (`prettier --version`, `biome --version`).
2. Which config each file resolves to (`prettier --find-config-path <file>`, `biome inspect config --path <file>`).
3. Which files are ignored (`prettier --file-info <file>`, Biome `files.includes` plus VCS settings).
4. Which caller wrote the file (editor, hook, CI, or a script).

## Failures

| Failure | Evidence | Cause | Fix |
|---|---|---|---|
| Formatter thrash | Same lines change on every save | Two writers (formatter + lint fix, or two formatters) | One writer per file; order the rest |
| Editor/CI skew | CI fails on files the editor "fixed" | Editor uses a bundled version or different config | Use workspace binary; check `--version` |
| Generated churn | Large diff in `dist`, clients, snapshots | Missing ignore entry | Add ignore; regenerate |
| Ignore not applied | `dist` still formatted | Wrong run directory or wrong ignore syntax | Run from root; verify with `--file-info` |
| Biome ignores nothing | Lockfiles and build output reported | `.gitignore` is not read by default | Set `vcs.useIgnoreFile` or `files.includes` |
| Prettier/ESLint conflict | Stylistic rule reverses format | Overlapping stylistic rules | `eslint-config-prettier`; remove stylistic rules |
| Unstable save loop | Cursor or content jumps | Format-on-save and fix-on-save both run | Disable one, or fix-then-format with a stable config |
| Migration changed style | Many unexpected diffs | Biome defaults differ; options not all migrated | Review `biome.json`; run parity pass |
| Rule preset surprise | Fewer lint errors after migration | `biome migrate eslint` sets preset `none` | Compare rule lists; enable deliberately |
| Config split brain | Different output in two packages | Stray nested config | Remove or document; one root owner |
| Hook bypassed | Unformatted code merged | `--no-verify` or hook absent | Keep CI check authoritative |
| Version drift | Reformat after a patch upgrade | Formatter output changed between versions | Pin; upgrade in an isolated commit |
| Wrong parser | File mangled or skipped | Extension not recognized | Add an override with the correct parser |

## Recovery for a bad mass format

1. Stop the hook or save action.
2. `git restore` the affected files if the change is uncommitted.
3. If committed, revert the formatting commit; do not hand-edit the churn.
4. Fix the ignore or ownership rule.
5. Re-run on a clean tree and inspect `git diff --stat`.

## Reporting a blocked state

If parity cannot be established, report:

- the file types verified and those not verified,
- the versions and config paths involved,
- which check could not be run and why,
- the safe default kept in place.

Do not claim parity because a single sample file matched.
