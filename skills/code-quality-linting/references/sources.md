# Sources

Dated register for `code-quality-linting`. Versions are the latest stable release at the check date unless a row says otherwise. Re-verify before repeating a version-specific claim.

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
| ESLint version support | 10 current; 9 out of active support | 2026-12-09 | https://endoflife.date/eslint |

## Verified facts used in this skill

- ESLint 10 supports flat config only; `.eslintrc` was removed.
- Configuration lookup starts at the linted file and walks upward in ESLint 10.
- Config objects cascade; later objects override earlier ones on conflict.
- `files`/`ignores` use minimatch; objects with only `ignores` are global ignores.
- `defineConfig`, `globalIgnores`, `includeIgnoreFile` are exported from `eslint/config`.
- `linterOptions.reportUnusedDisableDirectives` defaults to `"warn"`; `noInlineConfig` disables inline comments.
- Bulk suppressions live in `eslint-suppressions.json` and apply only to `error` rules.
- `--fix` writes, `--fix-dry-run` previews, `--fix-type` filters, `--max-warnings` sets the warning exit threshold.
- The file cache can be stale for rules that depend on other files, including type-aware rules.
- Typed linting uses `languageOptions.parserOptions.projectService` or `project`.

## Version gates

- ESLint 8: `.eslintrc` only; flat config behind an opt-in. Do not apply flat-config keys.
- ESLint 9: flat config default; legacy still possible via an env switch; cwd-based lookup by default.
- ESLint 10: flat config only; file-relative lookup is the default; `jiti` >= 2.2.0 for TypeScript configs on older Node.
- typescript-eslint majors track ESLint and TypeScript support; check its compatibility matrix before upgrading.
- Plugin versions move independently of ESLint; pin them together in the lockfile.

## Citing rules

Name the tool, version and check date, and link the official documentation. Mark anything not re-verified as unverified. Shareable configs and plugins are dependencies with their own licenses and trust terms; cite the exact package and version rather than copying their content.
