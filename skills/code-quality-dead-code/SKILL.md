---
name: code-quality-dead-code
description: "Find and safely remove unused JavaScript/TypeScript files, exports, types and dependencies with Knip 6: entry-point and workspace configuration, the plugin graph, production vs test modes, false-positive triage, baseline adoption and removal sequencing. Use when a repo has accumulated unused dependencies or exports, a monorepo needs per-workspace hygiene, a first Knip run is too noisy to act on, or a cleanup risks deleting something that is loaded dynamically. Does not own vulnerability scanning or architecture boundaries."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: code-quality
  category: developer-tooling
  kind: capability
---

# Code quality: dead code

## Purpose and activation

Outcome: a trustworthy Knip report, a documented baseline, and a removal sequence that shrinks the codebase without deleting something that is reachable at runtime. Knip finds unused files, dependencies, exports, types, enum/namespace members and duplicate exports; it is an analyzer, not a proof.

Activate when:

- Unused dependencies, exports or files have accumulated and nobody knows which are safe to delete.
- A monorepo needs per-workspace hygiene after packages were split, merged or renamed.
- A first Knip run reports hundreds of issues and the team needs a baseline instead of a bulk delete.
- A package is about to be published and its public exports must be distinguished from dead ones.
- A dependency audit or release cleanup needs a reachability signal.
- Knip reports something that is clearly used at runtime and the false positive must be triaged.

## When not to use

- **Vulnerability advisories, lockfile upgrades, license auditing** → `software-engineering-dependency-management` and `security-auditing`; Knip reports usage, not risk.
- **Bundle size and tree-shaking** → `performance-optimization`; a bundler can eliminate code Knip still sees as exported.
- **Lint rules for unused variables inside a file** → `code-quality-linting`; Knip works across modules and packages.
- **Import boundaries and forbidden dependencies** → `frontend-architecture`, `backend-architecture`, `software-architecture-modular-monolith`.
- **Formatting the resulting diff** → `code-quality-formatting`.
- **Removing a public API intentionally** → that is a versioning and deprecation decision, not dead-code cleanup.

## Project discovery

Establish these facts before running a cleanup:

1. **Knip version and runtime**: `knip --version`; Node must satisfy Knip 6's engine range (`^20.19.0 || >=22.12.0` per the published package).
2. **Package manager and workspaces**: `package.json#workspaces`, `pnpm-workspace.yaml`, Bun/Yarn/Lerna, or a Knip-only workspace list.
3. **Frameworks and file conventions**: Next.js, Vite, Remix, Astro, SvelteKit, NestJS, Storybook, Jest/Vitest, Playwright, ESLint, Prettier, Tailwind; each may have a plugin that supplies entry files.
4. **Entry points**: CLI bins, serverless handlers, scripts, workers, migrations, seed files, cron jobs, test setup, config files, codegen.
5. **Path aliases**: `tsconfig` `paths`, bundler aliases, and Knip `paths` if the alias source is not TypeScript.
6. **Dynamic loading**: computed `import()`, `require(variable)`, worker threads, `child_process`, `new URL(..., import.meta.url)`, module federation, plugin directories.
7. **Generated code and publish surface**: whether generated files are project files or ignored, and whether the package is private or published (this decides if entry exports are public API).
8. **Existing baseline and acceptance criteria**: current issue count, CI gate, budget or ignore list; target zero new issues, a documented baseline, and a removal change that passes build and tests.

## Workflow

### 1. Run once without config

```bash
npx knip
```

Read the top of the report first: unused files hide their exports and dependencies, so the file list is the root of the cascade. Capture the raw output before changing anything.

### 2. Fix configuration hints before deleting

Configuration hints mean Knip could not understand part of the project, not that code is dead. Address hints first, tune `entry`/`project`, then re-run. `treatConfigHintsAsErrors` can make hints fail CI once the baseline is clean.

### 3. Model entry points

Knip discovers entry files from several places, not only an `entry` array:

- Default locations (`{index,cli,main}.{js,cjs,mjs,jsx,ts,cts,mts,tsx}` and `src/...`) and `package.json` fields (`main`, `module`, `browser`, `bin`, `types`, `typings`, `exports`, and imported `imports` targets).
- Plugin entry and config files (framework config, test config, Storybook stories, and so on).
- Dynamic imports, `require()`, `require.resolve()` / `import.meta.resolve()`, `new URL('./file.js', import.meta.url)`, worker constructors, `module.register()`.
- Scripts extracted by the script parser: `package.json` scripts, CI workflow `run` commands, and calls in source such as tagged `$` templates, `node:child_process`, `execa`, `nano-spawn`.

Add missing entries explicitly. Custom `entry`/`project` values replace the defaults rather than merging, so include the defaults you still need.

### 4. Configure workspaces

Knip reads workspaces from `package.json#workspaces`, `pnpm-workspace.yaml#packages`, legacy `workspaces.packages`, and the `workspaces` object in Knip config. The root workspace is `"."`. When workspaces exist, top-level `entry`/`project` are ignored; put them under `"."`.

```jsonc
{
  "workspaces": {
    ".": { "entry": ["scripts/*.ts"], "project": ["scripts/**/*.ts"] },
    "packages/*": { "entry": ["src/index.ts"], "project": ["src/**/*.ts"] }
  }
}
```

Verify with `knip --workspace <name> --debug`. `--workspace` also includes ancestors, dependencies and dependents, so use strict production mode or run from inside the workspace when isolation is required.

### 5. Understand the plugin graph

Each enabled plugin adds entry files and known dependencies for a tool. Override a plugin's `config` or `entry`, force it with `true`, or disable it with `false`; this can be set at root and per workspace. A missing plugin or a wrong config path is a common source of phantom "unused dependency" reports, because Knip never saw the file that imports the package.

### 6. Choose the mode

- **Default**: comprehensive; includes tests, config files, stories and tooling.
- **`--production`**: only `entry`/`project` patterns suffixed `!`, production plugin entries, the `start` script, and ignores exports tagged `@internal`. Test-only references stop counting as usage, so a runtime package used only by tests is reported (it should usually be a devDependency).
- **`--strict`**: implies production; verifies workspace isolation, includes required peer dependencies, and distinguishes dev-only type imports.

Run both modes in CI when both questions matter: "is shipped code clean" and "is the repo clean including tests".

### 7. Triage every report

Work one issue type at a time:

```bash
knip --files
knip --dependencies
knip --exports
```

For each report, prove reachability before acting:

- Search imports and re-exports, including `require`, dynamic import and path aliases.
- Check `package.json` scripts, CI workflows, Dockerfiles, and shell scripts.
- Check runtime/string-based references: plugin directories, route conventions, worker paths, configuration values.
- Check external consumers for published packages.
- Check peer/optional dependencies and native bindings.

Classify: true positive → remove; false positive → fix `entry`/`project`/plugin config; intentional public API → set an explicit exports policy or tag; intentionally kept → a specific documented ignore with a reason and owner.

### 8. Adopt a baseline

Do not chase zero on day one:

```jsonc
{
  "rules": {
    "files": "error",
    "dependencies": "error",
    "exports": "warn",
    "duplicates": "off"
  }
}
```

Stage with `rules` severity, `--max-issues <n>` as a budget, `--no-exit-code` during triage, `--workspace` per package, and `--production` first. Once a type is clean, promote it to `error` so CI blocks regressions. Knip exits with code 1 when issues remain.

### 9. Remove in sequence

Order matters because each step can reveal more:

1. **Unused files** → delete, then run build and tests.
2. **Unused dependencies** → remove from `package.json`, reinstall with the package manager, commit the lockfile change.
3. **Unused exports/types** → remove or unexport, then rebuild; published packages need a semver decision.
4. **Enum/namespace members and duplicates** → remove individually.
5. Re-run Knip; the cascade may surface new issues. Repeat.

Knip's `--fix` can remove files (with `--allow-remove-files`), exports, members, dependencies and catalog entries; `--fix-type` narrows it and `--format` formats the result. Treat the diff as a proposal: review it, run tests, and prefer small commits over one bulk fix.

Keep the baseline, the ignore reasons, and the owner of each suppression in the repo.

## Correctness, security and operations

- **Unused is not unreachable.** Knip's static graph can miss dynamic, string-based, external or runtime-loaded usage. The cost of a false positive (deleting live code) is much higher than a false negative (missing dead code).
- **Exports are contracts.** For a published package, an "unused" export may be consumed by another repo. Check the versioning policy first.
- **Peer and optional dependencies** may be required by consumers even when this repo never imports them.
- **Removing a dependency is a supply-chain change.** Update the lockfile with the package manager; never hand-edit it.
- **Production mode changes the meaning of a report.** A package used only in tests is not dead; it may be misclassified as a runtime dependency.
- **Generated files** should be ignored or excluded deliberately, not deleted because Knip cannot see their importer.
- **CI trust and ignore debt.** Do not gate on a report full of configuration hints; a blanket `ignore` hides every issue type for a path, so prefer `ignoreFiles`, `ignoreDependencies`, tags or `ignoreIssues`.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Phantom unused dependency | Package is imported only in config Knip did not read | Enable/fix the plugin or add the config to `entry` |
| Dynamic import missed | File reported unused but loaded at runtime | Add an entry pattern or documented ignore |
| Workspace config ignored | Root `entry` has no effect | Move it under `"."` |
| Test file inflates production | Production run reports runtime deps | Correct dependency placement; run both modes |
| Bulk delete breaks build | Tests fail after cleanup | Revert; remove one type at a time |
| Public export deleted | Downstream consumers break | Restore; treat exports as API; use semver |
| Baseline never enforced | Issue count grows again | Promote cleaned rule types to `error` |
| Ignore debt | Everyone ignores the report | Replace blanket ignores with specific, owned ones |
| Knip version drift | New issue types or changed defaults | Pin the version and read the changelog before upgrading |

If reachability cannot be established for a reported file, report `blocked` for that item, keep it, and record the unresolved reference instead of deleting it.

## Verification and completion criteria

```bash
knip                    # default mode
knip --production       # shipped code
knip --workspace <pkg> --debug
<project build command>
<project test command>
```

Complete when:

- Configuration hints are resolved or explicitly accepted.
- Each workspace is analyzed, with entry points documented.
- Both default and production reports are at the agreed baseline or zero.
- Every remaining suppression has a specific reason and owner.
- Removed dependencies are reflected in the lockfile, and the build and tests pass.
- Public exports were checked for external consumers before removal.
- Unverified dynamic or external references are listed.

Never claim an evaluation or CI run happened unless it was run and the output was seen.

## Related first-party skills

Load only what the task needs. If a named skill is unavailable, apply this skill's method and record the gap.

- `code-quality` (family) — broad entry when the right child is not yet known.
- `code-quality-linting` — unused variables and imports inside a file.
- `code-quality-formatting` — formatting the removal diff.
- `software-engineering-dependency-management` — auditing or upgrading the dependencies Knip reports.
- `monorepo-workspaces` and `monorepo-structure` — workspace layout that Knip reads.
- `software-engineering-code-review` — reviewing the removal diff for correctness.
- `security-supply-chain` and `security-auditing` — when the question is risk, not reachability.
- `testing` and `testing-unit` — ensuring the test suite actually covers what is removed.

## External recommendations

None. `catalog/external-skills.yaml` contains no verified external skill for Knip at the check date. The official Knip documentation is the primary guidance; if an external recommendation is added later, use its exact ID and treat it as a link, not bundled content.

## Sources

Primary sources with versions and exact URLs are recorded in `references/sources.md`. At check date 2026-12-09: Knip 6.54.0. Knip releases frequently; verify the installed version before relying on an option.

## Reference map

| File | Load when |
|---|---|
| `references/knip-configuration.md` | Entry points, `project`, workspaces, paths, config file formats |
| `references/plugin-graph-and-modes.md` | Plugin behavior, production mode, strict mode, test vs shipped code |
| `references/triage-and-adoption.md` | False positives, baseline, budgets, removal sequencing |
| `references/failure-modes.md` | Diagnosing phantom reports, workspace mistakes and broken cleanups |
| `references/sources.md` | Checking versions, URLs and which claim each source supports |
