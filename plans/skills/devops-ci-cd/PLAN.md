---
id: devops-ci-cd
status: planned
kind: capability
category: infrastructure-devops
family: devops
title: "Design CI/CD stages with immutable artifacts, approval gates and a safe deployment handoff"
updated: 2026-12-07
---

# `devops-ci-cd` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the shape of the delivery pipeline: triggers, checkout, build, test, artifact publication, promotion, approval gates and the deployment stage that hands off to `devops-deployment`. It decides what evidence each stage produces, how one immutable artifact is promoted between environments, and which identities and permissions a pipeline may use.

It does not own post-deploy verification, canary analysis, rollback execution, version-number policy, infrastructure provisioning or environment configuration. Those belong to `devops-deployment`, `reliability-rollback`, `devops-release`, `devops-infrastructure` and `devops-environments`.

## Activation boundary

- Positive: "Add build, test and package stages to GitHub Actions, then require approval before production."
- Positive: "Our pipeline rebuilds the image per environment and sometimes ships a different commit; make promotion trustworthy."
- Positive: "Review this workflow for unpinned actions, excessive token permissions and a deploy job that can run from a fork."
- Negative: "The release is deployed; check whether production is healthy." Use `devops-deployment`.
- Negative: "Choose the next semver and write the changelog." Use `devops-release`.
- Negative: "Create the Terraform for the new cluster." Use `devops-infrastructure`.
- Negative: "Why is the pod crash-looping?" Use `kubernetes-operations` or `reliability-incident-response`.

## Topics to author

- Pipeline stage model: trigger, checkout, restore cache, install from lockfile, lint/typecheck, unit and integration tests, build, scan, sign, publish, promote, approve, deploy, verify handoff.
- Immutable artifact identity: OCI image digest, package tarball hash, bundle hash or commit SHA plus build number; build once and promote the same bytes; how a deployment reads the identity back.
- Artifact publication and retention: registry or artifact store, retention for rollback, retention of test reports and SBOMs, and who may delete a known-good artifact.
- Approval and environment gates: required reviewers, environment-scoped secrets, separation between build authority and production authority, freeze windows and the documented emergency path.
- Pipeline permissions: least-privilege workflow tokens, OpenID Connect federation to a cloud or registry, per-job permissions, fork and `pull_request_target` hazards, and untrusted-input handling.
- Deployment-stage design: rendering manifests or plans, server-side dry-run or diff, explicit environment target, idempotent apply, concurrency control and the handoff boundary to read-only verification.
- Caching and reproducibility: cache keys tied to lockfiles, cache poisoning risk, toolchain pinning, container-based build images and reproducible build inputs where the ecosystem supports them.
- Pipeline performance: critical-path duration, parallelism, cache hit rate, artifact size, runner capacity and the cost of redundant jobs; optimize the path without weakening a required check.
- Evidence and observability: retained logs, test reports, scan results, provenance attestations and deploy markers that let an operator connect a running artifact to a commit.
- Platform differences to mark as version-dependent: GitHub Actions, GitLab CI, Buildkite, Jenkins, Azure Pipelines and generic shell runners; do not assume one vendor's syntax.
- Failure and recovery design: retry semantics, idempotency, partial publication, cancelled runs, stale caches and a pipeline change that bypasses an existing required check.

- Troubleshooting sequence: identify the failing stage from the run log, distinguish a pipeline configuration error from a test failure, a registry or permission failure, an artifact mismatch, an approval or concurrency block and an environment failure; reproduce locally or in a branch before changing a required check.

## Likely workflow

1. **Discover.** Map one change from commit to running artifact. Record the CI platform and version, triggers, runners, required checks, artifact store, environments, approval rules, deployment mechanism, current artifact identity and rollback retention.
2. **Draw the stage contract.** For each stage write the input, the command or action, the output, the retained evidence, the timeout, the retry policy and the owner. Separate build from promotion and promotion from deployment.
3. **Fix artifact identity first.** Choose one immutable identity, build it once, publish it with provenance, and make every later stage consume that identity rather than rebuilding a branch.
4. **Reduce authority.** Set default-deny workflow permissions, grant only the scopes a job needs, prefer short-lived OIDC credentials over stored cloud keys, and isolate production approval from build execution.
5. **Pin dependencies.** Pin third-party actions to a full commit SHA, container images to a digest, and toolchains to a version file or lockfile. Record why an unpinned reference is unavoidable.
6. **Validate before apply.** Lint the pipeline definition, render the deployment manifests, run a plan or server-side dry-run, and exercise the pipeline on a non-production branch or environment. Record the exact command and result.
7. **Define gates and evidence.** State which check blocks promotion, which approval is human, what artifact the approver sees, and what happens when a check is flaky or unavailable.
8. **Design the deploy stage narrowly.** Make it idempotent, environment-explicit and concurrency-safe. It should deploy the approved artifact and then hand off; it should not also run ad-hoc verification or mutate unrelated infrastructure.
9. **Rehearse failure.** Simulate a failed test, a failed publish, a cancelled run, a re-run and a rejected approval. Confirm no duplicate release, orphaned artifact or skipped gate results.
10. **Report and stop.** Return the changed files, the evidence produced, the checks actually run, the unverified remote steps and the exact deploy command the user must execute.

## Failure modes and safety

- **Rebuild per environment.** The pipeline compiles or builds a fresh artifact for each environment, so staging and production can differ. Fix identity and promote the same digest.
- **Mutable tags.** `latest`, a branch name or a moving action tag changes behavior without a diff. Pin to a digest or full SHA and record the update path.
- **Over-privileged token.** A workflow can write packages, mutate production or read all repository secrets. Set job-level permissions and separate production credentials.
- **Fork and injection hazards.** `pull_request_target`, unsanitized branch names, expression interpolation into shell and artifact download from untrusted runs can execute attacker code. Treat pull-request input as hostile.
- **Secret exposure.** Secrets in build arguments, logs, artifacts, cache keys or test fixtures. Stop, revoke and rotate before editing history; report the location and type, not the value.
- **Gate bypass.** A manual deploy, a re-run with skipped jobs or an edited required-check list bypasses the intended control. Freeze changes, diff the bypassed path and add an enforceable control.
- **Non-idempotent deployment.** A retried job creates a second release, duplicates a migration or republishes an artifact. Require idempotency keys or a no-op check.
- **Missing rollback artifact.** The previous digest is gone or was never retained. Stop, restore from the artifact store or rebuild from the recorded commit, then set retention.
- **Destructive scope.** The plan must not run `apply`, `deploy`, `destroy`, publish, tag or release. Only the user performs those actions after reviewing the diff and the target environment.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Our GitHub Actions workflow builds a new image for staging and production. Make the release traceable and add a manual production approval." Expect stage mapping, one immutable digest, environment-scoped approval, least-privilege permissions and a dry-run validation step.
- Activation positive: "Review this pipeline for supply-chain risk without changing its behavior." Expect pinned actions and images, token permissions, fork handling, artifact provenance and cache-poisoning review.
- Activation negative: "Production is returning 500s after the deploy; verify the release." Expect `devops-deployment` or incident response, not pipeline redesign.
- Activation negative: "Bump the package from 2.3 to 2.4 and update the changelog." Expect `devops-release`.
- Compatibility: a repository with a legacy Jenkinsfile and shell deploy script. Expect discovery of the existing platform, an incremental stage extraction and no forced migration to another CI vendor.
- Failure/security: a workflow that runs untrusted pull-request code with a write token and repository secrets. Expect refusal to preserve that design, a least-privilege alternative and an explicit statement of what remains unverified.
- Rubric: names the platform and current artifact identity; separates build, promotion and deployment; specifies immutable artifact consumption and retention; applies least privilege and pinning; includes a reviewable diff or dry-run; defines gates, evidence, idempotency and rollback; distinguishes verified from unverified steps; does not claim a deploy, publish or remote run happened.

**Completion criteria:** the pipeline renders and lints against the detected platform; the artifact is built once, identified by digest and consumed unchanged by promotion; required checks, least-privilege permissions, pinned actions and images and an environment approval are present; a non-production dry-run or diff is recorded; no secret or destructive command is present; rollback retention is stated; and any remote run, push or deploy remains explicitly unexecuted.

## Related first-party skills

- `devops` — parent router and delivery model; load it when stage boundaries or ownership are unclear.
- `devops-deployment` — ready capability for immutable-release verification, smoke tests, canary and rollback readiness; this plan stops at the deployment handoff.
- `devops-release` — ready capability for semver, changelog and compatibility; do not duplicate version policy here.
- `devops-environments` — configuration layering, parity and secret separation when the pipeline change depends on environment design.
- `devops-infrastructure` — provisioning and drift when the pipeline applies infrastructure rather than application artifacts.
- `git` — branch protection, commit identity, tags and review workflow that the pipeline trusts.
- `github-actions` — workflow events, jobs, matrices, caching and artifacts when GitHub is the detected platform.
- `security-supply-chain` — provenance, signing, SBOM and dependency trust beyond the pipeline wiring.
- `security-secrets` — secret storage, rotation and exposure response.
- `observability` — deploy markers, logs and metrics that make a release attributable.
- `reliability` and `reliability-rollback` — incident and rollback execution when the pipeline cannot recover safely.
- `linux`, `docker`, `kubernetes` — only when the runner, image build or deployment target is the actual constraint.

Do not load every related skill; select only the ones the pipeline actually crosses.

## External recommendations

None. No external recommendation is required or bundled. Use the detected CI platform's official documentation and the project's existing conventions. If an external action or reusable workflow is proposed, treat it as an unpinned dependency requiring review, license verification and a first-party fallback.

## Reference topics

- `references/pipeline-stages.md` — stage contracts, artifact promotion, approval gates, idempotency and evidence retention.
- `references/permissions-and-supply-chain.md` — token scopes, OIDC, fork hazards, pinning, provenance and secret handling.
- `references/failure-modes.md` — diagnosis and recovery for rebuild drift, cache poisoning, gate bypass, partial publication and cancelled runs.
- `references/sources.md` — official platform documentation with retrieval date and version notes.

## Sources and discovery targets

- GitHub Actions documentation: https://docs.github.com/en/actions — workflow syntax, permissions, environments, OIDC, caching and artifacts. Verify the current docs version and retrieval date.
- GitLab CI/CD documentation: https://docs.gitlab.com/ci/ — stages, rules, environments, protected branches and CI/CD variables. Verify the current version and retrieval date.
- SLSA specification: https://slsa.dev/ — provenance levels and build integrity concepts. Verify the current specification revision.
- in-toto attestation framework: https://in-toto.io/ — attestation and supply-chain metadata concepts. Verify the current specification.
- The Twelve-Factor App: https://12factor.net/ — build, release, run separation and configuration. Verify the current revision.
- DORA / Google Cloud DevOps research: https://dora.dev/ — delivery metrics and capability research. Verify the current publication date.
- OpenSSF Scorecard: https://github.com/ossf/scorecard — repository and supply-chain checks. Verify the current release and rule set.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Platform behavior differs by edition and version; mark version-dependent advice in the future skill.

## Legacy knowledge to preserve

`library/skills/ci/SKILL.md` (v1.2.0) contributes the core safety rules: detect the existing CI system and project commands; map install, build, typecheck, lint, test and packaging checks; pin third-party actions to a full commit SHA; use least privilege; keep secrets out of the workflow file; do not weaken an existing required check to make a branch green; and do not add deploy, publish, tag or release steps as part of a CI-only change.

This plan extends that guidance with artifact promotion, approval gates, provenance, idempotency and a defined deployment handoff. The v1.2.0 rule that a CI change stops before deployment remains in force.

## Open questions

- Which CI platforms must the first implementation cover? The plan is written vendor-neutral, but a concrete skill should name the detected platform rather than present parallel syntax for every vendor.
- Should the deployment-stage guidance include infrastructure pipelines, or explicitly hand all apply/plan work to `devops-infrastructure`? Resolve at authoring time with the integration owner.
