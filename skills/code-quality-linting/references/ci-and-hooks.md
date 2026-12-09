# CI, hooks and autofix

## Division of labor

| Layer | Command shape | Purpose |
|---|---|---|
| Editor | Lint and format on save with the pinned binaries | Immediate feedback |
| Pre-commit | `eslint --fix` on staged files | Catch cheap mistakes |
| Pull request CI | `eslint . --max-warnings <n>` | Required gate, full tree |
| Default branch | Same as PR, plus scheduled jobs | Post-merge protection |

Hooks can be skipped (`--no-verify`) and are not a gate. CI is.

## Warning thresholds

- `--max-warnings 0` makes every warning blocking. Use it once the baseline is zero or when warnings are meant to be errors.
- A positive number allows a decaying budget; lower it over time.
- `--quiet` hides warnings but still executes warn-level rules when combined with `--max-warnings`, so the threshold continues to work.
- With no `--max-warnings`, exit status is zero when only warnings are present. Do not mistake that for a clean run.

## Caching

`--cache` stores per-file results and skips unchanged files. It keys on the file and the configuration, not on other files a rule depends on.

- Safe for self-contained rules.
- Unsafe for type-aware rules, import-resolution rules and anything that reads another file: a change in an unchanged file's dependency may go unreported.
- Key the cache location on the environment and never share a cache between branches with different configs.
- When in doubt for a release gate, run without the cache.

## Autofix review

`--fix` edits files. Treat the output as a code change.

1. Run `--fix` on a clean tree.
2. Inspect `git diff` for deleted guards, changed control flow and removed comments.
3. Run the full test suite.
4. Split the fix into its own commit, separate from behavior changes.
5. Never let a bot push fixes directly to a protected branch; open a reviewed pull request.

Use `--fix-dry-run --format json` to preview fixes without writing, and `--fix-type layout` or `problem` to separate mechanical layout from potentially semantic suggestions.

## The pre-commit hook

- Keep it under a few seconds: lint staged files only, use `--fix`, and do not run typed rules if they are slow.
- Pin the ESLint, plugin and Node versions in the same lockfile as CI.
- Print the ESLint version when it fails, so a version mismatch is visible.
- Do not block on warnings in the hook if CI is the policy gate; do block on errors.
- Allow an explicit bypass for emergencies, but make CI catch the same issue.

## The CI job

- One aggregate job is the required check; a matrix must aggregate so a skipped leg cannot pass.
- Do not path-filter a required quality job.
- Pin the Node and package versions; install from the frozen lockfile.
- Upload the lint report as an artifact.
- Print `eslint --version` and the resolved config summary in the log.
- Keep the CI command identical to the documented local command, except for concurrency and file scope.

## Editor parity

- One lint extension enabled, using the workspace binary.
- The same config file is discovered from the same root.
- The editor's TypeScript version matches the project's when using typed rules.
- Document the expected save behavior.

## Troubleshooting matrix

| Symptom | Check |
|---|---|
| Hook passes, CI fails | Versions, Node, args, cached files, staged-only scope |
| CI passes, editor shows errors | Different config root, extension version or binary |
| Fix loop between two rules | Disable the layout rule in ESLint; let the formatter own it |
| Timeout in CI | Typed rules, no changed-files split, cold cache |
| Cache hides an error | Rerun without `--cache` |
| Warnings never fail the build | Missing `--max-warnings` |
