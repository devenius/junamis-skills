---
name: code-quality-formatting
description: "Choose, configure and operate a JavaScript/TypeScript formatter: Prettier 3 vs Biome 2, configuration precedence, editor/CI/hook parity, ignore files for generated output, formatter/linter overlap, and migration. Use when formatting thrashes between tools, an editor and CI disagree, generated files get reformatted, or a team is moving from Prettier to Biome or adding a formatter to a repo that has none. Does not own lint rule design or dead-code analysis."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: code-quality
  category: developer-tooling
  kind: capability
---

# Code quality: formatting

## Purpose and activation

Outcome: exactly one formatter owns each file type, configuration resolution is explicit and documented, generated output is excluded, and the editor, pre-commit hook and CI produce the same bytes. Formatting is a mechanical contract, not a matter of taste; the goal is a deterministic, reviewable diff.

Activate when:

- A repository has Prettier 3, Biome 2, or both, and the team needs one owner per file type.
- An editor reformats a file differently from CI, or a "format on save" and a hook fight each other.
- Generated files (build output, clients, snapshots, lockfiles) are being reformatted or reviewed.
- A team is choosing between Prettier and Biome, or migrating from Prettier/ESLint to Biome.
- Stylistic ESLint rules and the formatter disagree, producing alternating diffs.
- A monorepo needs shared formatting config with per-package overrides.
- A formatting-only change is mixed into a feature branch and needs to be split.

## When not to use

- **Lint rule design, plugin ownership, type-aware rules, suppression budgets** → `code-quality-linting`.
- **Unused files, exports and dependencies** → `code-quality-dead-code`.
- **Tailwind class ordering as a product concern** → `tailwindcss-quality`; this skill covers only how the formatter orders classes if a plugin is installed.
- **Architecture boundaries and import rules** → `frontend-architecture`, `backend-architecture`, `software-architecture-modular-monolith`.
- **Reviewing a diff for correctness** → `software-engineering-code-review`; a formatter diff is not a correctness review.
- **Committing the reformat** → the project's `git` workflow; this skill defines the boundary of the change, not the commit mechanics.

## Project discovery

Establish these facts before changing configuration:

1. **Installed tools and versions**: read `package.json` and the lockfile; run `prettier --version` and `biome --version`. Pin exact versions. Prettier 3.x and Biome 2.x are assumed; a different major changes config keys and CLI output.
2. **Config files present**: every `.prettierrc*`, `prettier.config.*`, `"prettier"` key, `biome.json`/`biome.jsonc`, nested configs, `extends` targets, and `.editorconfig`.
3. **Scripts and gates**: `format`, `format:check`, `lint`, `check` scripts; CI jobs; required checks.
4. **Hook wiring**: husky, lint-staged, lefthook, simple-git-hooks, or none; which command runs on staged files.
5. **Editor wiring**: `.vscode/settings.json`, `extensions.json`, and whether the extension uses its bundled formatter or the workspace binary.
6. **Ignore surface**: `.prettierignore`, `.gitignore`, Biome `files.includes` and VCS settings.
7. **File types**: JS/TS/JSX/TSX, JSON/JSONC, CSS/SCSS, Markdown, YAML, GraphQL, HTML, Astro/Vue/Svelte; each may need a different owner.
8. **Generated and vendored output**: `dist`, `build`, `coverage`, `.next`, `node_modules`, lockfiles, snapshots, generated clients, migrations, vendor.
9. **Debt and constraints**: how large a formatting-only diff is acceptable, whether a `.git-blame-ignore-revs` workflow exists, and whether a freeze window applies.

Acceptance criteria to write down: `--check` passes in CI, a second `--write` produces no diff, ignored files are untouched, and editor output equals CI output on a sample file.

## Workflow

### 1. Inventory before choosing

List every formatter and config. Do not add a second formatter until the first one's ownership is understood. If both exist, record which file types each currently handles.

### 2. Assign one owner per file type

| Situation | Reasonable default |
|---|---|
| JS/TS plus many other languages and plugins | Prettier 3 |
| JS/TS/JSON/CSS/GraphQL, speed matters, lint already uses Biome | Biome 2 |
| Existing Prettier setup, no lint migration planned | Keep Prettier |
| Prettier for unsupported languages, Biome for JS/TS | Allowed only with explicit per-type ownership |
| Very large repo, format-on-save latency is a complaint | Biome 2, after a parity check |

Never run both formatters on the same file. Mixed ownership is a boundary, not an overlap.

### 3. Make configuration resolution explicit

**Prettier** resolves configuration from the formatted file upward, stopping at the first config found. It supports a `"prettier"` key, `.prettierrc` variants, and `prettier.config.*`; there is intentionally no global config. `.editorconfig` is read and then overridden by Prettier config. Keep exactly one config per project and document it.

**Biome** reads `biome.json`/`biome.jsonc`, supports nested configs with `"root": false`, and merges `extends` left-to-right with the current file applied last. Use `"extends": "//"` in a nested config to inherit the root. `biome inspect config` shows the resolved result.

In a monorepo, prefer one root config plus narrow per-package overrides over many independent configs. Record which file wins for each package.

### 4. Define ignore boundaries

- **Prettier**: `.prettierignore` uses gitignore syntax. Prettier also follows a `.gitignore` in the directory it runs from, and always skips VCS directories and `node_modules`. Patterns are relative to the ignore file.
- **Biome**: exclusion is `files.includes` with negation, or force-ignore patterns beginning `!!`. Biome does **not** read `.gitignore` unless `vcs.enabled` and `vcs.useIgnoreFile` are set.

Explicitly ignore generated output, lockfiles, snapshots, vendor directories, coverage and build artifacts. Ignoring a file is cheaper and safer than formatting it and reviewing the churn.

### 5. Align editor, hook and CI

- Pin the formatter in the workspace and make the editor use the workspace binary, not its bundled copy.
- The hook should format only staged files, with the same version and config as CI.
- CI should run a read-only check (`prettier --check .` or `biome ci .`), never `--write`.
- Define the order of format-on-save and lint autofix; two tools rewriting the same buffer cause unstable saves.

### 6. Resolve formatter/linter overlap

With Prettier, turn off stylistic ESLint rules that conflict, using `eslint-config-prettier`. Prefer running Prettier directly over embedding it as a lint rule: the Prettier docs note that `eslint-plugin-prettier` is slower, noisier in the editor, and an extra layer that can break. With Biome, the formatter, linter and assist actions are separate but invoked together by `biome check`; keep each concern configured explicitly.

### 7. Establish a clean baseline

Run `--write` once across the owned files in a formatting-only commit. Add the commit to `.git-blame-ignore-revs`. Do not mix it with logic changes. Then enforce `--check` in CI, and only afterwards add the hook.

### 8. Migrate deliberately

When moving to Biome:

```bash
npx biome migrate prettier --write
npx biome migrate eslint --write
# optional, only after reviewing defaults:
npx biome migrate eslint --write --include-inspired
npx biome migrate eslint --write --include-nursery
```

Migration imports settings and ignore patterns, but Biome's defaults differ from Prettier's, so the command writes options explicitly to preserve output. It merges into an existing config and, for ESLint, sets the rule preset to `none` so only explicitly migrated rules run. Review the resulting `biome.json`; do not delete Prettier or ESLint until a parity run and the tests pass.

### 9. Verify and hand off

Run the check, run the formatter twice, confirm ignored files are untouched, and confirm the hook and editor agree. Document the owner per file type and the upgrade policy.

## Correctness, security and operations

- **Formatting is not correctness.** A reformat can hide a semantic change; keep it in its own commit and re-run tests after migration.
- **Generated code is regenerated, not formatted.** If a generated file is wrong, fix the generator.
- **`--write` is destructive.** Scope it with an ignore file and a clean working tree first; review `git diff --stat` after.
- **Version drift changes output.** Patch releases can change formatting; pin the version and upgrade intentionally.
- **CI must not rewrite.** A check that auto-formats hides the failure and creates unreviewed changes.
- **Hook bypass is not a fix.** `--no-verify` skips the gate; the same check should still run in CI.
- **Monorepo config drift.** A package with its own config can silently diverge from the root.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Two formatters own one file | Alternating diffs on every save | Assign one owner per file type |
| Editor uses bundled version | CI fails on files the editor "fixed" | Point the editor at the workspace binary |
| Generated output formatted | Huge unrelated diff | Add to ignore; regenerate |
| Prettier/ESLint conflict | Stylistic rules undo the formatter | Add `eslint-config-prettier`; drop stylistic rules |
| Biome ignores nothing | `dist` and lockfiles in the report | Set `files.includes` or enable VCS ignore |
| Wrong run directory | `.gitignore` patterns not applied | Run from the project root or use explicit ignore paths |
| Baseline mixed with a feature | Unreviewable PR | Split into a formatting-only commit |
| Migration trusted blindly | Rule preset `none`, missing rules | Review `biome.json`, run tests, compare output |
| Format-on-save loop | Save produces new changes each time | Fix tool order and disable one writer |

If a parity check cannot be completed, report `blocked` with the unverified file types and keep the old formatter in place.

## Verification and completion criteria

Run and record actual output:

```bash
# Pick ONE formatter as owner per file set. Never run both on the same files.
prettier --check .          # owner check (or: biome ci . for a Biome-owned set)
git status --short         # must be clean: a check never writes
# Idempotence: a second OWNER write must produce no diff
prettier --write .
git status --short
```

Complete when:

- One formatter owns each file type and the ownership is documented.
- `--check` (or `biome ci`) passes in CI.
- A second `--write` produces an empty diff.
- Ignored generated files are unchanged.
- Editor, hook and CI use the same version and config.
- The baseline reformat is an isolated commit and tests pass after migration.
- Unverified file types and the residual risks are stated.

Never report that a check passed unless it was run and its output was seen.

## Related first-party skills

Load only what the task needs. If a named skill is unavailable, apply this skill's method and record the gap.

- `code-quality` (family) — when the task is broad and the right child is not yet known.
- `code-quality-linting` — when the conflict is a lint rule, not formatting.
- `code-quality-dead-code` — when cleanup also removes unused code.
- `software-engineering-code-review` — when a formatting diff must be reviewed for correctness.
- `monorepo-workspaces` and `monorepo-structure` — when config is shared across packages.
- `github-actions-workflows` — when the CI gate is being added or changed.
- `tailwindcss-quality` — when class ordering is part of the formatting decision.
- `frontend-architecture` and `backend-architecture` — when style rules encode boundary policy.

## External recommendations

None. `catalog/external-skills.yaml` has no verified external skill for Prettier, Biome or Knip at the check date, and the official docs are the primary guidance. If an external recommendation is later added, use its exact ID and treat it as a link, not bundled content.

## Sources

Primary sources with version and check date are recorded in `references/sources.md`. At check date 2026-12-09: Prettier 3.10.2, Biome 2.6.10. Version-dependent behavior is marked where it appears; verify the installed version before relying on an option name.

## Reference map

| File | Load when |
|---|---|
| `references/tool-selection.md` | Choosing Prettier or Biome, or deciding mixed ownership |
| `references/configuration-and-ignores.md` | Config precedence, nested configs, ignore files, editor/CI/hook parity |
| `references/migration.md` | Moving Prettier/ESLint to Biome, or adding a formatter to legacy code |
| `references/failure-modes.md` | Diagnosing thrash, skew, generated-file churn or an unstable save loop |
| `references/sources.md` | Checking versions, URLs and which claim each source supports |
