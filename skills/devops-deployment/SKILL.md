---
name: devops-deployment
description: "Plan and verify deployments as immutable releases with exact artifact identity, environment naming, smoke tests, canary comparison and rollback readiness. Use after the user deploys to staging or production, or when designing a rollout strategy. Verification is read-only; the skill never deploys, publishes, tags or sends write requests."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: devops
  category: infrastructure-devops
  kind: capability
---

# DevOps deployment

## Purpose and activation

Outcome: an immutable release whose exact artifact is known, whose environment is named, whose critical paths were checked with read-only evidence, and whose rollback path exists before it is needed.

Activate this skill when:

- The user says a release was deployed and asks whether it is healthy.
- You must design a rollout: immutable artifact, rolling, blue/green, canary or recreate.
- You need smoke tests, a canary comparison, a stop condition or a rollback readiness check.
- A health endpoint returns 200 but someone wants to know whether the product actually works.
- You must compare the deployed version, commit or digest with the intended release.

## When not to use

- **Executing the deployment.** The user or their platform performs deploy, promote, apply and restart. This skill prepares and verifies; it does not run them. Rollback execution belongs to `reliability-rollback`.
- **Building or changing the pipeline.** Use `devops-ci-cd` (planned).
- **Preparing the version, changelog or semver bump.** Use `devops-release`.
- **Executing a rollback during an incident.** Use `reliability-rollback`; `reliability-incident-response` owns the incident. This skill only prepares and verifies rollback readiness.
- **Provisioning infrastructure or changing network and access.** Use `devops-infrastructure` (planned).
- **Environment configuration, parity or secret separation.** Use `devops-environments` (planned).
- **Feature testing, regression suites or load-test design.** Use `testing` (planned); this skill uses a short post-deploy smoke set, not a full test plan.
- **Sending POST, PUT, PATCH or DELETE requests, logging in as a real user, or testing payment and other write paths.** Out of scope. Report the path as unverified and ask the user to run a controlled check.
- **Attacking or penetration-testing the environment.** Use `security-auditing` with explicit authorization.
- **Debugging an application error found after deploy.** Verification reports the finding; fixing belongs to the owning application skill.

## Project discovery

Establish before probing or recommending a rollout:

| Area | What to find |
|---|---|
| Environment | Exact name and base URL: local, preview, staging, production or recovery. Never infer production from a URL shape. |
| Release identity | Version, commit, image digest, build number and deploy timestamp; where the runtime exposes each one. |
| Intended artifact | The artifact the user meant to deploy, its source commit and the release record that lists smoke checks. |
| Platform and strategy | Hosting platform, rollout mechanism, replica count, traffic routing, canary population and previous revision. |
| Health signals | Health and readiness endpoints, expected status codes, response fields, latency budget and dependency checks. |
| Critical paths | The short list of user journeys that must work, with exact method and path. Prefer unauthenticated read-only endpoints. |
| Access | Whether read-only probes are authorized, whether a read-only identity exists, rate limits and maintenance windows. |
| Baseline | Previous version's error rate, latency and saturation, plus the observation window and stop threshold. |
| Reversibility | Known-good artifact, rollback procedure, schema compatibility, migration state and who decides. |
| Data and secrets | Whether responses contain personal data; what must be redacted from evidence. |

Ask for the base URL if it is not given. If the user cannot provide the release record, ask for the intended version and smoke list rather than inventing them.

## Workflow

1. **Freeze the target.** Record environment, base URL, intended version or digest, commit, deploy timestamp and who deployed. State the time zone.
2. **Confirm artifact identity.** Read the version, commit or digest the running system exposes and compare it with the intended release. A mismatch means the old version is still serving or the wrong artifact went out: fail, do not continue as if healthy.
3. **Check health, then readiness.** Send `GET <base>/health` and, if it exists, `GET <base>/ready`. Expect the documented status within the documented latency. A healthy process with a failing readiness check usually means a dependency is down: report it as a finding, not a pass.
4. **Run the documented smoke set.** For each critical path from the release record, send one GET and record status, latency and a small content assertion. Do not send write methods. If a path requires a write, mark it unverified and name the owner who must check it.
5. **Inspect redirects and auth walls.** Do not follow a redirect into a login page and call the path healthy. Report the redirect, the final location and what it implies.
6. **Evaluate canary or partial rollout.** Compare the canary population with the baseline over the agreed window: error rate, latency percentiles, saturation and dependency errors. Name the population, window and stop threshold. Global metrics that hide the canary are not evidence.
7. **Check rollback readiness.** Confirm a known-good artifact exists, the reversal order is known, schema and data changes are compatible with the old version, and a decision owner is available. Do not execute the rollback.
8. **Decide.** `complete` when identity, health, readiness and critical smoke paths pass and the observation window is acceptable. `failed` when a critical path or identity check fails. `blocked` when access, the release record or a required endpoint is missing.
9. **Report evidence.** Include environment, artifact identity, each check with timestamp, status code, latency and result, plus what was not checked. Stop at the report; the user decides whether to roll back or fix forward.

### Rollout selection

| Situation | Default | Trade-off |
|---|---|---|
| Stateless service, fast startup, few replicas | Rolling with readiness gate | Old and new versions coexist briefly; verify compatibility. |
| Need instant switch and capacity is available | Blue/green | Doubles capacity; database and session compatibility still matter. |
| High-traffic user-facing change with a measurable baseline | Canary with a defined population and window | Needs comparable traffic, reliable metrics and a stop owner. |
| Single instance or stateful host | Recreate with a maintenance window | Downtime is explicit; rollback restores the prior artifact. |
| Schema change with old and new code | Expand/contract release sequence | The deploy is not independently reversible; coordinate with `database-migrations`. |

Use the platform's existing mechanism. This skill supplies the safety model, not a new deployment tool.

## Correctness, security, performance and operations

**Correctness**

- A 200 from health proves the process answers. It does not prove routing, dependencies, authentication or the critical journey work.
- Compare the exact deployed identity, not a version label that could be reused. If the platform exposes a build timestamp, use it with the commit.
- Run the same check before and after when possible. A path that was already broken is not a regression, but it is still a finding.
- Treat cache, CDN and session affinity as part of the system. A stale edge can serve the old version after a correct deploy.
- Do not retry a failing write to "see if it works now". This skill never writes.

**Security**

- Probe only with authorization, only the named environment, only GET requests. No POST, PUT, PATCH or DELETE, and no real user or customer session.
- Do not use discovered credentials or a production admin token. If authentication is required, ask for a read-only probe identity and confirm its scope.
- Redact tokens, cookies, personal data and internal hostnames from evidence. Record status codes and paths rather than full response bodies.
- Respect rate limits and do not turn verification into a load test. A handful of checks is enough; scale only with explicit approval and a bounded plan.
- Never weaken TLS verification, authorization or a security header to make a check pass. Report the failure.

**Performance**

- Record latency for each check and compare it with the release's budget. A correct response outside the budget is a finding.
- Canary evaluation needs percentiles and a baseline over a comparable window. A short green window over low traffic proves little.
- Do not interpret a cold start, a cache miss or one region as the steady-state result. Name the condition.
- Keep probes small so they do not distort the metrics being observed.

**Operations**

- Name the environment in every claim. A preview or staging success is not a production guarantee.
- Define the observation window and stop condition before the rollout, not after a bad signal.
- Keep the previous known-good artifact until the new release has passed its window and the rollback target is no longer needed.
- Record the deploy marker so logs, traces and dashboards can be read against the change.
- If a migration shipped with the deploy, state whether the old application version can still run against the new schema.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Health green, product broken | `/health` returns 200 but checkout or login fails | Run the documented smoke set; fail the deployment on the critical path, not on health alone. |
| Old version still serving | Version or digest differs from the intended release | Treat as failed; identify the routing or rollout cause, then ask the user to redeploy or complete promotion. |
| Environment mistaken | A preview URL is reported as production | Stop, correct the environment name, and re-run against the intended target only with authorization. |
| Redirect called a pass | A protected path redirects to login and the check reports 200 | Report the redirect and final location; mark the protected path unverified unless a read-only identity was approved. |
| Canary hidden by aggregate metrics | Overall error rate is flat while the canary is failing | Compare the canary population directly; if the platform cannot segment it, report the comparison as inconclusive. |
| Rollback target missing | No prior artifact or the artifact store expired it | Stop the rollout, record the gap and require a forward-fix or restore plan before continuing. |
| Write attempted during verification | A POST is sent to a payment or mutation path | Stop immediately, report the action and its target, and check whether the write took effect; never retry it. |
| Unverified claim | "Looks good" without endpoint, timestamp or version | Mark the check unverified and keep the deployment open. |

When blocked, report the environment, what could not be checked, why, the risk that remains and what access or decision would unblock it. Never present an unrun check as passed.

## Verification and completion criteria

Verification is read-only and evidence-based. Use the project's documented endpoints and an approved identity.

Example read-only probes, only after authorization and only against the named environment:

```bash
curl -sS -o /dev/null -w '%{http_code} %{time_total}\n' <base>/health
curl -sS -o /dev/null -w '%{http_code} %{time_total}\n' <base>/ready
curl -sS -o /dev/null -w '%{http_code} %{time_total} %{redirect_url}\n' <base>/<critical-path>
```

Record for each check: environment, URL or path, method, timestamp, status, latency, expected result and observed result.

Complete when:

1. The environment is named and matches the authorized target.
2. The deployed version, commit or digest matches the intended release.
3. Health, readiness and every documented critical smoke path pass, or each failure is reported with evidence.
4. Canary or partial-rollout evidence is compared with a baseline over a stated window, or is marked inconclusive.
5. Rollback readiness is recorded, including artifact, schema compatibility and decision owner.
6. Every unverified path is listed as unverified with the reason.
7. No write request, real-user login or secret value was used.

## Related first-party skills

If a named related skill is planned or unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

- `devops`: the family entry point when the delivery design is also unclear.
- `devops-release`: produces the version and release record that defines the intended artifact and smoke list.
- `devops-environments` (planned): environment parity and configuration when the environment itself is suspect.
- `reliability-rollback`: owns executing and verifying a rollback after a failed deployment.
- `reliability-incident-response`: owns the incident when users are actively failing.
- `observability` (planned): dashboards, error rate, traces and deploy markers used for canary and post-deploy evidence.
- `security`: authorization and threat framing for production access and probe identities.
- `git` (planned): commit and tag identity when the runtime exposes a SHA.
- `linux` (planned): process, service, port, DNS and certificate diagnosis when a probe fails below the application.
- `database-migrations`: schema compatibility when a deploy includes a migration.

If a related skill is unavailable, use this skill's method, state the gap and do not invent its detailed procedure.

## External recommendations

None. Deployment tooling and platform behavior vary too much for a generic external skill to be authoritative, and verification requires authorization for the exact environment. Treat any external recommendation as conditional advice; the read-only, named-environment and user-executes-deploy rules here remain authoritative. The first-party fallback is this skill and its references.

## Sources

- Kubernetes documentation, "Deployments" and "Rolling back a Deployment" (kubernetes.io/docs/concepts/workloads/controllers/deployment/, referenced 2026-12-07) — revision identity and rollout behavior; confirm against the cluster version.
- Google SRE Workbook, "Canarying Releases" (sre.google/workbook/canarying-releases/, referenced 2026-12-07) — canary population, baseline and abort criteria.
- The Twelve-Factor App, "Build, release, run" (12factor.net, referenced 2026-12-07) — immutable artifact promotion.
- SLSA specification v1.0, 2023 (slsa.dev/spec/v1.0/) — provenance and artifact integrity.
- First-party `deploy-verify` skill, reviewed 2026-12-07 — source of the GET-only, read-only verification and version-match rules.

Platform versions and endpoint conventions change. Confirm the current documentation and the project's deployed version before making a compliance claim. These sources were referenced, not re-fetched, for this revision.

## Reference map

| File | Load when |
|---|---|
| [Verification protocol](references/verification-protocol.md) | You are executing post-deploy checks, defining smoke evidence, or evaluating a canary. |
| [Rollback readiness](references/rollback-readiness.md) | You need to prove a deployment is reversible, define a stop condition, or report a missing rollback target. |
