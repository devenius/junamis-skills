# Triage, baseline and removal

## When to load this reference

Load after a first Knip run, when the report is too large to act on or when a specific report must be proven before deletion.

## A trustworthy baseline

The first run mixes real findings with gaps in Knip's reach. Fix reach first:

1. Read configuration hints. They say a plugin, entry or dependency could not be understood.
2. Tune `entry` and `project` so the analyzed set matches the real project.
3. Fix plugin configuration for tools that are present but not detected.
4. Re-run. Only now does the report describe the codebase.

One unused file hides its exports and dependencies, so files come first.

## Per-issue triage

For each report, gather evidence before deciding.

### Unused files

Questions: Is it imported dynamically or by convention? Is it a migration, seed, script, worker, test fixture, template or generated file? Is it referenced by a string path in configuration?

Actions: add an entry pattern, enable a plugin, or delete the file and run the build and tests.

### Unused dependencies

Questions: Is it imported only in config that Knip did not read? Is it a peer or optional dependency? Is it used by a script, Dockerfile or CI workflow? Is it a native binding loaded indirectly? Is it provided by another package at runtime?

Actions: fix the plugin/entry, move it between `dependencies` and `devDependencies`, or remove it and reinstall with the package manager.

### Unused exports and types

Questions: Is it public API of a published package? Is it imported by another package in the workspace that Knip did not analyze? Is it used only in the same file (`ignoreExportsUsedInFile`)? Is it referenced through a barrel or namespace import? Is it part of a generated declaration?

Actions: unexport, remove, tag as internal/public, or enable `includeEntryExports`/`includeSubpathExports` deliberately for private or self-contained packages.

### Duplicates, enum and namespace members

These are lower-risk but not zero-risk: a duplicate export choice can change which symbol consumers receive. Remove individually and rebuild.

## Suppressions: from worst to best

1. Blanket `ignore` for a path. Hides every issue type. Avoid.
2. `ignoreFiles` for generated paths. Only hides "unused files".
3. `ignoreDependencies` for packages that cannot be detected. Narrow and documented.
4. `ignoreIssues` for specific issue types in specific globs.
5. Tags such as `@internal` or a project-defined `@lintignore`, with `tags` filters.
6. A correct `entry`/`project`/plugin configuration, which removes the false positive instead of hiding it.

Every suppression needs a reason and an owner, recorded next to the config.

## Staged adoption

```jsonc
{
  "rules": {
    "files": "error",
    "dependencies": "error",
    "exports": "warn",
    "types": "warn",
    "duplicates": "off"
  }
}
```

- `warn` prints but does not fail; `error` fails the run.
- Promote a type to `error` only after it reaches zero.
- `--max-issues <n>` is a ratchet: CI fails only above the budget.
- `--no-exit-code` is report-only during triage.
- `--production` first focuses on shipped code; add the default run later.
- `--workspace` scopes a monorepo migration package by package.

## Removal sequencing

Each type can reveal the next, so remove in this order and commit each step:

1. **Files** that are provably unreachable. Build and test.
2. **Dependencies** no longer imported. Reinstall; commit `package.json` and the lockfile together.
3. **Exports and types** no longer consumed internally. Rebuild; decide semver for published packages.
4. **Members and duplicates.** Rebuild.
5. Re-run Knip. Repeat until the baseline or zero.

Do not combine a large removal with a feature change. A removal commit should be reviewable and revertible.

## Auto-fix

`knip --fix` removes unused files (only with `--allow-remove-files`), the `export` keyword from unused exports, unused enum/namespace members, unused dependencies and catalog entries. `--fix-type` limits the types and `--format` formats the result.

Treat the diff as a proposal. Knip's docs warn that the right-hand side of some assignments can have side effects, and that unlisted dependencies and duplicate exports are not fixed. Review, build, test, and prefer `--fix-type` one category at a time.

## Verification after cleanup

```bash
knip
knip --production
<build>
<test>
git diff --stat
```

Confirm the lockfile matches `package.json`, the build resolves every import, and the tests cover the removed paths. If a report cannot be proven safe, keep the code and record the unresolved reference.
