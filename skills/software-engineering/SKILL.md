---
name: software-engineering
description: "Apply a disciplined general engineering workflow. Discover the project and its constraints, size the task, choose the narrowest useful capability, make a small verifiable change, and report evidence. Use for broad or mixed engineering requests where the right specialist capability is not yet clear, and as the entry point for implementation, debugging, refactoring, review, dependency, error-handling, and concurrency work."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: workflow
---

# Software engineering

## Purpose and activation

This skill supplies the shared discipline for changing or assessing a codebase: establish intent, discover the project, classify risk, pick the narrowest capability, make a small verifiable change, and report evidence. It is a family entry point plus a set of rules that apply to every child, not a replacement for them.

Activate it when:

- The request is broad or mixed ("clean this up", "make it work", "look at this area") and the matching specialist capability is not obvious.
- A task spans code, tests, dependencies, or configuration at the same time.
- You must work in an unfamiliar repository and need a safe default for investigation, change, and verification.
- You need the risk and approval rules before running a command that could delete, rewrite, deploy, or publish.

The outcome is a scoped change or assessment with reproducible evidence: the commands run, their results, the files touched, open findings, and anything not verified.

## When not to use

- System or component design decisions belong to `software-architecture` and its children.
- Writing, restructuring, or auditing documents belongs to `technical-documentation`.
- Designing a test strategy belongs to `testing`; this family only runs the project's existing checks.
- Deep security assessment belongs to `security-auditing`; secret handling belongs to `security-secrets`.
- Measurement and optimization belong to `performance` and its children.
- If the task is narrow and the matching child is obvious, load that child directly. Do not route everything through the family.
- Agent, provider, or installer configuration is out of scope for this library. Skills describe engineering work, not runtime administration.

## Project discovery

Establish these before editing anything, and record what you found:

1. **Versions**: language and runtime versions, `engines` or toolchain constraints, framework major version.
2. **Build system**: package manager, manifest, committed lockfile, workspace layout, generated directories.
3. **Checks**: the exact build, test, type-check, lint, and format commands, and which CI enforces.
4. **Conventions**: project instruction files (`AGENTS.md`, `CONTRIBUTING.md`), editor and formatter config, naming and module layout, commit and branch policy.
5. **Architecture entry points**: where requests, jobs, or commands enter; where persistence and external calls happen.
6. **Constraints**: data sensitivity, production or shared-resource access, licensing, offline or registry restrictions.
7. **Acceptance criteria**: the observable behavior that proves the task is done, and who can confirm it.

Do not infer a stack from a single file extension, and do not assume a script exists because a convention says it usually does. Read the manifest and the CI configuration.

## Workflow

1. **Restate intent.** One or two sentences: what changes, for whom, and how success is observed. Ask only when a wrong guess would cause rework.
2. **Discover** the items above. Prefer read-only commands first.
3. **Classify risk** using the table below, because it decides whether you may proceed or must ask.
4. **Select the narrowest capability** from the child table. Load cross-domain skills only for concerns the task actually has.
5. **Capture a baseline.** Run the relevant checks on the unmodified tree and record the exact command and result. A red baseline changes the task: report it before editing.
6. **Change in the smallest coherent increment.** Follow existing conventions, keep the diff scoped, and avoid drive-by fixes. Record unrelated problems as findings instead of fixing them silently.
7. **Verify after each increment.** Run the focused check first, then the broader suite at natural checkpoints. If a check fails, revert the increment rather than weakening the check.
8. **Report.** Status, changed files, evidence, findings, decisions owed, and next step. State plainly what was not run.

### Risk classes

| Class | Examples | Default action |
|---|---|---|
| Read-only | Reading files, listing branches, querying versions | Proceed without asking |
| Local, reversible | Editing source, adding a test, local commit on a task branch | Proceed; keep the change reversible |
| Shared state | Pushing a branch, opening a pull request, changing CI, applying a migration to a shared database | Name the exact action and confirm first when the project requires it |
| Irreversible or production | Deleting data or files, rewriting history, force-pushing, deploying, publishing, changing permissions | Stop; get explicit per-command approval |

The full approval rules, including why `--yes`, `--force`, and skipped hooks are not approval, are in `references/safe-operations.md`. Read it before any shared or irreversible action.

### Choosing a child capability

| Child | Select when | Do not select when |
|---|---|---|
| `software-engineering-implementation` | A behavior change has clear acceptance criteria and the approach is understood | The task is restructuring only, or the root cause is unknown |
| `software-engineering-debugging` | A failure is reproducible but its cause is not identified | The cause is known and the fix is an ordinary change |
| `software-engineering-refactoring` | Shape changes but observable behavior must stay identical | Behavior is meant to change |
| `software-engineering-code-review` | You must assess an existing diff read-only | You are expected to author the fix |
| `software-engineering-dependency-management` | A dependency version, lockfile, advisory, or reproducibility issue is involved | The task is application code with no dependency change |
| `software-engineering-dependency-automation` | Continuous update policy, Renovate/Dependabot configuration, grouping or automerge trust is the subject | One deliberate upgrade is being performed |
| `software-engineering-error-handling` | Failure semantics, retries, user-facing errors, or logging design is the subject | Error paths are incidental to a normal feature change |
| `software-engineering-concurrency` | Shared state, races, cancellation, backpressure, or parallelism is the subject | The code is single-threaded and has no shared state |

Only load a child that exists in the installed set. When it is unavailable, apply this family's workflow and say which specialist guidance was missing.

### Decision points

- **Investigate versus change**: if the cause or contract is unclear, stay read-only until you can state it.
- **Root cause versus containment**: containment is acceptable for an active incident, but record it as a finding and schedule the cause.
- **One change versus a split**: if the diff crosses independent concerns or more than roughly ten files, split and confirm the first slice.
- **Fix versus report**: pre-existing bugs, style drift, and unrelated risks become findings, not silent edits.

## Correctness, security and operations

- **Correctness**: acceptance behavior, error paths, empty and boundary inputs, API and data compatibility, and tests that actually exercise the change.
- **Security**: validate at trust boundaries, preserve authorization checks, never place secrets in code, logs, fixtures, or command lines, and treat new dependencies as supply-chain decisions.
- **Performance**: measure before optimizing, identify hot paths, avoid accidental repeated work, and respect any stated budget.
- **Maintainability**: follow the surrounding conventions, keep the diff readable, remove dead code your change created, and leave a comment only where the code cannot explain itself.
- **Operations**: prefer expand-contract for schema changes, define rollout and rollback, keep configuration explicit, and add observability where a failure would otherwise be invisible.
- **Version-dependent advice**: anything tied to a runtime or framework version must be confirmed against the discovered version before it is applied. Mark it as version-dependent when you report it.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Acting on assumed versions or scripts | Stop, run the discovery check, correct the plan |
| Bundling unrelated fixes | Revert the extras, record them as findings, keep the diff scoped |
| Editing a test or check so it passes | Revert the check edit; treat the changed expectation as a behavior change and confirm it |
| Deleting or rewriting without approval | Stop before running it; if already run, report the impact, preserve evidence, and follow the project's recovery process |
| A red baseline ignored | Report it as pre-existing with the command output; do not attribute it to your change |
| Oversized diff | Split by seam or concern; land the first slice and re-plan |
| Claiming a check that was not run | Correct the report immediately and list the unverified area |
| Blocked by missing access, data, or a decision | Report status `blocked`, what was tried, the exact blocker, and the smallest decision needed |

Never hide a failed or skipped check. A report that omits evidence is treated as unverified work.

## Verification and completion criteria

Run the project's own commands, not substitutes. Record the exact command and its result, and distinguish **passed**, **failed**, and **not run**.

Complete when:

- The stated acceptance criteria are met and the evidence is reproducible.
- The diff contains only the intended change, and unrelated findings are reported separately.
- Required checks pass, or each failure is shown to predate the change with its output.
- No irreversible or shared action was taken without the required approval.
- The report lists changed files, verification evidence, findings, decisions owed, and unverified areas.

A reviewer must be able to rerun the listed commands and reach the same conclusion.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

Load only what the task needs:

- Children: the eight capabilities in the selection table above.
- `git`: when history, branching, worktrees, or recovery matters. Use it before any history-changing action.
- `testing`: when the task needs a strategy, new test levels, or coverage decisions beyond running existing checks.
- `security`: when the change crosses a trust boundary, handles credentials, or adds a dependency.
- `performance`: when a budget, regression, or hot path is in scope.
- `project-discovery`: when the stack, versions, or environment are unknown and the discovery checklist above is not enough.

Sibling skills may be absent. The workflow and references here remain usable on their own.

## External recommendations

- `jsm-engineering` — upstream `JavaScript-Mastery-Pro/skills`. The recommendation catalog records the selectors as verified upstream and the license as MIT on 2026-12-07; neither was re-verified in this checkout. Selectors: `architect`, `scope`, `develop`, `debug`, `check`, `test`, `document`. It adds a general plan-implement-debug-check workflow. Use it only when the client already provides it and broad workflow guidance is wanted; it is not required for baseline use. First-party fallback: this family and the references below.

No other external skill is recommended for general engineering workflow.

## Sources

- `library/SAFETY.md` — approval-gate policy, destructive command classes, read-only exemptions, credential handling. Read 2026-12-07.
- `library/ORCHESTRATOR.md` — rule list: closest project instructions win, read-only routing, single-use approvals, scope discipline, verification of the diff. Read 2026-12-07.
- `docs/composition.md` — canonical homes for safety, review, testing, security, and related concerns. Read 2026-12-07.
- Open Agent Skills specification (`agentskills.io/specification`), as referenced by `docs/authoring.md` on 2026-12-07: frontmatter, naming, description, and progressive disclosure rules.

## Reference map

| File | Load when |
|---|---|
| `references/safe-operations.md` | Any command that can delete, rewrite history, change a shared system, deploy, publish, or alter permissions; also before handling credentials or running project scripts |
| `references/workflow.md` | Sizing a task, capturing a baseline, choosing checks, or writing the completion report |
