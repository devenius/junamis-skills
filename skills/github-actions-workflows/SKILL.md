---
name: github-actions-workflows
description: "Author and debug GitHub Actions workflow behavior: event selection and filters, job graphs and needs, matrices, concurrency, dependency caching, artifacts, reusable workflows, composite actions, expressions, debugging and failure diagnosis. Use when the deliverable is a workflow that triggers, schedules, caches, uploads and reports correctly. Threat modeling belongs to github-actions-security and release authorization to github-actions-releases."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: github-actions
  category: infrastructure-devops
  kind: capability
---

# GitHub Actions workflows

## Purpose and activation

Outcome: a workflow whose trigger matches the intended change, whose jobs express real dependencies, whose matrix has no silent gaps, whose cache and artifacts are reproducible, and whose failure is visible in the run log and the required check.

Activate when:

- You must add or change an event, branch/tag/path filter, schedule or manual input.
- A job runs too early, too late, twice, or not at all because of `needs`, `if` or a matrix.
- You need a matrix, a concurrency group, a cache step, an artifact handoff or a reusable workflow.
- A workflow passes locally but fails in Actions, or the log does not say why.
- You must reduce duplicate YAML with a reusable workflow or composite action.
- A required check is pending, skipped, cancelled or green for the wrong commit.

## When not to use

- **Whether the workflow is safe: token scope, pinning policy, script injection, fork trust, artifact trust or cache poisoning.** Use `github-actions-security`.
- **Environment approvals, OIDC federation, release identity, provenance, tags or publishing.** Use `github-actions-releases`.
- **The broad platform model or selection among workflow, security and release work.** Use `github-actions`.
- **Vendor-neutral pipeline design, artifact promotion, deployment handoff or post-deploy verification.** Use `devops-ci-cd` or `devops-deployment`.
- **Application test design, flaky-test policy or coverage targets.** Use `testing` and its children; this skill wires the suites, it does not design them.
- **Branch model, commit hygiene or merge strategy.** Use `git-workflow`; this skill consumes the branch names and required checks.
- **Running, dispatching, re-running, approving or editing repository settings.** The user performs every remote action; this skill edits files only when asked.

## Project discovery

| Area | What to find |
|---|---|
| Repository | Default branch, visibility, fork policy, merge queue, required checks and who owns each workflow. |
| Workflow files and triggers | `.github/workflows/*.yml` or `*.yaml`; `name`, `on`, events, filters, schedules, `workflow_dispatch` inputs and `workflow_call` contracts. |
| Job graph and runner | `needs`, `if`, timeouts, `continue-on-error`, matrix, required aggregate check and `runs-on` labels. |
| Toolchain | Language, package manager, lockfile, build/test commands, supported versions and the runner image that provides them. |
| Cache and artifacts | Cache paths, keys, restore keys, hit rate; artifact names, retention, size, digest use and consumers. |
| Reuse | Existing reusable workflows, composite actions, external refs and how inputs, secrets and outputs flow. |
| Observed failures and acceptance | Failing run, attempt, first failing step, cancelled or skipped jobs; the check that proves the change and the remote action left to the user. |

Confirm the action majors in use and the runner version, because action runtimes and runner capabilities move independently. Do not infer a cache hit, a matrix result or a check conclusion from a badge.

## Workflow

1. **Reproduce the current trigger graph.** For each workflow, write event → filters → jobs → `needs` → runner. Mark which job produces the required check. A change that does not alter this graph is probably not the fix.
2. **Choose the event for the decision, not for convenience.** Use `push` for integration on a branch, `pull_request` for pre-merge review, `merge_group` when a merge queue is enabled, `workflow_dispatch` for a human action and `workflow_call` for reuse. Treat `pull_request_target` and `workflow_run` as privileged exceptions owned by `github-actions-security`.
3. **Apply filters deliberately.** `branches`/`tags` and `paths` are ANDed when both are present; `paths` is not evaluated for tag pushes; an include and its `-ignore` form cannot be combined for one event. A filtered-out workflow leaves its required check pending, which blocks the pull request.
4. **Build the job graph from data dependencies.** Use `needs` only where the consumer needs the producer's output, artifact or success. Remember that a failed or skipped dependency skips dependents unless their `if` explicitly overrides the default status check.
5. **Design the matrix as one logical check.** Use `include` for extra combinations, `exclude` for unsupported ones, `max-parallel` for capacity and `fail-fast` for cost. Add an aggregate job that `needs` every leg so a cancelled or skipped leg cannot pass the required check.
6. **Set concurrency where races are real.** Use a stable group such as `${{ github.workflow }}-${{ github.ref }}`; `cancel-in-progress: true` for superseded CI, and a non-cancelling deploy group. `queue: max` allows up to 100 pending runs and cannot be combined with `cancel-in-progress: true`.
7. **Cache regenerable inputs and pass artifacts.** Key the cache on runner OS, lockfile hash and toolchain identity; add ordered `restore-keys`; keep secrets and authoritative outputs out of it. Give every artifact a unique name, path, retention choice and consumer; names are immutable within a run in v4 and later.
8. **Reuse the right unit.** Use a reusable workflow for whole jobs with their own permissions and environment; use a composite action for a repeated step sequence inside one job. Pin external actions to a full commit SHA or the adopted lockfile; pin external reusable workflows to a full commit SHA because the lockfile does not cover `jobs.<id>.uses`.
9. **Make expressions boring.** Prefer explicit string quoting, `fromJSON` for typed values, `hashFiles` for cache identity and status functions only where the default `success()` is wrong. Never expand event text directly into `run`.
10. **Validate, diagnose and report.** Parse the YAML, inspect the diff, compare `uses` refs and read the actual run log. Reproduce on a branch or non-production environment before changing a required check. State the trigger, graph, matrix, cache and artifact decisions, what was verified, what was not, and the exact push or run the user must perform.

### Event and filter selection

| Event | Use when | Important behavior |
|---|---|---|
| `push` | Integrating commits on a branch or tag | Branch and tag filters are separate; a tag push does not evaluate `paths`. |
| `pull_request` | Pre-merge validation | Runs the merge ref by default; fork runs get a read-only token and no repository secrets. Default activity types are `opened`, `synchronize`, `reopened`. |
| `pull_request_target` | Privileged metadata work on a fork PR | Runs the base branch workflow with elevated trust. Do not check out or execute fork code; `actions/checkout` v7 blocks fork head checkout unless `allow-unsafe-pr-checkout` is set. |
| `merge_group` | Merge queue validation | Requires `types: [checks_requested]`; add it alongside `pull_request` or required checks will not report. |
| `schedule` | Periodic work | Runs the latest default-branch commit; cron uses UTC unless a timezone is set; minimum interval is five minutes. |
| `workflow_dispatch` | A human-triggered run | Inputs are typed; the workflow file must exist on the default branch to appear in the UI. |
| `workflow_call` | A reusable workflow | Called at job level with `uses`; inputs, secrets and outputs must be declared. |
| `workflow_run` | A privileged follow-up to another workflow | Runs with base-repo trust; artifacts from the triggering run are untrusted input. |
| `release` | Work on a published release | The ref is the release tag; publishing authority belongs to `github-actions-releases`. |

### Job graph and matrix

- `needs` creates a dependency, not a data channel. Pass identifiers through job outputs and files through artifacts; keep payloads small.
- A job-level `if` without a status function gets an implicit `success()`. Use `if: ${{ !cancelled() }}` for cleanup that must run after failure, and reserve `always()` for steps that cannot hang.
- `strategy.matrix` expands the Cartesian product; `include` can add values or new combinations, and `exclude` removes matches. Test the expanded set rather than reading the YAML.
- `continue-on-error` lets the workflow proceed when a job fails; it does not turn the job's work into evidence. Do not use it to hide a required check.
- `fail-fast` cancels in-progress matrix legs when one fails. That saves cost but removes evidence; keep the aggregate result meaningful.

### Concurrency

| Goal | Group | Cancel policy |
|---|---|---|
| Cancel superseded CI for a branch | `${{ github.workflow }}-${{ github.ref }}` | `cancel-in-progress: true` |
| One deploy per environment | Environment name plus workflow | No cancellation; queue or reject |
| Preserve several pending deploys | Stable deploy group | `queue: max`, without `cancel-in-progress` |

Group names are case-insensitive and FIFO order is approximate. A cancelled deploy must leave the target in a known state; if it cannot, do not cancel it.

### Cache and artifacts

| Need | Mechanism | Check |
|---|---|---|
| Reuse downloaded packages | Package-manager cache via `actions/cache` or the setup action | Key includes `runner.os`, lockfile hash and toolchain; miss rebuilds. |
| Share a build output or test evidence | `upload-artifact` then `download-artifact` by name | Unique name, path, retention, digest and a declared consumer; no secrets or personal data. |

A deployable belongs in a registry or artifact store with a release identity, not in a run artifact; promotion belongs to `github-actions-releases` and `devops-ci-cd`. `setup-node` caching is package-manager dependent; declare `cache:` explicitly or use the package manager's setup action. Prefer the download cache over caching `node_modules`, which can bypass the lockfile.

### Reuse: workflow or composite action

| Shape | Scope | Authority | Choose when |
|---|---|---|---|
| Reusable workflow | Whole jobs, own runner, permissions and environment | Caller permissions can only be maintained or reduced; secrets must be passed | Several repositories or workflows need the same job contract. |
| Composite action | Steps inside the caller's job | Uses the caller's runner and token; secrets are not in its context and must arrive as inputs | One job repeats a setup or command sequence. |

Reusable workflows live in `.github/workflows` (no subdirectories), declare `on.workflow_call`, and are called with `jobs.<id>.uses`. Nesting is limited to ten workflow levels, and each nested call must re-pass the secrets it needs. External references should be a full commit SHA; `secrets: inherit` grants everything the caller has, so prefer named secrets.

### Expressions and debugging

- `github`, `env`, `vars`, `job`, `jobs`, `steps`, `runner`, `secrets`, `strategy`, `matrix`, `needs` and `inputs` are not available everywhere. Check the context-availability table before moving an expression between `on`, `env`, `if`, `with` and `run`.
- `hashFiles` is relative to `GITHUB_WORKSPACE` and returns an empty string when nothing matches. An empty hash in a cache key is a silent collision risk.
- `fromJSON` converts a string output into a matrix, boolean or number. A job output is a string even when it looks like JSON.
- Write outputs with `echo "name=value" >> "$GITHUB_OUTPUT"`, not the deprecated `::set-output` command. Use `$GITHUB_STEP_SUMMARY` for human-readable evidence.
- Enable `ACTIONS_STEP_DEBUG` or `ACTIONS_RUNNER_DEBUG` as a repository secret or variable for verbose logs; re-run with debug logging when the original log is insufficient. `runner.debug` lets a step run only in debug mode.
- Diagnose from the first failing step, not the last red line. Distinguish workflow-definition errors, expression errors, missing tools, permission denials, test failures, cache misses and timeouts.

## Correctness, security, performance and operations

**Correctness**

- The workflow must test the commit it reports. `pull_request` uses the merge ref; `github.sha` is the merge commit, while `github.event.pull_request.head.sha` is the head. State which one the check represents.
- Path, branch and commit-message filters can leave required checks pending. If a workflow is required, it must run for every change that can affect the decision.
- `needs` skips dependents after a failure or skip unless the dependent overrides the status check. An aggregate job must distinguish "all legs passed" from "no leg ran".
- Concurrency can cancel a run that was about to publish. Never cancel a job whose partial completion leaves a remote side effect.

**Security**

- Keep threat decisions in `github-actions-security`. This skill still refuses to interpolate event fields into shell, to execute fork code in a privileged trigger, or to consume an artifact across a trust boundary.
- Pin third-party actions to a full commit SHA or the repository's adopted lockfile; pin external reusable workflows to a full commit SHA. A major tag is a moving reference, not a version guarantee.
- Do not place secrets in cache paths, artifact names, matrix values, job outputs or logs. A generated value is not automatically masked.
- Use `permissions` at workflow and job level; a job that only reads contents should not inherit package or deployment writes.

**Performance**

- Measure queue, checkout, restore, install, test and upload separately. Optimize the dominant stage, not the job count.
- Cache by lockfile and toolchain, not by commit. A per-commit key has almost no reuse; a branch-only key goes stale.
- Parallelize independent suites with a matrix, but cap `max-parallel` to runner and dependency capacity. More legs can increase queue time.
- Upload only the reports and outputs a consumer needs. Large artifacts slow every dependent job and consume retention budget.

**Operations**

- Give each workflow an owner and a purpose. Delete or archive workflows nobody can explain.
- Set `timeout-minutes` on jobs that can hang, especially network installs, browser tests and deploys.
- Name the environment in the handoff and record the run ID, attempt, commit and conclusion. A green badge is not a diagnosis.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Workflow never triggers | No run after a push or pull request | Check the event name, activity type, filter order, default-branch requirement, fork approval and whether the workflow file exists on the ref. |
| Required check pending | Branch protection waits on a filtered workflow | Make the required workflow run on every relevant change, or split the path-specific work from an always-present aggregate check. |
| Dependent job skipped | A job that should run reports skipped | Inspect `needs` and the `if`; a failed or skipped dependency skips dependents unless overridden. |
| Matrix gap | Aggregate check passes while one leg was cancelled or excluded | Require the aggregate job to check every expected leg, not only the jobs that happened to run. |
| Cache never hits | Restore always misses or restores an old tree | Inspect the resolved key, `runner.os`, lockfile path, restore-key order and cache scope; clear a poisoned or stale cache. |
| Artifact conflict or missing downstream | A second upload fails, or a download cannot find the name | Use a per-matrix or per-job name; confirm the producer completed and the consumer `needs` it. |
| Expression evaluates empty | `if` is false, a path is blank or a matrix is empty | Check context availability, property spelling, string quoting and whether a job output needs `fromJSON`. |
| Concurrency cancellation | A run is cancelled by a newer one | Read the group and `cancel-in-progress`; use a stable group and do not cancel deploys. |
| Reusable secret empty | Called workflow receives an empty value without failing | Declare the secret under `on.workflow_call.secrets`, pass it by name and set `required` where absence must fail. |
| Unverified claim | "The workflow works" without a run view | Mark it unverified, name the exact run or check the user must perform, and leave the task open. |

Diagnose in order: run exists → trigger and ref → first failing job → `needs`/`if`/matrix → runner and tool → cache/artifact → permission or environment. Change one variable at a time and compare the next run with the last green one.

## Verification and completion criteria

Verification is read-only and file-based unless the user supplies a run. Parse the YAML, inspect the diff and read logs; do not dispatch or re-run.

```bash
git diff -- .github/workflows
gh workflow list
gh run view <run-id> --log-failed
```

If `gh` is unavailable or unauthenticated, ask for the run view rather than guessing. Never run `gh workflow run`, `gh run rerun`, `gh run cancel` or a write API call.

Check read-only:

- Every `on` event and filter matches the intended change; required workflows cannot be filtered out silently.
- `needs` and `if` express the real dependency; cleanup uses `!cancelled()` where appropriate.
- The matrix expands to the intended set and an aggregate job covers every leg.
- Concurrency cancels CI but not an in-flight deploy.
- Cache keys include OS, lockfile and toolchain, and no secret or authoritative output is cached; artifacts have unique names, a retention choice, a size boundary and a consumer.
- Reusable workflows declare inputs, secrets and outputs; external refs are pinned.
- Composite actions declare `runs.using: composite`, `runs.steps`, a `shell` for every `run`, and inputs instead of `secrets`.
- Expressions use the right context, quote strings and avoid direct event interpolation into `run`.

Complete when the YAML parses, the trigger and job graph match the stated intent, matrix and concurrency behavior are explained, cache and artifact identities are reproducible, every unverified run is listed, and the user knows the exact push or run needed to confirm it.

## Related first-party skills

- `github-actions` — platform model and child selection when the task spans security or release concerns.
- `github-actions-security` — token permissions, pinning, injection, fork and artifact trust, cache poisoning.
- `github-actions-releases` — environments, OIDC, immutable release identity and publishing.
- `devops-ci-cd`, `devops-deployment`, `devops-release` — stage contracts, post-deploy verification and version policy above the workflow syntax.
- `git-workflow` — branch model and reviewable history; `testing`, `testing-integration`, `testing-end-to-end` — the suites the workflow runs.
- `nodejs-packaging`, `typescript` and the detected language skill — lockfile and toolchain behavior behind the cache key; `monorepo-builds` — affected selection and task graphs.
- `docker-images` — image build and digest identity; `linux` — runner-level diagnosis; `observability` — run and deploy markers; `terraform` (planned), `cloud` (planned), `kubernetes` (planned) only when the deployment target is the constraint.

## External recommendations

None. No third-party action bundle, workflow template or reusable workflow is recommended or bundled. A copied workflow is an unpinned dependency with its own permissions and trust assumptions. The first-party fallback is this skill, its references and the official GitHub documentation; a proposed third-party action is reviewed as a dependency with a recorded pin and owner.

## Sources

- GitHub, *Workflow syntax* and *Events that trigger workflows* — `on`, filters, `needs`, `strategy`, `permissions`, activity types, fork behavior and merge queue. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax and https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows — accessed 2026-12-08.
- GitHub, *Contexts* and *Expressions* — availability, status functions, `hashFiles`, `fromJSON`, loose equality. https://docs.github.com/en/actions/reference/workflows-and-actions/contexts and https://docs.github.com/en/actions/reference/workflows-and-actions/expressions — accessed 2026-12-08.
- GitHub, *Running variations of jobs* and *Control workflow concurrency* — matrix, `include`, `exclude`, `fail-fast`, `max-parallel`, groups, cancellation, `queue`. https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations and https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency — accessed 2026-12-08.
- GitHub, *Dependency caching*, *Workflow artifacts* and *Store and share data* — key matching, scope, low-trust defaults, `cache-mode`, immutable names, retention, digest validation. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching and https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts — accessed 2026-12-08.
- GitHub, *Reuse workflows* and *Metadata syntax* — `workflow_call`, nesting, secrets, composite actions and runtimes. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows and https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax — accessed 2026-12-08.
- GitHub, *Enabling debug logging* — `ACTIONS_STEP_DEBUG`, `ACTIONS_RUNNER_DEBUG`, `runner.debug`. https://docs.github.com/en/actions/how-tos/monitor-workflows/enable-debug-logging — accessed 2026-12-08.
- `actions/checkout` v7.0.1 (2026-07-20) — default fork-checkout block and `allow-unsafe-pr-checkout`. https://github.com/actions/checkout/releases/tag/v7.0.1 — accessed 2026-12-08.
- `actions/cache` v6.1.0 (2026-06-26), `actions/setup-node` v7.2.0 (2026-12-02) and `actions/upload-artifact` v7.0.2 (2026-10-07) — cache major, ESM action, Node 24 runner requirement, cache outputs and direct upload. https://github.com/actions/cache/releases/tag/v6.1.0 and https://github.com/actions/setup-node/releases/tag/v7.2.0 and https://github.com/actions/upload-artifact/releases/tag/v7.0.2 — accessed 2026-12-08.

Action majors, runner images and platform limits change independently. Confirm the repository's actual refs and the current documentation before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Events and jobs](references/events-and-jobs.md) | You are choosing an event, writing filters, building `needs`, or designing a matrix and concurrency policy. |
| [Caching and artifacts](references/caching-and-artifacts.md) | Cache keys miss, artifacts collide or expire, or you need the cache-versus-artifact decision. |
| [Reuse and debugging](references/reuse-and-debugging.md) | You are factoring a reusable workflow or composite action, writing expressions, or diagnosing a failed run. |
| [Failure modes](references/failure-modes.md) | A workflow is not triggering, is skipped, is cancelled, or reports a result you cannot explain. |
| [Sources](references/sources.md) | You need the dated source register and version evidence for workflow behavior. |
