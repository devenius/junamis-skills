---
name: software-engineering-implementation
description: "Implement a behavior change as small, reversible, convention-matching increments: confirm acceptance tests first where practical, guard rollout with feature flags and expand/contract, review the diff, verify in CI, and know how to roll back. Use when you are authoring or completing a change with clear acceptance criteria, or need a definition-of-done checklist before calling it finished."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: capability
---

# Software engineering: implementation

## Purpose and activation

Turn an agreed behavior change into a reviewed, tested, deployable increment without widening the blast radius. The outcome is a scoped diff that matches the project's conventions, is proven by acceptance tests and the project's own checks, can be rolled out and rolled back deliberately, and is honestly reported as complete or blocked.

Activate when:

- The behavior to change and its acceptance criteria are understood, at least roughly.
- You need to add a feature, fix a defect with a known cause, or change configuration that code reads.
- A change must reach production gradually or be reversible.
- You need a definition-of-done checklist before declaring work complete.

## When not to use

- The root cause is unknown: use `software-engineering-debugging` first.
- Only the shape changes and behavior must be identical: use `software-engineering-refactoring`.
- You are reviewing someone else's diff read-only: use `software-engineering-code-review`.
- The task is a dependency or lockfile change: use `software-engineering-dependency-management`.
- Failure semantics are the subject: use `software-engineering-error-handling`.
- Concurrency, cancellation, or shared state is the subject: use `software-engineering-concurrency`.
- Architecture and boundary decisions belong to `software-architecture`.
- Designing the test strategy, rather than running existing checks, belongs to `testing`.

## Project discovery

Record what you found before editing:

1. **Runtime and toolchain** versions from the manifest, lockfile, and CI image.
2. **Build and check commands** from the manifest scripts: build, test, type-check, lint, format. Know which CI enforces.
3. **Conventions** from `AGENTS.md`, `CONTRIBUTING.md`, formatter and linter config, module layout, naming, and error style.
4. **Entry points and boundaries** where the change is observed: request, job, command, or exported API.
5. **Existing tests** near the change, and how to run one file versus the suite.
6. **Branch and review policy**: trunk-based or long-lived branches, required reviewers, commit conventions.
7. **Deployment and rollback**: how a release happens, what a rollback costs, whether a flag system exists.
8. **Constraints**: data sensitivity, shared or production access, licensing, offline builds.
9. **Acceptance criteria**: the observable behavior that proves completion, and who confirms it.

Do not infer a stack from one file extension, and do not assume a script exists because it usually does. Read the manifest and CI configuration.

## Workflow

1. **Restate the change.** One or two sentences: what changes, for whom, and how success is observed. Ask only when a wrong guess would cause rework.
2. **Size the change** by blast radius, not line count. One concern in one module is small; a schema or public-contract change is not. If you cannot describe it in one sentence, it is more than one change.
3. **Capture a baseline.** Run the checks the change could affect on the unmodified tree and record exact commands and results. A red baseline is reported before editing, not blamed on your change.
4. **Write or confirm acceptance tests first where practical.** Turn each criterion into a test that fails for the right reason before the implementation, or confirm an existing test already expresses it. When test-first is impractical (exploratory UI, one-off migration), record why and define another observable check.
5. **Match existing conventions.** Reuse the project's patterns, helpers, naming, and error style. A new abstraction needs more than one use to justify itself.
6. **Implement the smallest coherent increment.** Keep the diff scoped; record unrelated problems as findings instead of fixing them silently.
7. **Verify each increment.** Run the fastest relevant check, then broaden at checkpoints. If a check fails, understand it and revert the increment rather than weakening the check.
8. **Guard the rollout** for risky changes: a feature flag, or expand/contract for schema and interface changes, so the change can be disabled or reversed independently of deployment.
9. **Review your own diff** before handing it off: read it as a reviewer, check for debug leftovers, unintended files, and generated code edited by hand.
10. **Run CI-equivalent checks locally** and record the results, then write the completion report.

### Acceptance tests first, where practical

- Derive each test from a criterion, not from the implementation you imagine.
- Confirm the test fails before the change; a test that passes without the change proves nothing.
- Cover the failure path and the boundary, not only the happy path.
- Prefer the smallest deterministic test; use a fake for a slow or flaky dependency.
- If a test is flaky, report it as a finding; never quarantine or delete it to get green.

### Feature flags and expand/contract

Use a flag when a change is risky, long-running, or must be disableable without a redeploy.

- Keep flags short-lived and owned; record the removal task when the flag is created.
- Test both states; default to the old behavior off.
- Do not use a flag to hide an untested path indefinitely.

Use expand/contract (parallel change) when changing a schema, interface, or message shape that has live consumers:

1. **Expand**: add the new shape alongside the old; write both if needed.
2. **Migrate**: backfill, then move readers to the new shape.
3. **Contract**: remove the old shape only after no consumer uses it.

Each step is independently deployable and reversible. Do not drop the old shape in the same release that switches reads.

### Diff review before handoff

- Read the full diff, not only the additions; deleted guards matter.
- Remove debug prints, commented-out code, and temporary files.
- Confirm no secret, credential, or personal data entered the diff.
- Check that generated files were regenerated, not hand-edited.
- Confirm the diff matches the stated intent and nothing else.
- Split if it crosses independent concerns or grows past a comfortable review.

### CI verification

- Run the same commands CI runs, in the same order where it matters.
- Distinguish **passed**, **failed**, and **not run**; never imply a check ran when it did not.
- If CI uses a different runtime or container, note where local results may diverge.
- Treat a skipped check as not run, and say why.

### Rollback

Before merging anything that touches production, know:

- The last known-good state (commit, tag, release).
- The reversal step: revert commit, flag off, roll back migration, restore snapshot.
- How long reversal takes and what data may be lost.
- Who must be told if reversal is needed.

If no safe reversal exists, say so before proceeding and let the user decide.

## Correctness, security and operations

- **Correctness**: acceptance criteria, boundary and empty inputs, error paths, API and data compatibility, and tests that actually exercise the change.
- **Security**: validate at trust boundaries, preserve authorization on new paths, never place secrets in code, logs, fixtures, or command lines, and treat a new dependency as a supply-chain decision.
- **Performance**: measure before optimizing; avoid repeated work in loops; respect any stated budget.
- **Maintainability**: follow surrounding conventions, keep the diff readable, remove dead code your change created, and comment only where the code cannot explain itself.
- **Operations**: prefer expand/contract for schema changes, define rollout and rollback, keep configuration explicit, and add observability where a failure would otherwise be invisible.
- **Version-dependent advice**: confirm runtime and framework idioms against the discovered version before applying them, and mark them as version-dependent in the report.

## Failure modes and recovery

| Failure | Consequence | Recovery |
|---|---|---|
| Skipping discovery and assuming versions | Wrong idiom, failed build | Stop, run discovery, correct the plan |
| Bundling unrelated fixes | Unreviewable diff | Revert extras, record as findings |
| Editing a test to make it pass | Behavior change hidden | Revert the test edit; confirm the expectation first |
| Test-first theater (test written after, claimed first) | No proof the test can fail | Verify it fails without the change |
| Long-lived branch | Merge pain, stale assumptions | Rebase/merge small, or switch to trunk-based |
| Flag with no owner or expiry | Permanent dead branches | Record removal task at creation |
| Contract before migrate | Consumers break in rollout | Complete migrate first; keep old shape |
| Merging on a partial CI run | Regression slips through | Rerun required checks; mark unrun explicitly |
| No rollback plan | Slow, risky recovery | Write the reversal step before acting |
| Destructive action without approval | Data loss | Stop; follow the project recovery process |
| Oversized diff | Missed interactions | Split by seam; land the first slice |
| Claiming a check that was not run | False confidence | Correct the report immediately |

Never hide a failed or skipped check. A report that omits evidence is treated as unverified work.

## Verification and completion criteria

Run the project's own commands and record the exact command and result.

Definition of done:

- [ ] Acceptance criteria are met, each with reproducible evidence.
- [ ] Acceptance tests exist and fail without the change (or the exception is recorded).
- [ ] The project's build, type-check, lint, and test commands pass, or each failure is shown to predate the change.
- [ ] The diff contains only the intended change; unrelated findings are reported separately.
- [ ] No secret or sensitive data is in the diff, logs, or fixtures.
- [ ] Risky changes have a flag or expand/contract path, and both states are tested.
- [ ] A rollback step is written and, where possible, rehearsed.
- [ ] No shared, irreversible, or production action was taken without approval.
- [ ] The report lists changed files, evidence, findings, decisions owed, and unverified areas.

A reviewer must be able to rerun the listed commands and reach the same conclusion. Never claim a check passed unless it was run and its output seen.

## Related first-party skills

If a named skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `software-engineering` — parent workflow, risk classes, reporting.
- `software-engineering-code-review` — for an independent review before merge.
- `software-engineering-refactoring` — when behavior must stay identical.
- `software-engineering-debugging` — when the cause is unknown.
- `software-engineering-error-handling` — when failure semantics are the subject.
- `testing` (ready) — when a test strategy is needed beyond running existing checks.
- `git` (ready) — branching, worktrees, and safe history operations.
- `devops-deployment` and `reliability-rollback` (ready) — deployment and rollback procedure.
- `security` (ready) and `project-discovery` (ready) — trust boundaries and unknown stacks.

## External recommendations

- `pocock-tdd` — upstream `mattpocock/skills`. The recommendation catalog records the `tdd` selector as verified upstream with an MIT license on 2026-12-07; this was not re-verified in this checkout. It adds a test-driven workflow. Use it only when the client already provides it and a red-green-refactor loop fits the task; first-party fallback is the acceptance-tests-first guidance in this skill. It is optional and never required.

No other external skill is recommended for implementation.

## Sources

- Martin Fowler (Danilo Sato), *Parallel Change* (13 May 2014), martinfowler.com/bliki/ParallelChange.html. Expand, migrate, contract; reversibility. Read 2026-12-08.
- Pete Hodgson, *Feature Toggles (aka Feature Flags)* (9 October 2017), martinfowler.com/articles/feature-toggles.html. Toggle categories, testing both states, carrying cost. Read 2026-12-08.
- Martin Fowler, *Continuous Integration*, martinfowler.com/articles/continuousIntegration.html. Keep the build green, commit small, reversible steps. Read 2026-12-08.
- Martin Fowler, *Test Driven Development*, martinfowler.com/bliki/TestDrivenDevelopment.html. Red-green-refactor. Read 2026-12-08.
- Trunk Based Development, trunkbaseddevelopment.com. Short-lived branches, release from trunk. Read 2026-12-08.
- Google SRE, *Release Engineering*, sre.google/sre-book/release-engineering/. Reproducible builds, frequent small releases. Read 2026-12-08.
- *Keep a Changelog* 1.1.0, keepachangelog.com; *Semantic Versioning* 2.0.0, semver.org. Recording and versioning a released change. Read 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| `references/method.md` | Sizing a change, deriving acceptance tests, matching conventions, or writing the completion report |
| `references/patterns.md` | Applying feature flags, expand/contract, trunk-based flow, or rollback planning in detail |
| `references/failure-modes.md` | A change is stuck, a check is red, or a diff has grown out of control |
| `references/sources.md` | Checking what a cited source covers or its date |
