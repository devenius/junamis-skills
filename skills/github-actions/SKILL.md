---
name: github-actions
description: "Understand and design GitHub Actions as an execution platform: events, runs, jobs, steps and runners; contexts and expressions; GITHUB_TOKEN permissions; cache and artifact boundaries; reusable workflows; environments and approvals; and selection among the workflow, security and release capabilities. Use when the task is broad, spans several concerns, or the platform model is unclear. Detailed syntax and release mechanics belong to the children."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: github-actions
  category: infrastructure-devops
  kind: framework
---

# GitHub Actions

## Purpose and activation

Outcome: each workflow has one named trigger, an explicit trust boundary, authority limited to the job that needs it, reproducible inputs, observable results and a deployment path that can be stopped. This family explains how GitHub executes a workflow and selects the narrowest child for the actual task.

Activate when:

- The request is broad: "review our GitHub Actions setup", "make CI safe", or "why does our automation behave differently on forks?"
- You must decide between a workflow change, a security review and a release change, or explain how the three interact.
- The execution model is unclear: which event creates a run, what a job inherits, where a context value comes from, or what a runner actually is.
- You need the permission, cache, artifact or environment model before editing a workflow.
- You must choose between a reusable workflow and a composite action, or a production workflow's approval model is in question.

## When not to use

- **Authoring or debugging events, filters, jobs, `needs`, matrices, concurrency, cache steps, artifact steps, expressions or composite actions.** Use `github-actions-workflows`.
- **Threat modeling, least-privilege token design, action pinning policy, script injection, fork trust, artifact trust, cache poisoning or secret lifecycle.** Use `github-actions-security` and `security-secrets`; this family states the boundary, not the review procedure.
- **Environment approvals, OIDC federation, immutable release identity, provenance, tags, publishing authentication or failed-release response.** Use `github-actions-releases`.
- **Vendor-neutral pipeline stages, artifact promotion, deployment handoff or infrastructure apply.** Use `devops-ci-cd` or `devops-infrastructure`.
- **Post-deploy health checks, canaries or rollback execution.** Use `devops-deployment`, `reliability-rollback` or `reliability-incident-response`.
- **Version policy, changelog or release notes.** Use `devops-release`.
- **Branch model, commit hygiene or merge strategy.** Use `git-workflow`; repository protection settings are a hosting concern confirmed in GitHub settings.
- **Editing files, pushing, dispatching, re-running, approving or changing repository settings.** The user performs every remote action.

## Project discovery

Inspect the repository read-only and ask for what is not visible.

| Area | What to find |
|---|---|
| Platform | github.com or GitHub Enterprise Server and version; plan and repository visibility, because environment and policy features differ. |
| Workflow inventory | Files under `.github/workflows` (subdirectories are not valid); `name`, `on` events, activity types, filters, jobs, `needs`, matrices, timeouts, concurrency and the required aggregate check. |
| Runners | `runs-on` labels, hosted image or self-hosted group, architecture, network reach and runner version. |
| Authority | Top-level and per-job `permissions`, `GITHUB_TOKEN` use, `id-token`, repository/organization/environment secrets and variables. |
| Dependencies | Every `uses` reference, local action, reusable workflow and container image; whether actions are pinned to a full commit SHA or covered by an adopted workflow dependency lockfile, and whether external reusable workflows are pinned to a full SHA. |
| Data | Cache keys and paths, artifact names, retention, digests and whether any artifact crosses a trust boundary. |
| Environments | Environment names, required reviewers, wait timer, deployment branch/tag rules, environment secrets and who can bypass. |
| Observed state | Recent run conclusions, queue times, failure classes, pending or missing required checks, and the owner who accepts residual risk. |
| Acceptance | The check that closes the task and the exact remote actions left to the user. |

Record the platform edition and runner image. A behavior documented for github.com may be absent or gated on GitHub Enterprise Server, and hosted runner images move independently of action versions.

## Workflow

1. **Fix the platform context and inventory.** Name the edition, visibility, plan, default branch, fork policy, and every workflow with its trigger and required-check status. Find duplicate or orphaned automation before adding another file.
2. **Trace one run end to end.** Follow event → run → job → step → runner for a single change. Record the ref and commit actually checked out, the token available at each job, the cache and artifact inputs, and the environment gate.
3. **Name the trust boundary.** Mark where untrusted input enters: fork code, pull-request metadata, issue comments, artifacts from another run, branch names and manual inputs. State which job may see secrets or a write token.
4. **Classify the task and select one child.** Use the selection table below. If the task spans concerns, sequence them: model and permissions first, then workflow mechanics, then release authorization. Do not load all three children by default.
5. **Apply platform invariants before local preferences.** Default the token to read-only, grant writes per job, pin third-party code, keep production authority out of build jobs and make the artifact identity explicit. The children own the detailed checks.
6. **Choose the composition shape.** Use a reusable workflow when whole jobs must be shared with their own permissions and environment; use a composite action when only a step sequence is shared. Do not use a reusable workflow to hide a permission problem.
7. **Make failure observable.** Every job needs a name, a timeout and a result that a required check can consume. A job that can fail without failing the required aggregate check is not a gate.
8. **Validate read-only and report.** Parse the YAML, compare `uses` references, inspect `permissions` and `on`, and review the diff. Use the repository's existing linter if it has one. Return the model you found, the selected child, the invariants that hold or are missing, the unverified remote behavior and the exact action the user must take.

### Execution model

| Layer | Unit | Defined by | What it decides |
|---|---|---|---|
| Trigger | Event plus filters and activity types | `on` | Whether a run is created at all, and which ref and payload it receives. |
| Run | One execution of a workflow file at a ref | Workflow file, commit, actor, attempt | The `github` context, the run identity and which jobs are eligible. |
| Job | A unit scheduled onto one runner | `runs-on`, `needs`, `if`, `permissions`, `environment`, `strategy` | Which runner, what authority, what gate and what runs in parallel. |
| Step | One action call or shell command | `uses` or `run` | The actual work; steps share the job workspace and process environment. |
| Runner | The machine or container executing a job | Label, group, image or self-hosted registration | Available tools, network location, isolation and runtime compatibility. |

Jobs are isolated from each other by default: each gets its own workspace and token, hosted jobs also get a fresh VM, and self-hosted jobs share a machine unless the runner is designed to be ephemeral. Share data through job outputs, artifacts or a cache deliberately; do not assume a file written by one job exists for another.

### Contexts and expressions

Contexts are typed objects evaluated before or during a run: `github`, `env`, `vars`, `job`, `jobs`, `steps`, `runner`, `secrets`, `strategy`, `matrix`, `needs` and `inputs`. Availability is not uniform: `secrets` is unavailable in job-level `if`, `hashFiles` is limited to step-level keys, and `jobs` exists only in a reusable workflow. Expressions use `${{ ... }}`, single-quoted strings, loose equality and `success()`, `always()`, `failure()` and `cancelled()`. An `if` without a status function gets an implicit `success()`. Treat every event field as data: an expression expanded directly into a `run` script is a shell-injection boundary.

### Permission model

`GITHUB_TOKEN` is created for the workflow run and scoped per job. If any permission is named, all unnamed permissions become `none`; a job-level block replaces the workflow-level block for that job. Start from `contents: read` and add only what the job proves it needs. `id-token: write` is for OIDC and does not grant repository write access. Repository, organization and environment secrets are a separate authority: environment secrets are released only after protection rules pass, and a reusable workflow receives only secrets explicitly passed or inherited.

### Cache and artifact model

| Store | Purpose | Scope | Do not use for |
|---|---|---|---|
| Cache | Reuse expensive, regenerable inputs across runs | Key, branch/ref and default-branch fallback; low-trust triggers default to read-only cache access | Secrets, authoritative build outputs, cross-trust-boundary handoff |
| Artifact | Persist a run's output and pass it between jobs | One workflow run, named, retained, digest-reported | Dependency installation, mutable shared state, a message bus |

Artifacts are not a substitute for a registry and caches are not evidence. A cache miss must degrade to a correct rebuild. An artifact consumed by a privileged job must come from a run at the same trust level; the security child owns that review.

### Environments and release boundary

An `environment` on a job creates a deployment record and subjects the job to protection rules: required reviewers, wait timer, deployment branch/tag rules and custom rules. Approval admits the job, not each step. Environment names are case-insensitive and a workflow can create an environment implicitly; an implicitly created environment has no protection until an administrator configures it.

This family owns the gate model. `github-actions-releases` owns how a release is identified, authorized, published and verified, including OIDC and provenance.

### Selection among capabilities

| Request | Load | Why |
|---|---|---|
| "Add a matrix", "cache pnpm", "why did `needs` skip", "debug this step" | `github-actions-workflows` | The artifact is workflow syntax and behavior. |
| "Is this workflow safe?", "pin actions", "fork can read a secret", "artifact from a fork" | `github-actions-security` | The artifact is a threat model and control decision. |
| "Require approval before production", "publish with OIDC", "make the release immutable" | `github-actions-releases` | The artifact is release authorization and identity. |
| "Design build → test → promote → deploy" without a platform commitment | `devops-ci-cd` | Stage contracts and artifact promotion are vendor-neutral. |

If two children genuinely apply, state the order and keep one owner per artifact. Post-deploy verification belongs to `devops-deployment`; branch and review policy belongs to `git-workflow`. Do not let a workflow skill make a release-authorization decision, or a security skill redesign a matrix.

## Correctness, security and operations

**Correctness**

- The checked-out commit must be the commit whose result is reported. `pull_request` checks out the merge ref by default; `github.sha` is the merge commit, while `github.event.pull_request.head.sha` is the head. Choose deliberately and say which one the check represents.
- A skipped workflow leaves required checks pending. Path, branch and commit-message filters can therefore block a pull request rather than passing it.
- A matrix is one logical check made of many jobs. Require an aggregate job that depends on all matrix legs; otherwise a cancelled or skipped leg can look green.
- Exceptions expire. Record any `continue-on-error`, unpinned reference or missing gate with an owner and a removal condition.

**Security**

- Default-deny token permissions and grant writes per job. Production credentials must not be reachable from a job that executes pull-request code.
- Pin third-party actions to a full commit SHA or use the repository's adopted workflow dependency lockfile. Pin external reusable workflows to a full commit SHA; the lockfile does not cover `jobs.<id>.uses`. A tag can move; a branch can be rewritten.
- Treat fork code, event payload text, artifact contents and manual inputs as attacker-controlled. Keep them out of shell interpolation and out of privileged jobs.
- Do not put secrets in workflow files, cache paths, artifact names, command lines or logs. If exposure is suspected, report the location and type, stop, and route to `security-secrets`.
- Self-hosted runners are not ephemeral by default. A public repository with a self-hosted runner is a persistent-compromise risk, not a cost optimization.

**Performance**

- Measure queue time, checkout, dependency restore, test and build separately. A faster job that hides a required check is not an improvement.
- Cache by lockfile and toolchain identity, not by branch name alone. A cache that is never reusable is storage cost without benefit.
- Bound matrix width with `max-parallel` and prune unsupported combinations with `exclude`. Do not multiply jobs to avoid fixing a slow suite.
- Hosted runner labels such as `ubuntu-latest` move. Pin a specific image label when reproducibility matters, and verify the image has the tools the job assumes.

**Operations**

- Every workflow has an owner, a purpose and a review path. Workflow files belong under CODEOWNERS or the repository's equivalent.
- Name the environment in every deployment record. A staging success is not a production guarantee.
- Keep a documented break-glass path with the same audit trail, and review its use.
- Re-runs are not evidence of a fix. Compare the run, commit, attempt and logs before and after a change.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Run never starts | No run for a push or pull request | Check event name, activity type, filter order, default-branch requirement and fork approval. Do not add a manual trigger as a silent workaround. |
| Required check pending | Branch protection waits on a workflow that was filtered out | Make the required workflow run on every relevant change, or separate the path-specific job from the always-present aggregate check. |
| Over-broad authority | A test job can write packages, releases or environments | Reduce the job-level `permissions` block, rotate anything exposed and review recent writes by the token. |
| Untrusted code in a privileged run | `pull_request_target` or `workflow_run` checks out or executes fork content | Stop the workflow, rotate exposed credentials, preserve logs and redesign as an unprivileged build plus a privileged metadata job. |
| Environment gate bypassed | Production ran without the expected reviewer or branch rule | Freeze deploys, read the deployment record and environment settings, restore the rule and record the exception. |
| Runner incompatible | An action fails before its first step on a self-hosted runner | Check the action runtime (`node20`/`node24`) against the runner version; upgrade the runner or choose a compatible action major. |
| Unverified claim | "The workflow is fixed" without a run or diff | Mark the behavior unverified, name the exact run or check the user must perform, and do not close the task. |

Diagnose in order: confirm the run exists; identify the trigger and resolved ref; find the first failing job; classify as definition, permission, dependency, runner, cache/artifact, environment or expression; reproduce on a non-production branch before changing a required check. Never "fix" a red required check by removing it.

## Verification and completion criteria

Verification is read-only. Use the repository's files, the GitHub UI or read-only CLI queries, and record what was not observed.

```bash
# Inventory and parse; no remote mutation.
find .github/workflows -maxdepth 1 -type f \( -name '*.yml' -o -name '*.yaml' \)
git diff -- .github/workflows
gh workflow list
gh run view <run-id> --log-failed
```

`gh` commands require an authenticated session and read permission; if unavailable, ask the user for the run view rather than guessing. Never run `gh workflow run`, `gh run rerun`, `gh api` with a write method, or any command that changes repository settings.

Structural checks to perform read-only:

- Every workflow has a `name`, at least one `on` event and an owner.
- The default `permissions` is read-only and each write is justified by a job.
- Every third-party action is a full commit SHA or covered by an adopted lockfile; every external reusable workflow is a full commit SHA; local actions and reusable workflows are identified.
- The job that executes untrusted code has no secrets, no write token and no production environment.
- The required check is produced by a job that cannot be skipped by a path or matrix gap.
- Artifacts have unique names, a retention choice and a consumer; no artifact crosses from an untrusted run into a privileged one.
- Deployment jobs name an environment with protection rules; the approval model is documented and break-glass is recorded.
- Timeouts and concurrency groups are set where a hung or racing job would matter.

Complete when the execution model, trust boundary, selected child and outstanding remote actions are written down; the YAML parses; every invariant above is either satisfied or listed as a gap with an owner; and no workflow run, approval, push or settings change is claimed to have happened.

## Related first-party skills

Children — select by the artifact, never load all:

- `github-actions-workflows` — events, filters, jobs, `needs`, matrices, concurrency, cache and artifact steps, reusable and composite actions, expressions, debugging. Use when the deliverable is workflow behavior.
- `github-actions-security` — least-privilege `GITHUB_TOKEN`, `id-token`, pinning, untrusted input, `pull_request_target`/`workflow_run` hazards, fork and artifact trust, secret boundaries, action review and cache poisoning. Use when the deliverable is a threat decision.
- `github-actions-releases` — environments and reviewers, OIDC federation, immutable artifacts, provenance and attestations, tags and GitHub releases, publish authentication, release verification. Use when the deliverable is a release.

Cross-domain, only when the task crosses them:

- `devops-ci-cd` — stage contracts and artifact promotion; `devops-deployment` — post-deploy verification and canary.
- `devops-release` — version policy; `devops-environments` — environment inventory; `devops-infrastructure` — plan and apply.
- `security-supply-chain` — provenance, signing and SBOM policy; `security-secrets` — secret lifecycle and leak response.
- `git` and `git-workflow` — object identity, branch model, reviewable history and protected-branch expectations.
- `monorepo` and `monorepo-builds` — affected-project selection and task graphs feeding CI; `docker`, `docker-images`, `docker-security` — container build and runtime.
- `linux` — runner-level diagnosis; `observability` — run, deploy and failure markers that make automation attributable.
- `terraform` (planned), `cloud` (planned), `kubernetes` (planned) — only when the deployment target is the actual constraint.

## External recommendations

None. No third-party skill, action bundle, reusable workflow or workflow template is recommended or bundled. A copied workflow is an unpinned dependency with its own permissions, trust assumptions and license, and it can silently diverge from the repository's platform edition. The first-party fallback is this family, its references and the official GitHub documentation; any proposed third-party action or workflow is reviewed as a dependency with a recorded pin, owner and removal plan.

## Sources

- GitHub, *Workflow syntax* and *Events that trigger workflows* — triggers, filters, jobs, permissions, matrices, concurrency, fork behavior. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax and https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows — accessed 2026-12-08.
- GitHub, *Contexts reference* and *Evaluate expressions* — context availability, status functions, `hashFiles`, loose equality. https://docs.github.com/en/actions/reference/workflows-and-actions/contexts and https://docs.github.com/en/actions/reference/workflows-and-actions/expressions — accessed 2026-12-08.
- GitHub, *Dependency caching reference* — key matching, scope, low-trust defaults, `cache-mode`, eviction. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub, *Workflow artifacts* and *Store and share data* — artifact versus cache, retention, digest validation, immutable names. https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts and https://docs.github.com/en/actions/tutorials/store-and-share-data — accessed 2026-12-08.
- GitHub, *Reuse workflows* and *Metadata syntax* — `workflow_call`, inputs/secrets/outputs, nesting, composite actions, action runtimes. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows and https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax — accessed 2026-12-08.
- GitHub, *Managing environments for deployment* — reviewers, wait timer, branch rules, environment secrets, plan limits. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitHub, *Secure use reference* and *Securely using pull_request_target* — token scope, pinning, untrusted checkout, cache risk, checkout v7 protection. https://docs.github.com/en/actions/reference/security/secure-use and https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target — accessed 2026-12-08.
- `actions/checkout` v7.0.1 (2026-07-20) and `actions/setup-node` v7.2.0 (2026-12-02) — fork-checkout block and `allow-unsafe-pr-checkout`; ESM action and cache outputs. https://github.com/actions/checkout/releases/tag/v7.0.1 and https://github.com/actions/setup-node/releases/tag/v7.2.0 — accessed 2026-12-08.
- `actions/upload-artifact` v7.0.2 (2026-10-07) and `actions/runner` v2.338.2 (2026-10-26) — direct upload, Node 24 runner requirement, progressive runner rollout. https://github.com/actions/upload-artifact/releases/tag/v7.0.2 and https://github.com/actions/runner/releases/tag/v2.338.2 — accessed 2026-12-08.

Platform behavior, permission names, runner images and action majors change independently. Confirm the edition and the actual reference in the repository before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Workflow model](references/workflow-model.md) | You need the event-to-run-to-job-to-step chain, context availability, runner choice, reusable-workflow or composite-action shape. |
| [Security and permissions](references/security-and-permissions.md) | You need the token, secret, pinning, fork, cache or artifact trust model before a security review. |
| [Release and environments](references/release-and-environments.md) | You are defining an approval gate, environment boundary, immutable artifact or release handoff. |
| [Failure modes](references/failure-modes.md) | A run is missing, stuck, wrongly privileged or inconsistent, and you need a platform-level diagnosis sequence. |
| [Sources](references/sources.md) | You need the dated source register, edition boundaries or version evidence. |
