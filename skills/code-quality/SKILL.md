---
name: code-quality
description: "Design and review the everyday code-quality loop across a repository: which linter, formatter and dead-code tool run, who owns each rule, where they run in CI and hooks, how a baseline is adopted and burned down, and when a suppression is allowed. Use when checks are noisy, disagree or silently do nothing, when a new rule or tool must be adopted without a thousand-violation pull request, or when nobody can name the authoritative config. Selects code-quality-linting, code-quality-formatting and code-quality-dead-code; it does not own language style guides or architecture boundaries."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: code-quality
  category: developer-tooling
  kind: domain
---

# Code quality

## Purpose and activation

Outcome: one authoritative configuration per concern, one fast local command and one required CI check, a baseline that only shrinks, and a suppression policy with an owner and an expiry. Code quality is a feedback loop with owners, not a pile of tools.

Activate this skill when:

- Lint, format or dead-code checks disagree, duplicate each other, or silently do nothing.
- A new rule, plugin or tool must be adopted in a large codebase without a megadiff.
- `eslint-disable` comments, ignore files or baseline entries have accumulated with no owner or expiry.
- CI is slow, flaky or noisy, or autofix output is committed without review.
- Nobody can say which config file is authoritative, or two directories enforce different rules by accident.
- You must choose among the `code-quality` children for a specific task.

The deliverable is a reviewed configuration and a rollout plan. The user installs packages, edits source, commits and merges after review.

## When not to use

| Task | Use instead |
|---|---|
| Decide architecture boundaries, module ownership or allowed import direction | `frontend-architecture`, `backend-architecture` or `software-architecture-modular-monolith`; this family enforces a boundary once it is decided. |
| Review a diff for correctness, error handling or contract regressions | `software-engineering-code-review`; lint findings are not a correctness review. |
| Configure workspace globs, catalogs, hoisting or lockfile ownership | `monorepo-workspaces`; this family owns the quality config, not the package manager. |
| Write or debug workflow YAML, caching, matrices or required-check wiring | `github-actions-workflows`; this family decides what should run, not how the workflow engine executes it. |
| Choose formatter rules, precedence or migration between Prettier and Biome | `code-quality-formatting`. |
| Design ESLint flat config, plugin ownership or per-directory overrides | `code-quality-linting`. |
| Find unused files, exports or dependencies | `code-quality-dead-code`. |
| Triage a dependency advisory or perform one deliberate upgrade | `software-engineering-dependency-management`. |
| Run the repository's tools, push branches or change branch protection | The user performs these actions. |

## Project discovery

Read the repository read-only before proposing anything. Record each answer with its source file.

| Area | What to find |
|---|---|
| Languages and versions | Languages in the tree, runtime versions, TypeScript version, and any generated or vendored code. |
| Existing tools | Linter, formatter, dead-code tool, import sorter, spell checker, commit-time hooks, and each installed version. |
| Configuration | Every config file and its precedence, extends chains, per-directory overrides, ignore files, and which one actually wins. |
| Commands | `package.json` scripts, task-runner targets, Makefiles, pre-commit config, and the exact command CI runs. |
| CI and gates | Workflow files, triggers, path filters, cache keys, required checks, and whether the quality job can block a merge. |
| Editor parity | Editor settings and extensions that format or fix on save, and whether they use the same versions as CI. |
| Baseline and suppressions | Inline disables, disable counts by rule, suppressions files, ignore entries, and who reviews them. |
| Ownership | Who owns each config, who approves a rule change, and which team owns a failing check. |
| Constraints | Offline installs, license policy, runtime budget, generated-file rules, and whether autofix may touch a branch. |
| Acceptance | The command output and review evidence that closes the task, and who approves a new blocking rule. |

Do not infer a passing state from a badge. A green check proves only that the configured command ran on that commit.

## Workflow

1. **Inventory and version.** List every tool, config and command, with versions and the file that proves each. Two linters or two formatter versions in one repo produce different results from the same source.
2. **Assign one owner per concern.** Linting, formatting, dead code, import order and editor behavior each need one authoritative config and one accountable owner. Overlap is a bug to resolve, not a feature to keep.
3. **Decide the order.** Format first, then lint, then dead code. A formatter that rewrites layout after linting creates churn and can invalidate lint fixes. Make the order explicit in the local and CI commands.
4. **Run clean once.** Execute the current commands without the cache, capture the full output and count violations by rule and by directory. This number is the baseline, not a verdict.
5. **Adopt a baseline, then ratchet.** Enable a rule at `error` with the existing violations suppressed through the tool's baseline mechanism, or start at `warn` with a tracked count. Commit to reducing it; a baseline that never shrinks is a permanent mute.
6. **Set the suppression policy.** Every inline disable needs the rule name, a reason and a removal condition. Prefer the narrowest scope. Review the suppressions file like code. Expire suppressions.
7. **Place the checks.** Fast autofixable checks in a pre-commit hook; the full, uncached check in CI as a required aggregate job. Never let an autofix commit bypass review, and never gate on a cached result for rules that depend on other files.
8. **Select the right child.** Route rule/tooling specifics to `code-quality-linting`, formatter choice and precedence to `code-quality-formatting`, and unused files/exports/dependencies to `code-quality-dead-code`. Keep this skill at the level of the loop and its contracts.
9. **Roll out reversibly.** Land config, then baseline, then the CI gate, one reviewable step at a time. Keep the old command working until the new one is verified.
10. **Report.** State the authoritative configs, the baseline count, the suppression budget, the CI placement and every command left to the user. Never claim a tool or CI job ran.

### The loop and its order

| Stage | Question | Typical owner |
|---|---|---|
| Format | Is layout deterministic and independent of the author? | `code-quality-formatting` |
| Lint | Does the code violate a rule the team chose to enforce? | `code-quality-linting` |
| Dead code | Is a file, export or dependency unreachable or unused? | `code-quality-dead-code` |
| Editor | Does save-on-format match CI exactly? | The project's editor config |

A loop is healthy when the same input produces the same output locally and in CI, and when `check` and `fix` are idempotent: running `fix` twice changes nothing the second time.

### Ownership boundaries

- **Tool config owner** maintains the shared config package and its version.
- **Rule policy owner** approves adding, removing or downgrading a rule, and owns the baseline.
- **Code owner** fixes violations in their paths and reviews suppressions there.
- **Platform owner** owns the CI job, cache and required-check wiring.

If one person or team holds all four in a large repository, the baseline grows because nobody is accountable for shrinking it. Name the split explicitly.

### CI placement

| Check | Where | Why |
|---|---|---|
| Format and autofixable lint on changed files | Pre-commit hook | Cheap feedback before a push; never the only gate. |
| Full lint, format check and dead code | CI on pull request and default branch | Required aggregate check; runs the pinned versions. |
| Type-aware or cross-file rules | CI without the file cache | Cached results can be stale when a dependency changes. |
| Dependency and config changes | CI with a lockfile-aware cache key | A changed config must invalidate the cache. |

A path-filtered quality job leaves its required check pending on an unrelated pull request. Either run the aggregate check always or accept that it is not required.

### Baseline adoption

1. Count violations per rule and per directory; save the output.
2. Enable high-value rules first: correctness and security rules before style.
3. Suppress existing violations mechanically (baseline file or bulk suppressions), not with hand-written disables.
4. Fail on new violations immediately.
5. Schedule burn-down by directory or rule, with a named owner and a target date.
6. Re-measure after each step and record the delta.

### Suppression policy

- Allowed: a verified false positive, a deliberate exception with a reason, or a rule that cannot apply to generated code (which should be ignored instead).
- Not allowed: disabling a rule for a whole file to avoid one line, disabling a security rule without a security owner's review, or a bare comment with no reason.
- Require a machine-checkable form where the tool supports it: rule name, justification, and a ticket or expiry.
- Track the total count. Treat a rising count as a failing trend, not normal noise.
- Prune unused suppressions on a schedule; a stale disable hides the next real violation.

### Child selection

| Signal | Load |
|---|---|
| Rule behavior, plugins, flat config, type-aware rules, per-directory overrides | `code-quality-linting` |
| Formatter choice, config precedence, editor/CI parity, ignores, Prettier versus Biome migration | `code-quality-formatting` |
| Unused files, exports or dependencies, entry points, production versus test mode | `code-quality-dead-code` |

Load one child for a narrow task. Load the family only when the question spans tools or ownership.

## Correctness, security and operations

- **Correctness:** the config that runs in CI is the config under review. A local override or editor plugin that differs makes every green run suspect. Verify with the tool's config-inspection command where one exists.
- **Security:** linters are not a security boundary. A clean lint does not prove authorization, input validation or secret handling. Do not disable a security-relevant rule to land a feature; fix the code or get an explicit, documented risk acceptance. Treat third-party plugins and shareable configs as reviewed dependencies with their own supply-chain risk.
- **Performance:** measure lint time before adding rules. Type-aware rules cost a project build; reserve them for CI or cached editor use. Do not let an unbounded rule set turn a two-minute check into twenty.
- **Operations:** pin tool and plugin versions in the lockfile. An unpinned `latest` makes the gate change without a commit. Record the versions in CI logs, and keep the cache key tied to config and lockfile.
- **Version-dependent advice:** flat config is the only supported format in ESLint 10; older projects may still run ESLint 8 with `.eslintrc`. Confirm the installed major before describing behavior.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Two formatters or two configs | Files flip-flop between runs | Pick one owner, delete the other config, and rerun `check` twice to prove idempotence. |
| Formatter and linter fight | Lint fix undoes format, or vice versa | Move layout rules to the formatter, disable them in the linter, and fix the order. |
| Rule silently off | Everyone believes it is enforced, but the config never applies | Inspect the resolved config for a real file; add a deliberate failing fixture. |
| Baseline never shrinks | Suppression count grows release after release | Assign an owner, set a burn-down target, and fail on new suppressions. |
| Blanket disable | Whole file excluded to hide one line | Narrow to the line, add a reason, or fix the cause. |
| Stale cache | A changed dependency is not rechecked | Disable the cache for cross-file rules or key it on lockfile plus config. |
| Autofix merged unreviewed | Semantic changes land as "chore" | Separate `fix` commits, require review, and run the full test suite after fixes. |
| Generated files linted | Huge diffs and pointless fixes | Ignore the output directory and lint the generator instead. |
| Version drift | CI and developer machines disagree | Pin versions in the lockfile and run the same command in both places. |
| Path-filtered required check | Pull request blocked forever | Run the aggregate check unconditionally or drop it from required checks. |

If the repository state cannot be established (missing config, unknown tool version, unavailable CI logs), report `blocked` with the specific gap instead of guessing.

## Verification and completion criteria

Use the project's own commands; listing them does not mean they were executed.

- Version check: run each tool's `--version` and record it.
- Config check: inspect the resolved config for one representative file per directory.
- Loop check: run `check`, then `fix`, then `check` again; the second `check` must be clean and `fix` must be idempotent.
- Baseline check: record the count before and after adoption and confirm new violations fail.
- Suppression check: confirm unused disables are reported and the total count is known.
- CI check: confirm the required aggregate job runs on the pinned versions and cannot be skipped by a path filter.

Complete when:

1. Each concern has one authoritative config and one owner.
2. The local and CI commands and versions are identical and recorded.
3. The baseline count and suppression budget are documented with owners and targets.
4. New violations fail the check; existing ones are tracked, not hidden.
5. The child selection and every cross-skill handoff are stated.
6. Every install, fix, commit, push or CI run remains explicitly unexecuted.

## Related first-party skills

Load only what the task needs; relationships are advisory.

- `code-quality-linting`, `code-quality-formatting`, `code-quality-dead-code` — the three capabilities this family selects.
- `software-engineering-code-review` — correctness review and severity for the findings lint cannot judge.
- `monorepo-workspaces` — workspace-wide config placement, catalogs and package graph.
- `github-actions-workflows` — CI invocation, caching, matrices and required-check mechanics.
- `frontend-architecture`, `backend-architecture`, `software-architecture-modular-monolith` — the boundary decisions a lint rule may enforce.
- `software-engineering-dependency-management` and `security-supply-chain` — plugin and config package trust, advisories and upgrades.
- `git-workflow` and `devops-ci-cd` — commit hygiene and pipeline stages around the quality gate.

If a named skill is unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

## External recommendations

None. No external agent skill for lint, format or dead-code workflow was verified at the check date, and tool-specific templates are versioned dependencies with their own license and trust terms. The first-party fallback is this family, its children and the tools' official documentation. If a project already uses an external config package, cite its exact ID and installed version and review its resolved output against this contract.

## Sources

All versions below were the current stable release at the check date unless stated. Re-verify before making a version-specific claim.

- ESLint 10.16.0 (npm `latest`, checked 2026-12-09) — configuration model, flat config, suppressions and CLI: https://eslint.org/docs/latest/use/configure/configuration-files, https://eslint.org/docs/latest/use/suppressions, https://eslint.org/docs/latest/use/command-line-interface, https://registry.npmjs.org/eslint/latest.
- typescript-eslint 8.75.0 (docs checked 2026-12-09) — typed linting and `projectService`: https://typescript-eslint.io/getting-started/typed-linting/.
- Prettier 3.10.2, Biome 2.6.10 and Knip 6.54.0 (release pages, checked 2026-12-09) — formatter and dead-code behavior: https://prettier.io/docs, https://biomejs.dev, https://knip.dev.
- ESLint version support (checked 2026-12-09) — ESLint 10 is current; ESLint 9 is out of active support: https://endoflife.date/eslint.

Tool defaults, rule names and support windows change across majors. Confirm the installed version before repeating any claim.

## Reference map

| File | Load when |
|---|---|
| [Quality loop](references/quality-loop.md) | You are defining command order, idempotence, autofix review or the local-versus-CI contract. |
| [CI and baselines](references/ci-and-baselines.md) | You are adopting a rule on legacy code, setting a suppression budget or wiring a required check. |
| [Failure modes](references/failure-modes.md) | Checks disagree, a rule is silently off, the baseline grows or a cache returns stale results. |
| [Sources](references/sources.md) | You need the dated register, version gates or the rule for citing tool behavior. |
