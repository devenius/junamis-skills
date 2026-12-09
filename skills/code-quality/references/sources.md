# Sources

Dated register for the `code-quality` family. Versions are the latest stable release at the check date unless a row says otherwise. Confirm the installed version before repeating any version-specific claim.

| Item | Version at check | Checked | Primary source |
|---|---|---|---|
| ESLint | 10.16.0 | 2026-12-09 | https://registry.npmjs.org/eslint/latest |
| ESLint configuration files | current docs | 2026-12-09 | https://eslint.org/docs/latest/use/configure/configuration-files |
| ESLint ignore files | current docs | 2026-12-09 | https://eslint.org/docs/latest/use/configure/ignore |
| ESLint bulk suppressions | current docs | 2026-12-09 | https://eslint.org/docs/latest/use/suppressions |
| ESLint CLI reference | current docs | 2026-12-09 | https://eslint.org/docs/latest/use/command-line-interface |
| ESLint v10 migration | current docs | 2026-12-09 | https://eslint.org/docs/latest/use/migrate-to-10.0.0 |
| ESLint shareable configs | current docs | 2026-12-09 | https://eslint.org/docs/latest/extend/shareable-configs |
| typescript-eslint | 8.75.0 | 2026-12-09 | https://typescript-eslint.io/getting-started/typed-linting/ |
| Prettier | 3.10.2 | 2026-12-09 | https://prettier.io/docs |
| Biome | 2.6.10 | 2026-12-09 | https://biomejs.dev |
| Knip | 6.54.0 | 2026-12-09 | https://knip.dev |
| ESLint version support | ESLint 10 current; 9 out of active support | 2026-12-09 | https://endoflife.date/eslint |

## Verified facts used in this skill

- ESLint 10 supports flat config only; the legacy `.eslintrc` format was removed in v10.
- In ESLint 10, config lookup starts from the linted file's directory and searches upward (RFC120), which matters in monorepos.
- `linterOptions.reportUnusedDisableDirectives` defaults to `"warn"`; `noInlineConfig` can disable inline comments.
- Bulk suppressions are stored in a committed `eslint-suppressions.json` and are only applied to rules set to `error`.
- The file cache can return stale results for rules whose outcome depends on other files, including type-aware rules.
- `--max-warnings` turns warnings into a non-zero exit above a threshold; `--quiet` hides warnings but still runs warn-level rules when combined with `--max-warnings`.

## Version gates

- ESLint 8 projects use `.eslintrc`; do not describe flat-config keys as if they apply there.
- ESLint 9 projects can still use flat config but differ in default lookup behavior and in support status.
- typescript-eslint major versions track ESLint and TypeScript support; check the compatibility matrix before upgrading.

## Citing rules

State the tool, the version and the check date, and prefer the official documentation URL over a blog. Mark anything not re-verified as unverified. External configuration packages are dependencies with their own licenses and trust terms; cite the exact package and version rather than copying their content.
