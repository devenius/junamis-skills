---
name: devops
description: "Design safe, observable software delivery and infrastructure operations. Use when the request is broad or the delivery path is unclear: establishing CI/CD stages, environments, deployment strategy, infrastructure change control, cost limits or a release process, or choosing among the six devops capabilities."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: devops
  category: infrastructure-devops
  kind: workflow
---

# DevOps

## Purpose and activation

Outcome: a delivery path in which every change is identifiable, reviewable, gated, reversible and observable, with a named owner for each gate. This family is the entry point when the request is broad or the concern is not yet classified.

Activate this skill when:

- "Set up our delivery process", "our deploys are scary", "review how we ship" or "make this production-ready".
- You must decide how build, test, artifact, approval and deployment stages fit together.
- Environments, configuration, infrastructure, cost or releases are entangled and need one coherent plan before a narrow change.
- A change needs a risk classification, a rollback prerequisite or a production-access decision that spans more than one capability.
- You need to route to one or more of the six children below.

## When not to use

- **A specific delivery stage is already the task.** Use `devops-ci-cd` (planned) for build, test, artifact, approval and deployment stages.
- **A release is being deployed or verified.** Use `devops-deployment` for immutable artifacts, smoke tests, canary and post-deploy verification.
- **A version is being prepared.** Use `devops-release` for semver, changelogs, compatibility and release verification.
- **Environment parity, configuration or secret separation is the concern.** Use `devops-environments` (planned).
- **Provisioning, networking, access or drift is the concern.** Use `devops-infrastructure` (planned).
- **Budgets, utilization, egress, storage or capacity is the concern.** Use `devops-cost` (planned).
- **Users are failing now.** Stabilise through `reliability-incident-response`; use `reliability-rollback` to revert a specific release.
- **The task is application code, a local refactor or a feature.** Use `software-engineering` or the owning framework skill.
- **The task is a security review, secret policy or authorization design.** Use `security`, `security-auditing` or `security-secrets` (planned).
- **The task is a schema change with live data.** Use `database-migrations`; delivery sequencing comes back here only if the release path also changes.
- **Vendor selection, contract negotiation or list-price comparison without usage data.** Out of scope; that is procurement.

## Project discovery

Establish before recommending a delivery design. Ask for what you cannot inspect and record assumptions.

| Area | What to find |
|---|---|
| Product and repository | Service or library, monorepo or single package, languages, build tool, package manager, lockfiles, current branch and commit. |
| Delivery platform | CI system, runners, pipeline definitions, permissions, concurrency, artifact store, deployment mechanism and who can trigger it. |
| Artifact identity | Image digest, package version, commit SHA, build number or bundle hash; how the deployed identity is read back. |
| Environments | Names, purpose, URLs, data classification, promotion order, parity, access and change windows. Map preview or ephemeral environments separately from production. |
| Configuration and secrets | Config source, per-environment overrides, secret injection, rotation and what must never appear in logs or artifacts. |
| Change control | Approval gates, required reviewers, freezes, production access, emergency path and audit expectations. |
| Observability | Health and readiness signals, dashboards, error rate, latency, saturation, deploy markers and alert routing. |
| Reversibility | Known-good artifacts, retention, rollback procedure, schema compatibility, backups and restore evidence. |
| Cost and capacity | Current spend or quota, unit-cost driver, egress and storage limits, and who owns the budget. |
| Acceptance | The measurable condition that closes the task, plus the owner who accepts residual risk. |

If the delivery platform is unavailable, work from repository configuration and state clearly which claims are inferred.

## Workflow

1. **Map the current path.** Follow one change from commit to user-visible behavior. Name every stage, manual step, artifact and environment. A diagram is optional; a complete list is not.
2. **Define artifact identity and promotion.** One immutable artifact per build, promoted rather than rebuilt between environments. Record how its version, digest or commit is verified at runtime.
3. **Classify the change.** Separate reversible application changes, data or schema changes, infrastructure changes, configuration changes and access changes. Note blast radius, duration and whether the old state can be restored.
4. **Set gates and evidence.** For each stage, state the entry condition, the check, the evidence retained and the owner who may pass it. Prefer automated evidence over a verbal "looks fine".
5. **Choose the smallest sufficient rollout.** Recreate, rolling, blue/green or canary are options, not defaults. Select from traffic shape, state compatibility, rollback speed and team capability.
6. **Make rollback real.** Name the known-good artifact, the ordered reversal, the data-loss boundary and the decision threshold. A rollback plan that has never been exercised is a hypothesis.
7. **Make it observable.** Define the deploy marker, the user-facing symptom, the error budget or threshold and the person who watches it after the change.
8. **Handle cost and capacity explicitly.** State the expected resource delta and the limit that would trigger a stop. Do not trade reliability for an unmeasured saving.
9. **Implement the narrowest improvement.** Change one stage or control at a time, validate it in a non-production environment, and keep unrelated platform rewrites out.
10. **Record and hand off.** Write the stages, owners, evidence, rollback and open risks. Stop before any apply, deploy, tag or publish; the user performs those actions.

### Choosing a child skill

Load one child for execution. Never load all six.

| Child | Load when | Do not load when |
|---|---|---|
| `devops-ci-cd` (planned) | You are designing or reviewing build, test, artifact, approval or deployment pipeline stages. | The pipeline exists and the question is how a release is verified or versioned. |
| `devops-deployment` | A release strategy, immutable artifact, smoke test, canary or post-deploy verification is the task. | You are only changing pipeline configuration or preparing the version record. |
| `devops-environments` (planned) | Reproducibility, environment parity, configuration layering or secret separation is the concern. | The environments are fixed and only a rollout is being chosen. |
| `devops-infrastructure` (planned) | Provisioning, networking, access, drift or infrastructure-as-code review is the concern. | The change is application delivery with no infrastructure delta. |
| `devops-cost` (planned) | Budgets, utilization, egress, storage or capacity planning is the concern. | Cost is a side note to a delivery change and no usage data exists. |
| `devops-release` | You are preparing a version: semver, changelog, compatibility or release verification. | The version exists and the task is deploying or verifying the live environment. |

Not every child may be available in the current catalog. Load the child that matches the task; if it is unavailable, use this skill's method, state the gap and do not invent that child's detailed procedure.

## Correctness, security, performance and operations

**Correctness**

- A green pipeline is evidence about the pipeline, not proof that the product works. Verify at least one real user path after a deploy.
- Keep artifact identity consistent from build to runtime. A tag that can be rebuilt or moved is not an identity.
- Pipeline and infrastructure changes need validation before apply: syntax check, plan or diff, and a non-production run. Record the exact command and result.
- Make repeated runs safe. A retried stage must not duplicate a migration, a publish or an external side effect.

**Security**

- Use least-privilege CI identities, short-lived credentials and environment-scoped approvals. Do not place long-lived secrets in pipeline files, build arguments or logs.
- Pin third-party actions, images and plugins to a digest or immutable version. Treat mutable `latest` references as an unreviewed dependency.
- Keep production access separate from build access. A build job should not be able to mutate production unless that exact authority is documented and approved.
- Redact secrets and personal data from logs, artifacts, screenshots and reports. If a secret is exposed, stop, revoke it and record the incident; do not paste the value.
- Treat repository and pipeline configuration as code under review. An unreviewed pipeline change can bypass every other control.

**Performance**

- Deployment speed is not the objective; recovery speed and change lead time are. Measure the path, not the number of stages.
- Canary and smoke checks need a defined observation window and a comparison baseline. A short green window over low traffic proves little.
- Cost, latency and reliability trade-offs belong in the change record. Record the expected delta and the limit that would stop the rollout.

**Operations**

- Name the environment for every claim. A preview URL is not production, and a staging success is not a production guarantee.
- Define who watches the change, for how long, and what triggers a stop. An unobserved deploy is an unfinished deploy.
- Respect freezes, maintenance windows, data residency and approval rules. When they conflict with speed, escalate the decision rather than bypassing it.
- Keep an emergency path with the same audit trail. "Break glass" is a documented procedure, not an absence of one.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Mutable artifact | The same tag or `latest` serves different code on different days | Introduce digest or commit identity, rebuild once, promote that artifact, and record the change. |
| Environment confusion | A check passes on preview or staging but production is broken | Re-run the check against the named production target; report which environment was actually verified. |
| Missing rollback | The team discovers during an incident that the prior artifact is gone | Stop the rollout, restore a known-good artifact from the artifact store or rebuild from the recorded commit, then add retention. |
| Pipeline bypass | A manual deploy skips tests or approval | Freeze further changes, diff the bypassed path against the documented one, and add a control that does not depend on memory. |
| Secret leakage | A token appears in a build log or artifact | Revoke and rotate first, then remove the value from storage and logs; report location and type only. |
| Cost surprise | A rollout increases egress, storage or instance count beyond budget | Stop scaling, quantify the delta, and return the decision to the budget owner. |
| Unverified claim | "The deploy is fine" with no endpoint, version or timestamp | Mark the check unverified, name the missing evidence and keep the task open. |

When blocked, report what could not be inspected, why, the risk that remains and which access or decision would unblock it. Never present an unrun check as passed.

## Verification and completion criteria

Use project-native checks and record the command, environment, artifact identity and result.

- Validate pipeline and infrastructure definitions with the project's linter, plan or dry-run before any apply.
- Build once and confirm the artifact digest or version matches what the deployment references.
- Run the release in a non-production environment and confirm the health, readiness and at least one critical user path.
- Confirm the deployed version or commit equals the intended artifact, not just that the endpoint returns HTTP 200.
- Confirm rollback assets exist and that the reversal has been exercised or explicitly marked unexercised.
- Confirm logs and artifacts contain no secret value and that the change is attributable to a commit and an approver.

Complete when:

1. Every stage has an entry condition, evidence and owner.
2. Artifact identity and environment mapping are explicit.
3. A rollback path, data-loss boundary and stop condition are recorded.
4. Observability and cost impact are named.
5. Every unverified area is listed as unverified, with the reason and the owner who must close it.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- Family children: `devops-ci-cd` (planned), `devops-deployment`, `devops-environments` (planned), `devops-infrastructure` (planned), `devops-cost` (planned), `devops-release` — select by the table above.
- `git` (planned): branch, tag and history safety for the change record.
- `linux` (planned): process, service, permission and host-level diagnosis when a deployment fails below the application layer.
- `security`: threat framing for delivery and infrastructure changes.
- `observability` (planned): metrics, logs, traces, deploy markers and alert routing.
- `reliability`: SLOs, failure isolation and recovery design; `reliability-rollback` owns executing a rollback.
- `software-engineering`: the safe change workflow for the application code being delivered.
- `database-migrations`: expand/contract and rollback limits when a release includes schema change.
- `testing` (planned): the test strategy that pipeline gates should enforce.

If a related skill is unavailable, use this skill's method, state the gap and do not invent its detailed procedure.

## External recommendations

None. Delivery safety depends on the project's platform, artifact store, access model and change policy, so a generic external skill adds little authority. Treat any external recommendation as conditional advice; this skill's evidence, least-privilege and user-executes-production rules remain authoritative. The first-party fallback is this skill, its children and the references below.

## Sources

- The Twelve-Factor App, "Build, release, run" and "Config" (12factor.net, referenced 2026-12-07) — immutable build-to-release promotion and configuration separation.
- SLSA specification v1.0, 2023 (slsa.dev/spec/v1.0/) — artifact provenance and tamper resistance.
- Google SRE Workbook, "Canarying Releases" (sre.google/workbook/canarying-releases/, referenced 2026-12-07) — canary comparison and abort criteria.
- Kubernetes documentation, "Deployments" (kubernetes.io/docs/concepts/workloads/controllers/deployment/, referenced 2026-12-07) — rollout and revision behavior; confirm against the cluster version in use.
- NIST SP 800-53 Rev. 5, 2020 — configuration and change management control families.
- First-party `deploy-verify` and `release-prep` skills, reviewed 2026-12-07 — source of the read-only verification and user-executes-release rules.

Versions and platform behavior change. Confirm the current documentation and the project's installed versions before making a compliance claim. These sources were referenced, not re-fetched, for this revision.

## Reference map

| File | Load when |
|---|---|
| [Delivery model](references/delivery-model.md) | You need a stage-by-stage delivery plan, artifact identity rules, gate evidence or a risk classification. |
| [Change safety](references/change-safety.md) | A change is destructive, irreversible, production-facing or needs an approval, stop condition or blocked-work report. |
