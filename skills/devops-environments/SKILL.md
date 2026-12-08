---
name: devops-environments
description: "Design and review reproducible environments: inventory and ownership, a parity matrix, an allowed-difference register, configuration precedence, typed fail-closed startup validation, secret references and injection boundaries, preview environments and drift. Use when staging and production behave differently, configuration is ambiguous or hidden, or secrets risk entering artifacts. The skill produces reviewable configuration; the user applies it."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: devops
  category: infrastructure-devops
  kind: capability
---

# Environments and configuration

## Purpose and activation

Outcome: every environment has an owner, a purpose and an explicit contract. One artifact runs unchanged across environments, the small set of allowed differences is registered, and configuration is validated at startup so a wrong or missing value fails closed instead of silently changing behavior.

Activate this skill when:

- Staging and production run the same image but behave differently, and the cause is configuration, data or secrets.
- You must design per-environment configuration, precedence and secret injection for one service across several environments.
- Committed `.env` files, console edits or host-specific files make an environment irreproducible.
- A service starts with a missing or malformed value instead of refusing to start.
- You need preview or ephemeral environments without copying production data or credentials.
- Drift between the declared and effective environment must be detected and treated as a delivery defect.

## When not to use

- **Pipeline stage wiring, triggers, promotion or approval gates.** Use `devops-ci-cd`.
- **Canary, blue/green, smoke tests, post-deploy verification or rollout mechanics.** Use `devops-deployment`.
- **Provisioning the cluster, network, database or cloud account.** Use `devops-infrastructure`.
- **Cost model, budgets or capacity planning for environments.** Use `devops-cost`.
- **Secret generation, storage, rotation, revocation or leak response.** Use `security-secrets`; this skill owns only the reference and injection boundary.
- **Version numbering and release notes.** Use `devops-release`.
- **The application ignores a correctly injected variable because its config loader is wrong.** Use the owning framework skill, for example `backend-configuration`, after environment discovery.
- **A live incident in one environment.** Use `reliability-incident-response`; use `reliability-rollback` to execute a rollback.
- **Applying, restarting, promoting, deleting an environment or reading production secret values.** The user performs those actions after reviewing rendered output.

## Project discovery

Discover without printing values. Record names, sources, types and owners.

| Area | What to find |
|---|---|
| Inventory | Environment names, purpose, URL or account, data classification, promotion order, lifetime and owner. |
| Artifact | Image digest, package version or bundle hash each environment runs; where the identity is read back. |
| Runtime | OS or container base, runtime version, architecture, dependency lock and schema version. |
| Configuration sources | Defaults in code, committed files, deployment-platform values, runtime variables, mounted files and command-line overrides. |
| Precedence | Which source wins, whether conflicts are detected, and whether the order is documented and tested. |
| Schema | Config keys, types, required and optional fields, allowed ranges, defaults and unknown-key behavior. |
| Secrets | Store, reference syntax, runtime identity, injection mechanism, scope, rotation owner and consumers. |
| Data | Database, bucket, queue and third-party endpoints per environment; whether production data can reach lower environments. |
| Network and access | Boundaries, private endpoints, ingress, who can read or deploy, and break-glass path. |
| Drift | How definitions are versioned, who can change the console, and whether a rendered diff exists. |
| Preview | Whether ephemeral environments exist, naming, quotas, TTL, seeding, cleanup and cost owner. |
| Acceptance | The parity or startup check that closes the task and the owner who accepts residual risk. |

Record the IaC tool, orchestrator, secret store and configuration library versions. Precedence, secret reference syntax and default behavior differ by platform and version.

## Workflow

1. **Inventory the environments.** For each, record purpose, target, artifact source, configuration sources in order, secret source, data store, network boundary, access and owner. Separate persistent from ephemeral.
2. **Compare, do not assume.** Render the effective configuration for two environments and diff it. Look for digest differences, undocumented variables, host files, mutable mounts, debug flags and secrets embedded in images.
3. **Define the invariant.** State the one artifact identity and the configuration schema that must be identical everywhere. Name the fields that may differ and who may change them.
4. **Register allowed differences.** Write each permitted difference with its reason, scope, owner and expiry if temporary. Anything not registered is drift or a defect.
5. **Make precedence explicit.** Declare one order from lowest to highest priority. Reject conflicting definitions instead of relying on launch order or last-writer-wins.
6. **Type and validate at startup.** Parse configuration into a typed schema, require security-relevant keys, reject unknown keys where practical, apply only safe defaults, and fail before serving traffic.
7. **Separate secrets by reference.** Replace inline values with references resolved at runtime by the workload identity. Scope each secret to one environment and one workload; document rotation and the unavailable-store behavior.
8. **Add a parity check.** Provide a command or CI step that renders each environment, compares non-secret keys against the schema, and fails on an unexpected difference. Never print secret values in the diff.
9. **Design lifecycle.** For preview environments define create, seed, expire, destroy, quota and cleanup ownership. For persistent environments define change approval, rollback to the previous configuration set, and who may hotfix.
10. **Validate safely and stop.** Render and diff, run schema validation, start the workload with non-production configuration, confirm fail-closed behavior, and record the delta. Do not apply, restart, promote or delete; return the exact command for the user.

### Environment classes

| Class | Purpose | Data rule | Lifetime | Typical owner |
|---|---|---|---|---|
| Local | Developer iteration | Synthetic fixtures only | Developer-controlled | Developer |
| Test | Automated checks | Disposable, seeded | Per run | Delivery team |
| Preview | Review one change | Sanitized subset, never production credentials | Hours to days, TTL enforced | Change author plus platform |
| Staging | Pre-production verification | Production-like but isolated | Persistent | Delivery team |
| Production | Real users | Real data, strict access | Persistent | Service owner |
| Recovery | Disaster recovery | Restored or replicated data | Standby or activated | Reliability owner |
| Sandbox | Experiments and demos | Synthetic or public data | Bounded | Requesting team |

If a class has no owner, it will drift. If it has no data rule, production data will eventually appear there.

### Parity dimensions

| Dimension | Invariant or allowed difference | Evidence |
|---|---|---|
| Artifact digest | Invariant across staging and production | Digest read from each runtime |
| Runtime and OS base | Invariant within a promotion chain | Version or image digest |
| Dependency lock | Invariant for the same build | Lockfile hash |
| Configuration schema | Invariant keys and types; values may differ | Schema validation output |
| Endpoints and capacity | Allowed difference, registered | Rendered config diff |
| Credentials | Allowed difference by scope, never shared | Secret reference listing, names only |
| Feature flags | Allowed difference, registered with owner | Flag inventory |
| Data | Allowed difference with classification | Data-store mapping |
| Log level | Allowed difference, bounded | Config value, not secret |
| Schema version | Must be compatible across rollout | Migration record |

### Configuration precedence

Define one order and document it next to the schema. A common, portable shape is:

1. Built-in defaults that are safe for production.
2. Committed non-secret configuration for the environment.
3. Deployment-platform values for the environment.
4. Runtime environment variables or mounted files.
5. Explicit command-line overrides for a one-off operation.

The exact order depends on the detected platform: Docker Compose, for example, gives the shell environment precedence over `--env-file` and the project `.env` file, while a container orchestrator may resolve a mounted file differently. Confirm the mechanism rather than assuming a universal order. Whatever the platform, make the highest-precedence source intentional, logged by key name and never used to smuggle a secret value.

## Correctness, security, performance and operations

**Correctness**

- The same artifact digest must run in every environment in a promotion chain. A per-environment rebuild breaks parity before configuration is considered.
- A missing required key, an unknown enum value or a failed type parse must stop startup; test that path with a deliberately invalid value and confirm a non-zero exit before traffic. A warning followed by a default is fail-open.
- Keep the schema and the environment files in version control, reviewed together. A schema change without a rendered diff is incomplete.
- Compare effective configuration, not just files. Platform values and runtime overrides can change the result.

**Security**

- Configuration is not a secret store. Keep credentials in the platform secret store and inject a reference or mounted file at runtime; never bake a secret into an image layer, build argument, client bundle, cache key, artifact or log. Rotate before cleanup if exposure is possible.
- Scope secrets per environment and workload. A preview or staging environment must not hold production credentials or production data.
- Redact by key and pattern in validation errors. Print the key name and the reason, never the value or a connection string.
- Restrict who may read each environment's configuration and who may deploy. Treat the ability to change configuration as production authority.
- Fail closed on security-relevant settings: authentication, TLS verification, debug mode, admin endpoints and permissive CORS must not fall back to a development value.

**Performance**

- Measure startup validation and secret-fetch latency. A slow secret store at boot is an availability dependency, not a reason to add an unbounded timeout, and a failing dependency must not be masked by retries.
- Cache resolved configuration only with a bounded lifetime and a documented behavior when refresh fails; fetch only the secrets the workload needs.

**Operations**

- Name the environment in every claim and every configuration diff. A preview success is not production evidence.
- Define the previous known-good configuration set and how to restore it. A configuration rollback is separate from an artifact rollback.
- Record drift and an audit trail: who changed the console or a reference, when, and whether it was folded back into version control. Names and versions only.
- Give every preview environment a TTL, quota and owner. Unbounded environments consume quota and retain data.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Snowflake environment | A manual console or host edit cannot be reproduced | Capture the effective difference, move it into version control or declare it out of scope, then re-render. |
| Undetected drift | The next deploy silently changes behavior | Add a rendered diff and parity check; retain the output; reconcile the difference before deploying. |
| Ambiguous precedence | Two sources disagree and the winner depends on launch order | Define one order, reject conflicting keys at validation, and re-render. |
| Fail-open default | A missing secret falls back to a development value or disables auth | Remove the fallback, require the key, fail startup, then rotate anything that was exposed. |
| Secret in artifact | A token appears in an image layer, bundle, cache or log | Revoke and rotate first; remove the value; add a scan or review rule; report location and type only. |
| Shared production credential | Lower environments use the production secret "temporarily" | Stop, create scoped credentials and sanitized data, or mark the task blocked. |
| Wrong-environment deploy | A production value appears in staging or the reverse | Stop, diff the rendered configuration and secret scopes, restore the correct set, and add an environment assertion. |
| Leaking diagnostics | A startup error prints a connection string or token | Redact at the emitter by key; purge affected logs; re-test with a safe canary. |
| Preview sprawl | Ephemeral environments accumulate and retain data | Enforce TTL, quota and owner-based cleanup; delete through the platform, not by hand. |
| Stale secret | Rotation happened but the workload still uses the old reference | Verify the effective reference and version, refresh the workload, confirm the old value is denied. |
| Unverified parity | "They look the same" without a rendered diff | Mark the comparison unverified and name the command and owner that must close it. |

On any secret exposure: do not repeat the value, do not test it against a live service, and do not paste it into a ticket. Revocation and rotation precede cleanup.

## Verification and completion criteria

Use read-only rendering and non-production startup checks. Record command, environment, key names and result; never record secret values.

```bash
# Examples only after discovery: use the project's renderer and schema tool.
<project config render> --environment <name>
<project config diff> <environment-a> <environment-b>
<project config validate> --schema <path>
<project test command for startup validation>
```

Structural checks:

- Every environment has an owner, purpose, data classification and lifetime.
- The invariant artifact identity and the allowed-difference register are documented.
- Configuration precedence is one explicit order; conflicts fail validation.
- The schema is typed, required keys are enforced, and security-relevant defaults fail closed.
- Secret references, scopes, rotation and the unavailable-store behavior are documented.
- Preview lifecycle, quota, TTL and cleanup owner are defined.
- The rendered parity diff and a fail-closed startup test were run, or are listed as unverified.
- No secret value appears in a file, diff, log or report.

Complete when the environment inventory and allowed differences are explicit, the same artifact identity is consumed across the promotion chain, configuration is typed and validated before serving, secrets are referenced rather than embedded, a rendered diff and fail-closed test are recorded, rollback to the previous configuration set is described, and no environment was applied, restarted, promoted or deleted by the skill.

## Related first-party skills

Load only the skills the environment change actually crosses.

- `devops` — parent delivery model and environment classification; load `devops-release` for version context.
- `devops-ci-cd` — promotion stages and artifact identity that environments consume.
- `devops-deployment` — rollout, smoke tests and post-deploy verification once the contract is fixed.
- `devops-infrastructure` — provisioning and drift; `devops-cost` for preview quotas and environment spend.
- `security-secrets` — canonical secret storage, rotation, revocation and leak response.
- `security`, `security-auditing` and `security-supply-chain` — data classification, access review, isolation evidence and artifact trust.
- `observability` and `observability-logging` — environment labels, configuration version and redacted startup diagnostics.
- `reliability` and `reliability-rollback` — environment failure, disaster recovery and rollback execution.
- `database` and `database-migrations` — separate data stores, sanitized fixtures and schema compatibility.
- `docker`, `docker-compose`, `docker-security` and `docker-operations` — container configuration, secrets, precedence, isolation and runtime exposure.
- `linux`, `linux-system`, `linux-networking`, `linux-security` and `linux-storage` — host files, service environment, permissions and isolation when a host is the environment.
- `backend-configuration` — typed loader behavior inside the application; `performance` for startup and secret-fetch latency.
- `git` (planned) and `github-actions` (planned) — reviewed history and environment-scoped CI approvals.
- `kubernetes` (planned), `terraform` (planned), `cloud` (planned), `networking` (planned) and `monorepo` (planned) — orchestration, environment code, account boundaries, network isolation and shared configuration when detected.

If a named skill is planned or unavailable, apply this skill's method and record the gap; do not invent its procedure.

## External recommendations

None. Environment and secret-store behavior is platform-specific and changes by version, tier and region, so no external skill or configuration payload is recommended or bundled. A third-party template would be an unreviewed dependency and could embed unsafe defaults. The first-party fallback is this skill, its references, `security-secrets` for secret material and the detected platform's official documentation.

## Sources

- The Twelve-Factor App, *Config* and *Build, release, run*, 2017 — configuration separated from code and one build combined with per-deploy config. https://12factor.net/config and https://12factor.net/build-release-run — accessed 2026-12-08.
- Kubernetes, *Good practices for Kubernetes Secrets*, *ConfigMaps* and *Secrets*, living — object behavior, encryption at rest and least privilege. https://kubernetes.io/docs/concepts/security/secrets-good-practices/, https://kubernetes.io/docs/concepts/configuration/configmap/ and https://kubernetes.io/docs/concepts/configuration/secret/ — accessed 2026-12-08.
- Docker, *Secrets* and *Variable interpolation*, living — per-service mounts, build secrets, interpolation and precedence. https://docs.docker.com/compose/how-tos/use-secrets/ and https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/ — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living — environment-scoped secrets, variables and protection rules. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08. Plan and visibility limits apply.
- GitLab, *Environments*, living — static and dynamic environments, scoped variables and stop behavior. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08. Tier differences apply.
- NIST, *SP 800-218, Secure Software Development Framework (SSDF) Version 1.1*, 2022-02-03 — configuration and environment integrity practices. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.

Platform precedence, secret syntax, defaults and feature availability change. Confirm the installed platform versions before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Environment contract](references/environment-contract.md) | You are inventorying environments, building the parity matrix, registering allowed differences or defining precedence. |
| [Configuration and secrets](references/configuration-and-secrets.md) | You are adding typed validation, fail-closed startup, secret references, rotation or preview lifecycle. |
| [Failure modes](references/failure-modes.md) | Environments drift, a wrong value ships, a secret leaks or preview environments sprawl. |
| [Sources](references/sources.md) | You need the dated register, platform-edition boundaries or source-selection guidance. |
