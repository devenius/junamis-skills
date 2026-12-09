# Dead-code sources

## When to load this reference

Load when a claim needs a version, an exact URL, or a distinction between documented behavior and an assumption.

## Check date and version

Checked **2026-12-09**. Version is the `latest` dist-tag read from official npm registry metadata on that date; it is an anchor, not an installed fact.

| Tool | Version | License | Engine | Registry URL |
|---|---|---|---|---|
| Knip | 6.54.0 | ISC | `^20.19.0 \|\| >=22.12.0` | https://registry.npmjs.org/knip/latest |

Knip releases frequently. Do not assert this remains current.

## Sources by claim area

| Claim area | Primary source | URL |
|---|---|---|
| Configuration keys: `entry`, `project`, `paths`, `workspaces`, plugins, ignore options, exports options | Knip docs, *Configuration* | https://knip.dev/reference/configuration |
| Entry file discovery, defaults, `.gitignore` handling | Knip docs, *Entry Files* | https://knip.dev/explanations/entry-files |
| Plugin behavior and plugin tuning | Knip docs, *Plugins* | https://knip.dev/explanations/plugins |
| Production mode and strict mode | Knip docs, *Production Mode* | https://knip.dev/features/production-mode |
| Workspaces, root workspace, `--workspace` filtering | Knip docs, *Monorepos & Workspaces* | https://knip.dev/features/monorepos-and-workspaces |
| Gradual adoption, rules, budgets, suppression choices | Knip docs, *Adopt Knip gradually* | https://knip.dev/guides/adopt-gradually |
| CI behavior, exit code, cache | Knip docs, *Using Knip in CI* | https://knip.dev/guides/using-knip-in-ci |
| Auto-fix scope and limits | Knip docs, *Auto-fix* | https://knip.dev/features/auto-fix |
| Issue types and filters | Knip docs, *Rules & Filters* | https://knip.dev/features/rules-and-filters |
| Release history | Knip releases | https://github.com/webpro-nl/knip/releases |

## Documented vs assumed

Documented and used above:

- Entry files come from defaults, `package.json` fields, plugins, dynamic imports and parsed scripts.
- Custom `entry`/`project` replace the defaults.
- Workspaces are read from four locations; root-level `entry`/`project` are ignored when workspaces exist.
- `--workspace` includes ancestors, dependencies and dependents.
- Production mode uses `!`-suffixed patterns, production plugin entries, the `start` script and `@internal` handling.
- `--strict` implies `--production`.
- `ignoreFiles` affects only unused files; `ignore` suppresses all issue types.
- `rules` severities, `--max-issues`, `--no-exit-code` and the `--fix` scope.
- Knip exits with code 1 when issues remain.

Not asserted: the exact plugin count beyond the docs navigation at the check date, the full issue-type list, or per-framework plugin internals. Read the current docs for those.

## Version-dependent notes

- Knip 6 requires a modern Node runtime; check the engine range before advising.
- Configuration options and issue types change across minors; pin the version and migrate deliberately.
- Dynamic configuration (`knip.ts`) supports regular expressions where JSON does not.
