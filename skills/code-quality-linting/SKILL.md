---
name: code-quality-linting
description: "Design, migrate and review ESLint configuration for JavaScript and TypeScript: flat config composition, shareable configs, plugin and rule ownership, type-aware rules, per-directory overrides, the eslint-disable budget, autofix review, and CI or pre-commit execution. Use when a rule does not fire, configs conflict or duplicate, a legacy .eslintrc must move to flat config, typed linting is slow or wrong, or suppressions have grown without an owner. Assumes ESLint 10 but records the installed version before advising."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: code-quality
  category: developer-tooling
  kind: capability
---

# Code quality: linting

## Purpose and activation

Outcome: one composed ESLint configuration with a clear owner per rule set, a resolved config that matches the files it should, a bounded suppression budget, and an execution path that fails on new violations without hiding old ones.

Activate this skill when:

- A rule that should fire does not, or fires in one directory and not another.
- Two configs or plugins set the same rule, or a shareable config overrides local policy.
- A project must migrate from `.eslintrc` to flat config, or from ESLint 8/9 to ESLint 10.
- Type-aware linting is being introduced, is too slow, or reports "parserOptions.project" style errors.
- `eslint-disable` comments, ignore files or suppressions files have accumulated without review.
- Autofix output is landing unreviewed, or a pre-commit hook and CI disagree.
- You must decide which rules belong to ESLint and which belong to a formatter.

The deliverable is a reviewed config and execution plan. The user installs packages, edits source, commits and merges.

## When not to use

| Task | Use instead |
|---|---|
| Choose between Prettier and Biome, or resolve formatter precedence | `code-quality-formatting`; this skill disables layout rules but does not own the formatter. |
| Find unused files, exports or dependencies | `code-quality-dead-code`; ESLint's `no-unused-vars` is not a project-level dead-code analysis. |
| Design the overall quality loop, ownership model or baseline policy | `code-quality`; this skill implements the linting part. |
| Decide architecture boundaries or import direction | `frontend-architecture`, `backend-architecture` or `software-architecture-modular-monolith`; this skill can enforce a decided boundary. |
| Review a diff for correctness | `software-engineering-code-review`; a clean lint is not a correctness verdict. |
| Configure workspace globs or package catalogs | `monorepo-workspaces`. |
| Write workflow YAML, matrices or cache keys | `github-actions-workflows`; this skill defines the command, not the workflow engine. |
| Triage a dependency advisory in a plugin | `software-engineering-dependency-management` and `security-supply-chain`. |
| Run `eslint --fix` on the user's branch, install packages or push | The user performs these actions. |

## Project discovery

Read the repository read-only. Record each answer with its source file.

| Area | What to find |
|---|---|
| ESLint version | `eslint --version`, the lockfile entry, and whether the project uses flat config or `.eslintrc`. |
| Config files | `eslint.config.*`, legacy `.eslintrc*`, `extends` chains, shareable config packages, and per-directory configs. |
| Language and parser | JavaScript or TypeScript, JSX, parser, `parserOptions`, `projectService` or `project`, and the TypeScript version. |
| Plugins | Every plugin, its version, its namespace, and whether it ships a recommended config. |
| Rules | Which rules are enabled, at what severity, by which config object, and which are duplicated or contradicted. |
| Ignores | Global ignores, per-object ignores, `.eslintignore`, generated and vendored directories. |
| Scripts and CI | `package.json` scripts, hook config, workflow command, cache flags, and whether the job is required. |
| Suppressions | Inline disables by rule and file, `eslint-suppressions.json`, and who reviews them. |
| Editor | The extension and version that lints on save, and whether it matches CI. |
| Acceptance | The command and evidence that closes the task, and who approves a new blocking rule. |

Confirm the installed major before describing behavior. ESLint 10 removed the legacy config format; ESLint 8 projects still use it.

## Workflow

1. **Pin the version and format.** Record the ESLint major and whether the project is flat or legacy. Do not mix advice for the two. In ESLint 10, flat config is the only supported format and config lookup starts at the linted file and walks upward.
2. **Read the resolved config, not just the source.** Use `--print-config <file>` or the config inspector (`--inspect-config`) for one file per directory. The resolved object is the truth; the imported array is only intent.
3. **Map ownership.** Assign each rule group to an owner: core correctness, framework, import/boundary, accessibility, testing, and formatter-owned layout. A rule with two owners will drift.
4. **Compose deliberately.** Order config objects from general to specific. Use `defineConfig`, `extends` for shareable/plugin configs, and `globalIgnores` for global ignores. Remember that later objects override earlier ones on conflict.
5. **Apply per-directory overrides.** Scope a config object with `files` (and `basePath` where supported) instead of relying on file order. Test overrides with a file from each directory.
6. **Add type-aware rules on purpose.** Use `projectService: true` (or an explicit `project`) only for files covered by a tsconfig. Keep a non-typed config for config files, tests outside the project and generated code. Measure the time cost.
7. **Bound suppressions.** Every inline disable names the rule, a reason and a removal condition. Prefer line scope over file scope. Use the suppressions file for a bulk baseline, and prune it. Enable unused-directive reporting.
8. **Review autofix.** Run `--fix` in a separate commit, inspect the diff and rerun the full test suite. Never push fixes to a protected branch unreviewed.
9. **Wire execution.** Fast autofixable rules in a pre-commit hook; the full run in CI as a required check with `--max-warnings` set deliberately. Keep the cache caveat for cross-file rules in mind.
10. **Report.** State the resolved config per directory, rule ownership, suppression count and budget, the exact commands and versions, and what remains unexecuted. Never claim a lint or CI run happened.

### Flat config essentials

- Config file names include `eslint.config.js`, `.mjs`, `.cjs`, `.ts`, `.mts` and `.cts`; JavaScript files take precedence over TypeScript ones when several exist.
- Export an array of config objects. Objects without `files`/`ignores` apply to files matched by other objects.
- `files` and `ignores` use minimatch syntax relative to the config file (or `basePath`).
- An object with only `ignores` (and optionally `name`) acts as global ignores; use `globalIgnores()` to make that explicit.
- Cascading objects merge: later objects override earlier ones for the same rule, and `languageOptions.globals` merge.
- `linterOptions.reportUnusedDisableDirectives` defaults to `warn`; `noInlineConfig` disables all inline comments.

### Rule ownership

| Group | Typical owner | Examples |
|---|---|---|
| Core correctness | ESLint core via `js/recommended` | `no-undef`-class errors, `no-unused-vars` |
| Language and type semantics | typescript-eslint | floating promises, unsafe assignments |
| Framework conventions | Framework plugin | hooks rules, framework-specific rules |
| Import and boundary | Architecture plugin | restricted imports, layer direction |
| Accessibility | Accessibility plugin | missing labels and roles |
| Testing | Testing plugin | focused tests, assertion rules |
| Layout | Formatter | quotes, semicolons, indentation, line width |

If a layout rule is enabled in ESLint and the formatter also owns it, disable it in ESLint. Do not run two authorities on the same concern.

### Per-directory overrides

Use overrides to reflect real environment differences: test files get test globals, browser code gets browser globals, server code gets Node globals, generated code is ignored rather than exempted rule by rule. Do not use overrides to silently weaken rules in a directory one file struggles with; fix that file or record a narrow exception.

### Type-aware rules

- Prefer `projectService: true` over hand-maintained `project` lists.
- Include only files that the tsconfig covers; config files and out-of-project tests usually need a separate non-typed config object.
- Typed rules are slower. Measure before enabling a large set, and keep them off the pre-commit hook if the hook becomes unusable.
- Typed results depend on other files, so the file cache can be stale. Run them without the cache when accuracy matters.

### Suppression budget

- Inline: rule name, reason, owner or ticket, and an expiry. `eslint-disable-next-line` is preferred over a file-wide block.
- Bulk: `eslint-suppressions.json` records existing violations for rules set to `error`; commit it, review changes to it, and prune it. It does not suppress `warn` rules.
- Report the total count in CI and fail when the budget is exceeded.
- Never disable a security-relevant rule without a documented risk acceptance from the security owner.

### Autofix and execution

- `--fix` writes to disk; `--fix-dry-run` previews. Review the diff before committing.
- `--fix-type` limits fixes to `problem`, `suggestion`, `layout` or `directive`; use it to separate mechanical layout from semantic suggestions.
- `--max-warnings 0` makes any warning fail; `--quiet` hides warnings but still runs warn-level rules when combined with `--max-warnings`.
- `--cache` speeds up repeat runs but can return stale results for rules that depend on other files, including type-aware and import-resolution rules.
- The hook and CI must use the same ESLint, plugin and Node versions.

## Correctness, security and operations

- **Correctness:** the resolved config for a representative file is the contract. A rule that applies only to `.js` but not `.ts`, or only above a directory, is a silent gap. Add a failing fixture for each critical rule.
- **Security:** ESLint is a static style and correctness aid, not a security boundary. Plugin packages and shareable configs execute code at lint time and are supply-chain dependencies; pin them and review new ones. Do not disable security rules to make a build pass.
- **Performance:** typed linting can dominate CI time. Measure, scope it to covered files, and cache safely. Do not let a hook grow past a few seconds.
- **Operations:** pin versions, keep one config source, avoid per-directory configs unless the directory is a real project boundary, and record the exact command in CI logs.
- **Version-dependent advice:** flat config and the lookup algorithm differ between ESLint 8, 9 and 10. Mark any claim that depends on the major.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Rule never fires | Config object does not match the file | Inspect the resolved config; add a failing fixture; fix `files`/order. |
| Duplicate plugin namespaces | Two plugins registered as the same name, one wins | Give each a unique namespace and check the resolved config. |
| Shareable config overrides local policy | Local rule silently reverted | Place local objects after the shared one; assert with `--print-config`. |
| Legacy config half-migrated | Some files use `.eslintrc`, others flat config | Finish the migration or pin the old major; never run both in one tree. |
| Typed rule parse error | File not in a tsconfig | Add it to the project or give it a non-typed config. |
| Typed lint is too slow | Whole-project build on every file | Measure, scope with `projectService`, drop the cache for accuracy, move to CI. |
| Suppression creep | Disable count rises every sprint | Budget, owner, expiry, unused-directive reporting. |
| Unreviewed autofix | Semantic change in a "chore" commit | Split fix commits, review the diff, rerun tests. |
| Hook and CI disagree | Different versions or args | One command, pinned versions, same Node. |
| Stale cache | A dependency change is missed | Disable the cache for cross-file rules or key it on the lockfile. |
| Infinite fix loop | Two rules rewrite each other | Keep the layout rule in one authority; use `--fix-dry-run` to see the oscillation. |

If the resolved config or an installed version cannot be determined, report `blocked` with the exact missing input instead of guessing.

## Verification and completion criteria

Use the project's own commands; listing them does not mean they were executed.

- `eslint --version` and the plugin versions from the lockfile.
- `eslint --print-config path/to/file.ts` for one file per directory.
- `eslint .` clean run, then `eslint . --fix`, then `eslint .` again; the second run must be clean and the fix idempotent.
- A deliberate failing fixture per critical rule.
- The suppressions count before and after, and an unused-directive report.
- The hook and CI commands compared side by side.

Complete when:

1. One config source and one ESLint major are recorded and pinned.
2. The resolved config matches every directory's intent, verified per directory.
3. Every rule group has an owner, and formatter-owned layout rules are disabled in ESLint.
4. Type-aware scope is justified, measured and separated from non-typed files.
5. The suppression budget is documented and enforced, with owner and expiry.
6. The hook and CI run the same versions and command shape.
7. Every install, fix, commit, push and CI run remains explicitly unexecuted.

## Related first-party skills

- `code-quality` — the family loop, ownership model and baseline policy this capability implements.
- `code-quality-formatting` — formatter choice and precedence; load it to resolve layout overlap.
- `code-quality-dead-code` — project-level unused analysis beyond `no-unused-vars`.
- `software-engineering-code-review` — correctness review of the source the linter flags.
- `frontend-architecture`, `backend-architecture`, `software-architecture-modular-monolith` — boundary decisions that import rules enforce.
- `monorepo-workspaces` — where a shared config package lives and how it is versioned.
- `github-actions-workflows` — the CI job that runs the command.
- `security-supply-chain` and `software-engineering-dependency-management` — plugin trust and upgrades.

If a named skill is unavailable, apply this skill's method and record the gap.

## External recommendations

None. No external agent skill for ESLint configuration was verified at the check date. Shareable config packages are ordinary npm dependencies, not bundled recommendations; if the project uses one, cite its exact package name and version and review its resolved output. The first-party fallback is this skill, its references and the ESLint and typescript-eslint documentation.

## Sources

All versions were current at the check date. Re-verify before a version-specific claim.

- ESLint 10.16.0 (npm `latest`, checked 2026-12-09) — flat config, ignores, suppressions and CLI: https://eslint.org/docs/latest/use/configure/configuration-files, https://eslint.org/docs/latest/use/configure/ignore, https://eslint.org/docs/latest/use/suppressions, https://eslint.org/docs/latest/use/command-line-interface, https://registry.npmjs.org/eslint/latest.
- ESLint v10 migration guide (checked 2026-12-09) — legacy config removal and the file-relative lookup algorithm: https://eslint.org/docs/latest/use/migrate-to-10.0.0.
- ESLint shareable configs (checked 2026-12-09): https://eslint.org/docs/latest/extend/shareable-configs.
- typescript-eslint 8.75.0 (docs checked 2026-12-09) — typed linting with `projectService`: https://typescript-eslint.io/getting-started/typed-linting/.
- ESLint version support (checked 2026-12-09) — ESLint 10 current, ESLint 9 out of active support: https://endoflife.date/eslint.

## Reference map

| File | Load when |
|---|---|
| [Flat config](references/flat-config.md) | You are composing config objects, debugging precedence or migrating from `.eslintrc`. |
| [Rules and plugins](references/rules-and-plugins.md) | You are choosing rule ownership, adding a plugin, scoping overrides or enabling typed rules. |
| [Suppressions](references/suppressions.md) | You are designing the disable policy, using the suppressions file or setting a budget. |
| [CI and hooks](references/ci-and-hooks.md) | You are wiring pre-commit and CI execution, caching, autofix review or warning thresholds. |
| [Sources](references/sources.md) | You need the dated register, version gates or the rule for citing ESLint behavior. |
