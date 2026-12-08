---
name: devops-ci-cd
description: "Design and review CI/CD pipelines as staged contracts: triggers, checkout, build, test, artifact publication, promotion, approval gates and a narrow deployment handoff. Use when a pipeline rebuilds per environment, artifacts are mutable, tokens are over-privileged, or evidence, idempotency and supply-chain controls need review. The skill prepares and reviews; the user applies pipeline changes and deploys."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: devops
  category: infrastructure-devops
  kind: capability
---

# CI/CD pipelines

## Purpose and activation

Outcome: one change travels through named stages, becomes one immutable artifact, collects evidence at each stage, and is promoted and deployed by identities that hold only the authority that stage needs. Build, promotion and deployment are separate decisions.

Activate this skill when:

- A pipeline rebuilds an image or package separately for staging and production, or the deployed commit does not match the reviewed commit.
- You must add build, test, package, publish, promotion or approval stages, or define a manual production gate.
- A workflow needs a review for unpinned actions, excessive token permissions, fork exposure or untrusted-input handling.
- Deploy jobs mutate production directly from build credentials, or re-runs create duplicate releases.
- You must define artifact retention, provenance evidence or a deployment handoff boundary.
- The question is how a change is built and promoted, not whether a release already deployed is healthy.

## When not to use

- **Post-deploy verification, smoke tests, canary analysis or rollback execution.** Use `devops-deployment`; `reliability-rollback` executes a rollback. This skill stops at the deployment handoff.
- **Version number policy, changelog, tags or release notes.** Use `devops-release`.
- **Environment inventory, parity, configuration precedence or secret separation.** Use `devops-environments`.
- **Provisioning, plan review, state or infrastructure drift.** Use `devops-infrastructure`; an infrastructure apply pipeline belongs there, with this skill only for shared stage shape.
- **Cost modelling, budgets or capacity planning.** Use `devops-cost`.
- **Secret storage, rotation, revocation or leak response.** Use `security-secrets`; this skill decides where a pipeline may read a reference and which identity may inject it.
- **Provenance policy, signing trust and dependency risk beyond pipeline wiring.** Use `security-supply-chain`.
- **Debugging an application failure after a deploy.** Use the owning application skill or `reliability-incident-response`.
- **Running a build, push, publish, approval, deploy or remote pipeline.** The user performs those actions after review.

## Project discovery

Establish before proposing edits. Inspect repository files read-only; ask for what is not visible.

| Area | What to find |
|---|---|
| Platform | CI system and edition, workflow file locations, hosted or self-hosted runners, runner image, concurrency model, retention limits. |
| Triggers | Events, branch and tag filters, path filters, schedules, manual dispatch, merge queue and who can start a privileged run. |
| Toolchain | Language, package manager, lockfile, build tool, compiler and runtime versions, container base, build backend and IaC tool when the pipeline applies infrastructure. |
| Stages | Current jobs, dependencies between them, required checks, timeouts, retries, matrix and parallelism. |
| Artifact | Artifact type, registry or store, tag or digest, signing, SBOM, provenance, retention and deletion authority. |
| Environments | Names, promotion order, deployment target, approval rules, environment-scoped variables and secrets. |
| Identity | Default workflow token permissions, per-job overrides, cloud or registry federation, stored credentials and their owners. |
| Supply chain | Third-party actions, reusable workflows, container images, plugins and whether each is pinned to a digest or full commit SHA. |
| Untrusted input | Fork and pull-request events, `pull_request_target`-style privileged triggers, artifact download from untrusted runs, expression interpolation into shell. |
| Evidence | Logs, test reports, scan results, provenance attestations, deploy markers, who can read and how long they persist. |
| Acceptance | The check that closes the task, the owner who accepts residual risk and the exact remote action left to the user. |

Record the platform version and runner image. Behavior, permission names, cache scope and OIDC claims differ by platform and edition; do not carry one vendor's syntax to another.

## Workflow

1. **Map one change end to end.** Follow a commit through trigger, checkout, install, test, build, publish, promote, approve and deploy. Name the artifact at each boundary and where it can change.
2. **Write the stage contract.** For every stage record input, command or action, output, evidence, timeout, retry policy and owner. A stage that produces nothing observable is either a check or dead weight.
3. **Fix artifact identity before anything else.** Choose one content identity, build it once and publish it. Make promotion and deployment consume that identity, never a branch or a fresh build.
4. **Separate the three decisions.** Build creates bytes; promotion selects an existing artifact for an environment; deployment applies it. A stage must not silently do two of these.
5. **Reduce authority per job.** Default the workflow token to read-only, grant the smallest write scope to the job that needs it, and use short-lived federated credentials for cloud and registry access. Keep production approval away from build execution.
6. **Pin the dependency graph.** Pin third-party actions and reusable workflows to a full commit SHA or the platform's immutable-release mechanism, and images to a digest. Pin toolchains through a version file or lockfile. Record every exception and its owner.
7. **Treat pull-request input as hostile.** Do not check out and execute fork code in a privileged trigger, do not interpolate event fields into a shell, and do not trust artifacts from an untrusted run. Split privileged metadata handling from unprivileged build.
8. **Define gates and evidence.** State which automated check blocks promotion, which human approval is required, what artifact identity and evidence the approver sees, and the documented emergency path. A gate that can be skipped by a re-run is not a gate.
9. **Design the deploy stage narrowly.** Make it environment-explicit, concurrency-safe and idempotent. It renders or diffs the change, applies only the approved artifact and then hands off to read-only verification.
10. **Validate without side effects.** Lint the pipeline definition, render the deployment output, run a plan or server-side dry-run where available, and exercise the pipeline on a non-production branch or environment. Record the exact command and result.
11. **Rehearse failure.** Simulate a failed test, failed publish, cancelled run, re-run and rejected approval. Confirm no duplicate release, orphaned artifact, skipped gate or half-published version.
12. **Report and stop.** Return changed files, stage contracts, evidence, checks actually run, unverified remote steps and the exact command the user must execute. Never claim a build, publish or deploy ran.

### Stage contract

| Stage | Input | Output | Evidence retained | Typical failure |
|---|---|---|---|---|
| Trigger | Event, ref, actor | Run identity and parameters | Event payload, actor, commit | Path or branch filter skips a required check |
| Checkout | Commit SHA | Workspace at exact commit | Resolved SHA | Shallow clone or moving ref |
| Restore cache | Lockfile hash, toolchain | Cache hit or miss | Key and hit/miss | Poisoned or stale cache |
| Install | Lockfile | Reproducible dependency tree | Lockfile hash, resolved versions | Unlocked install |
| Verify | Source and tests | Pass or fail per suite | Reports, coverage, JUnit or equivalent | Flaky or skipped required test |
| Build | Verified source | One artifact | Build log, inputs, SBOM | Non-reproducible inputs |
| Scan and sign | Artifact | Findings and signature | Scan report, attestation | Unsigned or mutable output |
| Publish | Artifact | Digest-addressed artifact | Registry digest, provenance | Partial or overwritten publication |
| Promote | Digest, target environment | Promotion record | Approver, artifact, environment | Rebuild instead of promotion |
| Deploy | Approved digest | Changed environment | Deploy marker, diff or plan | Non-idempotent apply |
| Hand off | Deployed identity | Verification task | Identity and timestamp | Verification folded into deploy |

### Artifact identity

| Artifact | Preferred identity | Acceptable secondary | Reject as identity |
|---|---|---|---|
| Container image | Content digest | Digest plus signed attestation | `latest`, branch name, short SHA |
| Package or library | Tarball or file hash | Registry version plus hash | Rebuilt version label |
| Static bundle | Bundle content hash | Commit SHA plus build number | Build timestamp alone |
| Infrastructure bundle | Rendered plan hash plus source commit | Module version plus lockfile | "Same branch" |

Promotion means copying or referencing the same bytes into the next environment and recording the digest. If the platform requires a new tag, tag the existing digest; never rebuild. Retention must keep at least the current and previous known-good artifact for every production environment, plus the evidence needed to explain them.

## Correctness, security, performance and operations

**Correctness**

- A green pipeline proves the checks ran, not that the product works. Keep verification a separate, named step.
- The deployed digest must equal the promoted digest. Read it back from the deployment target or release record.
- Make retries safe. A re-run must be a no-op for an already-published digest and must not duplicate a migration, release or external side effect.
- Fail closed on missing evidence. A skipped scan, expired approval or absent provenance is a failed gate, not a warning.
- Do not weaken a required check to make a branch green. Fix the check or record an explicit, time-boxed exception with an owner.

**Security**

- Default-deny workflow permissions and grant write scope per job. Production authority must not be available to build jobs or untrusted triggers.
- Prefer short-lived federated identity over stored cloud keys. Scope the trust policy to the repository, ref and environment, and verify the claim format in the platform's current documentation.
- Pin actions, reusable workflows and images to immutable references. An unpinned third-party action runs with your token and secrets.
- Never place secret values in workflow files, build arguments, command lines, cache keys, artifacts or logs. Pass references or mounted files; report only the location and type of any exposure.
- Treat fork code, pull-request titles and branch names as attacker-controlled. Use an intermediate environment variable or an action argument, not shell interpolation.
- Keep pipeline definitions under code review with named owners. An unreviewed workflow change can bypass every other control.

**Performance**

- Optimize the critical path, not the job count. Measure queue time, checkout, install, test, build and publish separately.
- Cache by lockfile and toolchain identity; do not cache credentials, build outputs that bypass tests, or directories shared with privileged workflows.
- Parallelize independent test suites, but keep one required aggregate check so a matrix cannot pass with a silent gap.
- Watch artifact size and retention cost. A larger artifact slows every promotion and consumes registry quota.
- Do not trade away a required check for speed. Record the before and after duration and the check that remained.

**Operations**

- Name the environment in every promotion and deploy record. A staging success is not a production guarantee.
- Make concurrency explicit: one production deploy at a time, or a documented serialization rule. A cancelled run must not leave a partial release.
- Define who may delete a known-good artifact and require a replacement before deletion.
- Keep a documented emergency path with the same audit trail, approver record and post-hoc review.
- Emit a deploy marker with artifact digest, environment, actor and timestamp so logs and dashboards can attribute behavior.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Rebuild per environment | Staging and production digests differ for one commit | Stop promotion, publish one digest, redeploy the promoted artifact, then remove the rebuild step. |
| Mutable reference | `latest` or a moving tag serves different code | Freeze the tag, identify the running digest, repin to digest or full SHA and record the update path. |
| Over-privileged token | A build job can write packages, releases or production | Reduce to job-level least privilege, rotate any exposed credential and review recent writes. |
| Fork or injection hazard | Privileged trigger checks out or executes fork code | Disable the path, rotate secrets and tokens, preserve logs, then redesign with an unprivileged build and privileged metadata job. |
| Secret exposure | A token appears in a log, artifact or cache key | Revoke and rotate first; remove the value from storage and logs; report location and type only. |
| Gate bypass | A manual run, edited check list or skipped job reaches production | Freeze deploys, diff the bypassed path, record the approver and add an enforceable control. |
| Partial publication | Some platforms or registries have the artifact, others do not | Republish by digest idempotently, verify every target, and make publication a single recorded step. |
| Cancelled run | A deploy stops midway or a lock is left held | Inspect target state before retry, release stale concurrency, and make apply a no-op when already converged. |
| Cache poisoning | A privileged job consumes cache written by untrusted code | Invalidate the cache, separate scopes, rebuild from lockfile and restrict who can write the cache. |
| Missing rollback artifact | The previous digest was deleted or expired | Stop the rollout, restore from the artifact store or rebuild from the recorded commit, then set retention. |
| Unverified claim | "Pipeline works" without a run, diff or lint result | Mark the stage unverified and name the command and owner that must close it. |

Diagnose in order: identify the failing stage from the run log; classify it as configuration, test, permission, registry, artifact mismatch, approval or concurrency, or environment; reproduce on a branch or non-production target before editing a required check. Do not "fix" a red pipeline by removing the failing check.

## Verification and completion criteria

Use the platform's own validator and the project's commands. Record command, environment, artifact identity and result; do not run remote mutations.

```bash
# Examples only after discovery: use the detected platform's validator.
<platform pipeline linter> <workflow file>
<project lint, typecheck and test commands>
<project build command>
<artifact digest command for the detected registry or builder>
```

Structural checks to perform read-only:

- Every stage has an input, output, evidence, timeout, retry policy and owner.
- Build, promotion and deployment are separate; promotion consumes a digest rather than rebuilding.
- The deploy stage names its environment and is concurrency-safe and idempotent.
- Workflow permissions are default-deny with per-job grants; production credentials are unavailable to build jobs.
- Every third-party action, reusable workflow and image is pinned; exceptions are recorded.
- Pull-request input is not executed in a privileged context.
- Approval gates, evidence retention, rollback artifact retention and the emergency path are documented.
- No secret value or destructive command appears in the reviewed files.

Complete when the pipeline definition lints against the detected platform, the artifact is built once and identified by digest, the promotion path consumes that digest unchanged, required checks and approval gates are present, a non-production dry-run or diff is recorded, retention and rollback evidence are stated, and every remote run, push, publish or deploy remains explicitly unexecuted.

## Related first-party skills

Load only the skills the pipeline actually crosses.

- `devops` — parent delivery model when stage ownership or environment classification is unclear.
- `devops-deployment` — post-deploy verification, smoke tests and canary after the handoff.
- `devops-release` — version policy, changelog and tag preparation.
- `devops-environments` — environment inventory, parity and configuration layering the pipeline targets.
- `devops-infrastructure` — plan review and apply pipelines for infrastructure changes.
- `devops-cost` — runner, artifact and retention cost when pipeline spend is the concern.
- `security-secrets` — secret storage, injection, rotation and leak response; `security-supply-chain` for provenance, signing and SBOM policy.
- `security` and `security-auditing` — threat framing for production access and evidence-backed review of existing controls.
- `observability` and `observability-metrics` — deploy markers and pipeline health signals.
- `reliability`, `reliability-rollback`, `reliability-incident-response` — rollback execution and incident command, not pipeline design.
- `testing`, `testing-integration`, `testing-end-to-end` — the suites the pipeline gates should enforce.
- `database-migrations` — ordering and compatibility when a deploy includes schema change; `performance` when build duration is the constraint.
- `docker`, `docker-images`, `docker-compose`, `docker-security`, `docker-operations` — image build, local reproduction, runtime and exposure concerns.
- `linux`, `linux-system`, `linux-networking`, `linux-security`, `linux-storage` — runner and host-level diagnosis when the failure is below the pipeline.
- `git` (planned) — branch protection and commit identity the pipeline trusts.
- `github-actions` (planned), `github-actions-workflows` (planned) — only when GitHub is the detected platform.
- `monorepo` (planned) — affected-project selection and shared pipeline structure.
- `kubernetes` (planned), `terraform` (planned), `cloud` (planned), `networking` (planned) — only when the deployment target is the actual constraint.

If a named skill is planned or unavailable, apply this skill's method and record the gap; do not invent its procedure.

## External recommendations

None. No external skill, workflow template, action bundle or pipeline snippet is recommended or bundled. CI platform behavior is edition- and version-specific, and an external workflow would be an unpinned dependency with its own trust and license terms. The first-party fallback is this skill, its references and the detected platform's official documentation; if a third-party action or reusable workflow is proposed, review it as a dependency with a recorded pin, owner and removal plan.

## Sources

- GitHub, *Workflow syntax for GitHub Actions*, living documentation — triggers, permissions, jobs, artifacts and caching. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08. GitHub.com and GitHub Enterprise Server differ; confirm the detected edition.
- GitHub, *Secure use reference*, living documentation — least-privilege tokens, secret masking, script injection, untrusted checkout, SHA pinning and self-hosted runner risk. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub, *OpenID Connect*, living documentation — short-lived cloud credentials and token claims. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-08. The default subject format changed for repositories created after 2026-07-15; verify the claim in use.
- GitHub, *Managing environments for deployment*, living documentation — required reviewers, wait timers, deployment branch rules and environment secrets. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08. Environment features depend on plan and repository visibility.
- GitLab, *Environments*, living documentation — static and dynamic environments, environment-scoped variables and stop actions. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08. Feature tiers differ.
- SLSA, *Specification v1.2*, Approved — Build track L0–L3, provenance and tamper resistance. https://slsa.dev/spec/v1.2/ and https://slsa.dev/spec/v1.2/build-track-basics — accessed 2026-12-08.
- NIST, *SP 800-218, Secure Software Development Framework (SSDF) Version 1.1*, 2022-02-03 — secure build and release practices. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
- The Twelve-Factor App, *Build, release, run*, 2017 — separation of build, release and run; immutable release identity. https://12factor.net/build-release-run — accessed 2026-12-08.
- OpenSSF, *Scorecard check documentation*, living — Dangerous-Workflow, Token-Permissions and Pinned-Dependencies checks. https://github.com/ossf/scorecard/blob/main/docs/checks.md — accessed 2026-12-08. Rule sets change.

Platform defaults, permission names, cache scope, OIDC claims and retention limits change. Confirm the installed platform and edition before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Pipeline stages](references/pipeline-stages.md) | You are defining stage contracts, artifact promotion, approval gates, idempotency or evidence retention. |
| [Permissions and supply chain](references/permissions-and-supply-chain.md) | You are reviewing token scopes, OIDC, fork hazards, pinning, provenance or secret handling. |
| [Failure modes](references/failure-modes.md) | A pipeline is failing, drifting, bypassed or partially published and you need a diagnosis sequence. |
| [Sources](references/sources.md) | You need the dated register, platform-edition boundaries or source-selection guidance. |
