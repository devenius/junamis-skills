---
name: production-architecture-environments
description: "Design and review development, staging and production separation together with multi-application monorepo delivery: per-environment configuration, data, credentials, identity and network; affected builds and per-app deploys; artifact provenance, protected promotion gates and rollback. Use when lower environments hold production secrets or data, several apps ship from one repository, or a promotion or rollback path is undefined. Produces a reviewed delivery design; the user applies it."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: production-architecture
  category: infrastructure-devops
  kind: capability
---

# Production architecture: environments and monorepo delivery

## Purpose and activation

Outcome: lower environments reproduce the delivery system without inheriting production authority; each deployable in a monorepo promotes one immutable, attributed artifact through protected environments; and promotion and rollback are reversible, recorded operations rather than rebuilds.

Activate this skill when:

- You must design or review the development, staging and production split across configuration, data, credentials, identity and network.
- Several applications, services, workers or static sites ship from one repository and it is unclear what to build, what to deploy and in what order.
- Staging, preview or test environments can reach production secrets, production data or production deploy authority.
- CI holds long-lived cloud keys, or one credential can deploy to every environment.
- A release must be promoted by artifact identity, with provenance, approval and a rollback target.
- A deploy partially succeeded and some applications are new while others are old.

The deliverable is a reviewed environment and delivery design with an evidence checklist. The user builds, promotes, deploys, migrates and rolls back after review.

## When not to use

- **A single service's configuration contract, precedence or secret references only.** Use `devops-environments`.
- **Pipeline syntax, stage wiring, triggers or approval-gate implementation.** Use `devops-ci-cd`.
- **Post-deploy health checks, smoke tests, canary analysis or verifying a running release.** Use `devops-deployment`.
- **The workspace task graph, cache keys or affected-build mechanics.** Use `monorepo-builds`; this skill consumes its selection output.
- **Package boundaries, public entry points or dependency direction.** Use `monorepo-structure`.
- **Version numbers, changelogs, tags and release records.** Use `devops-release`.
- **Executing a rollback during a live incident.** Use `reliability-rollback`; `reliability-incident-response` owns the incident.
- **Schema design, migration authoring or backfill mechanics.** Use `database-migrations`; this skill owns sequencing across applications and environments.
- **Provisioning accounts, clusters, networks, DNS or TLS.** Use `devops-infrastructure`.
- **Secret generation, storage, rotation, revocation or leak response.** Use `security-secrets`; this skill owns scoping and the injection boundary.
- **Reading production secret values, or applying, restarting, promoting or deleting an environment.** The user performs those actions.

## Project discovery

Discover without printing values. Record names, sources, types, owners and versions.

| Area | What to find |
|---|---|
| Environments and deployables | Names, purpose, URL or account, data classification, promotion order, lifetime and owner; apps, services, jobs, workers and static sites, and which are independently released or bundled. |
| Workspace tooling | Package manager and workspace protocol, task runner, affected-build command, lockfile and CI cache. |
| Artifact identity and provenance | Image digest, bundle hash or function archive; where identity is written and read back; who builds, how it is attested and who verifies the attestation. |
| Configuration | Sources per environment, precedence, schema, and what is baked into the artifact. |
| Data | Database, bucket, queue and third-party endpoints per environment; whether production data can reach a lower one. |
| Identity and credentials | Human and workload identities, federation or OIDC trust, token lifetime and scope; secret store, reference syntax, injection, rotation owner and consumers. |
| Network | Boundaries, private endpoints, egress, ingress and which environment can reach another. |
| Protection and rollback | Required reviewers, wait timers, branch rules, freeze, bypass; previous artifact per deployable, retention, schema compatibility, feature flags and decision owner. |
| Acceptance | The parity, isolation and promotion checks a reviewer accepts, and who authorizes production. |

## Component responsibilities

| Component | Responsibility | Must not own |
|---|---|---|
| Environment definition and protection | Name, purpose, target, data class, owner, reviewers, branch rules and freeze windows. | Secret values, shared production credentials or application authentication. |
| Artifact registry/store | Immutable artifacts addressed by digest, retention and access control. | Environment-specific configuration. |
| CI identity broker | Issues short-lived, narrowly scoped credentials to a workflow. | Standing access to every environment. |
| Build and promotion pipeline | Produces one artifact per deployable from one commit with provenance, then moves that identity through protected gates. | Rebuilding between environments or approving its own promotion. |
| Secret manager | Stores scoped secrets and issues references to one workload and environment. | Sharing one credential across environments. |
| Data seeding | Produces synthetic or sanitized fixtures for lower environments. | Copying production data or credentials. |
| Rollback store | Keeps previous artifacts, configuration sets and migration state. | Being replaced by "redeploy main". |

## Workflow

1. **Inventory and classify environments and deployables.** Build a matrix of environment × deployable with purpose, artifact, data store, identity, network, protection and owner; local, test, preview, staging, production and recovery have different data rules and lifetimes. Include preview and recovery environments.
2. **Draw five isolation boundaries.** For configuration, data, credentials, identity and network, record what is shared and what must be separate. A different URL is not isolation; a shared database, secret or deploy identity makes two hostnames one environment.
3. **Name the trust boundaries.** For each hop — developer → CI → registry → deploy identity → environment → data store → admin plane — state who authenticates whom and what a compromise yields. Lower environments are untrusted relative to production.
4. **Forbid production material below production.** Production secrets, customer data, production signing keys and production deploy authority must not exist in development, test, preview or staging. Use synthetic data and scoped credentials; if someone asks for a production copy, refuse and offer a fixture or sanitized subset.
5. **Choose the isolation model.** Separate accounts or projects give the strongest boundary; separate clusters or namespaces are weaker but cheaper; a single host with directory separation is weakest. Pick the smallest model that meets the risk, and write the trigger that forces an upgrade.
6. **Define artifact identity and provenance.** Build once per deployable, address the artifact by digest, record the source commit and build identity, and attach or verify provenance before promotion. Never promote a mutable tag or a branch head that can move.
7. **Confirm the deployable boundary.** For each deployable record its artifact, environment matrix, dependencies, health check and rollback unit, and confirm that a shared-package change selects every consumer. Selection mechanics belong to `monorepo-builds`; compatibility, ordering and the per-app procedure to `monorepo-deployment`.
8. **Protect the higher environments.** Require reviewers, restrict deployable branches and tags, add wait or freeze windows, and remove administrator bypass where the platform allows it. Protection is authorization, not secrecy.
9. **Issue short-lived CI identity.** Prefer workload identity federation or OIDC over stored keys. Scope the trust to repository, branch and environment; grant the minimum permissions; keep production tokens out of pull-request jobs that run untrusted code.
10. **Separate data ownership.** Each environment owns its stores. Lower environments get fixtures with a documented refresh and reset. Production data is authoritative and read-only to delivery systems unless an approved migration runs.
11. **Define promotion.** Promotion takes an existing digest through gates: staging verification, approval, production rollout and post-deploy verification. Record who may promote, what evidence is required and what stops the line.
12. **Set the rollback target and partial-failure decision.** Per deployable record the previous artifact, configuration set, expected schema revision and decision owner; distinguish artifact, configuration and data rollback. On a partial deploy, freeze, record the version matrix and decide who completes forward or rolls back the failed unit. Procedures belong to `monorepo-deployment` and `reliability-rollback`.
13. **Plan testing, verification, backup and recovery.** Integration and contract tests across package boundaries, environment parity checks, negative access tests from lower to production, provenance verification and post-deploy smoke checks; production needs tested restore, offsite encrypted copies and an RPO/RTO, while lower environments stay disposable with no production backups. Name what was not tested.
14. **Report.** State the environment matrix, isolation boundaries, artifact map, affected selection, promotion gates, rollback targets, residual risks and every command left to the user. Never claim a build, promotion or deploy ran.

### Pattern record

Every documented pattern carries a sixteen-field record; keep each field to the evidence a reviewer needs.

| Field | Record | Field | Record |
|---|---|---|---|
| Use cases | Requirements it serves | Non-use cases | Where it is wrong, and the better pattern |
| Component responsibilities | What each part does and must never do | Alternatives | At least three, including the current shape |
| Trust boundaries | Each hop, its authentication and what it may believe | Network topology | Reachability, segmentation, ingress and admin paths |
| Data ownership | Authoritative stores, derived copies, retention, sensitivity | Credential management | Per-service identity, least privilege, rotation, break-glass |
| Failure handling | Detection, containment, degradation, recovery | Resource requirements | CPU, RAM, disk, network and cost with headroom |
| Trade-offs | What is gained and paid versus alternatives | Testing | The smallest test that catches this pattern failing |
| Deployment verification | Read-only evidence a deploy is healthy | Backup and recovery | What is backed up, off-host, encrypted, last restored |
| Related skills | Which skill owns the next step and when to load it | External recommendations | Exact IDs only if conditional; otherwise "none" |

### Isolation dimensions

| Dimension | Minimum for lower environments | Evidence |
|---|---|---|
| Configuration | Own source and schema; cannot reference production values. | Rendered diff per environment. |
| Data | Synthetic fixtures or sanitized subset; separate store or schema. | Data-source mapping and reset record. |
| Identity and credentials | Separate human and workload roles, production trust not assumable; per-environment, per-workload references with no shared admin token. | Trust-policy scope review and secret-name listing, never values. |
| Network | No default route from lower to production; private endpoints separated. | Negative reachability test. |
| Failure domain and observability | One bad deploy does not affect another environment; logs, metrics and traces carry an environment label. | Runtime boundary and dashboard review. |

### Environment model alternatives

| Model | Use when | Cost and trade-off |
|---|---|---|
| Separate accounts or projects per environment | Regulated data, strong blast-radius control, many teams. | Highest isolation and clearest quota; more setup and drift to manage. |
| Separate clusters or hosts per environment | One organization, moderate risk. | Good isolation; duplicated platform maintenance. |
| Namespaces or directories in one runtime | Small team, low data sensitivity, early product. | Cheapest; weakest boundary, shared failure domain and easy credential bleed. |
| Ephemeral preview per change | Review needs a running app. | Fast feedback; needs TTL, quota, synthetic data and cleanup ownership. |

## Correctness, security and operations

**Correctness**

- The artifact deployed must equal the artifact tested. Read the digest back from the environment; a version label can be reused.
- Affected selection must include every deployable that bundles a changed package. Test it with a shared-package change, not only a leaf change.
- Configuration differences between environments are expected; unregistered ones are drift. Keep an allowed-difference register.

**Security**

- No production secrets or production data in lower environments. This is a hard rule, not a convenient default.
- CI identity is short-lived and scoped: OIDC or workload federation, a trust policy bound to repository, branch and environment, and permissions limited to the deploy.
- Protected environments gate production: required reviewers, restricted branches, and no silent admin bypass.
- Promote from a trusted store by digest. Treat deploy, migration and rollback scripts as privileged code needing review and audit.
- A private network changes reachability, not authentication. Admin planes still need authentication, authorization, TLS and audit.
- Redact secret values and personal data from diffs, logs and reports; print key names only.

**Performance and resources**

- Build only affected deployables and test them in parallel where independent, but keep one required aggregate result; promotion then moves the digest rather than rebuilding, shortening the path and removing a source of drift.
- Retain enough artifacts for rollback without unbounded storage; set a retention rule tied to the rollback window, and give preview and lower environments a TTL, resource limit and owner.

**Operations**

- Name the environment in every claim, promotion record and deploy marker. Staging success is not production evidence.
- Keep current and previous known-good artifacts per deployable, plus the migration revision each expects.
- Record who approved a breaking contract, a destructive migration or a cross-app rollback.
- Treat environment drift as a delivery defect with an owner and expiry, not a permanent exception.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Environment bleed | Staging job writes production data or reads production secrets | Stop, revoke and rotate the credential, assess write scope, separate identities and stores, then retry. |
| Production data copied down | Real customer rows in a preview database | Stop, purge under policy, notify the owner, replace with synthetic fixtures, and record the incident. |
| Standing CI keys | One long-lived token deploys anywhere | Replace with federated short-lived identity, scope trust, remove the old key and audit its use. |
| Mutable tag promoted or provenance unverified | Production runs different or unattributable bytes from staging | Freeze, identify and verify the tested digest, promote that identity, remove the tag-based path and record the gap. |
| Missing affected app | A consumer still runs an old shared library | Fix the reverse-dependency mapping, redeploy every consumer, add a shared-change selection test. |
| Unprotected production | Any developer or workflow can deploy | Add environment protection and branch rules, remove bypass, review who retains access. |
| Partial deployment | Some apps new, others old, system degraded | Freeze changes, record the version matrix, verify compatibility, complete forward or roll back the failed unit and dependents. |
| Rollback target missing | Previous artifact expired or schema changed | Stop, restore from the artifact store or recorded commit, define a forward fix. |

Diagnose in order: environment identity, artifact identity, isolation boundary, affected selection, protection, migration state, rollback availability. Do not start by redeploying everything.

## Verification and completion criteria

Verification here is planning and evidence review; post-deploy probing belongs to `devops-deployment`.

```bash
# Examples only after discovery: use the project's own tooling.
<workspace task runner> affected --base <base> --head <head> --graph
<artifact store CLI> inspect <artifact>            # digest, provenance, retention
<config renderer> --environment <name>             # names only, no secret values
<platform CLI> environment list                   # protection rules and reviewers
```

Structural checks:

- Every environment has a purpose, data class, owner, lifetime and isolation boundary.
- The environment × deployable matrix names an artifact identity and rollback unit per cell.
- No lower environment can reach production secrets, data, signing keys or deploy authority; a negative test is recorded.
- CI identity is short-lived, trust-scoped and least-privilege; stored long-lived keys are absent or documented as an exception with expiry.
- Production environments have protection rules, and bypass is disabled or explicitly owned.
- Promotion is by digest with provenance verification; rebuild-per-environment is absent or justified.
- Affected selection is tested with a shared-package change.
- Rollback covers artifact, configuration and schema compatibility per deployable.
- Lower-environment data is synthetic and resettable; production backup and restore are tested separately.

Complete when the matrix and boundaries are explicit, one artifact identity is promoted through protected environments, short-lived CI identity replaces standing keys, no production material exists below production, and promotion and rollback (including partial failure) are documented. Every build, promotion and deploy remains unexecuted.

## Related first-party skills

Load only what the task crosses.

- `production-architecture` and `devops-environments` — family entry, plus configuration precedence, parity matrix, secret references and drift for one service.
- `monorepo-deployment`, with `monorepo`, `monorepo-workspaces` and `monorepo-builds` — artifact boundaries, compatibility, migration sequencing and affected-build selection.
- `devops-deployment` and `devops-ci-cd` — rollout verification and pipeline stage design.
- `security-secrets`, `security-supply-chain`, `authentication-authorization` and `authentication-sso-gateway` — secret material, artifact trust, and protected-environment or admin-plane access control.
- `reliability-rollback` and `reliability-incident-response` — rollback execution and incident command.
- `database-migrations` and `database` — schema compatibility, backfill and per-environment data stores.
- `docker-images` and `docker-operations` — image identity and runtime concerns when containers are the artifact; `github-actions-releases` when GitHub is the detected platform, for environment protection and OIDC mechanics.

If a named skill is planned or unavailable, apply this skill's method and record the gap; do not invent its procedure.

## External recommendations

None. Environment models, promotion gates and CI identity are platform- and organization-specific, so no external skill, pipeline or template is recommended or bundled. The first-party fallback is this skill, its references, `devops-environments`, `monorepo-deployment` and the detected platform's official documentation.

## Sources

- The Twelve-Factor App, *Config*, *Build, release, run* and *Dev/prod parity*, 2017 revision. https://12factor.net/config, https://12factor.net/build-release-run, https://12factor.net/dev-prod-parity — accessed 2026-12-09.
- SLSA, *Specification v1.2* (approved 2025-11-12; current at check). https://slsa.dev/spec/v1.2/ — accessed 2026-12-09.
- GitHub Docs, *OpenID Connect* and *Managing environments for deployment*, living. https://docs.github.com/en/actions/concepts/security/openid-connect, https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-09. Plan and visibility limits apply.
- GitLab Docs, *Protected environments*, living. https://docs.gitlab.com/ci/environments/protected_environments/ — accessed 2026-12-09. Premium and Ultimate tiers.
- Nx, *Run Only Tasks Affected by a PR*, and pnpm, *Workspace*, living. https://nx.dev/ci/features/affected, https://pnpm.io/workspaces — accessed 2026-12-09.
- NIST, *SP 800-218, Secure Software Development Framework (SSDF) Version 1.1*, 2022-02. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-09.

Platform protection rules, OIDC claims and affected-build semantics change by version and tier. Confirm the installed platform before a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Environment separation](references/environment-separation.md) | You are defining environment classes, isolation boundaries, data rules or credentials and identity per environment. |
| [Monorepo delivery](references/monorepo-delivery.md) | Several apps ship from one workspace and you need affected selection, per-app deploy and the environment matrix. |
| [Promotion and rollback](references/promotion-and-rollback.md) | You are designing artifact promotion, protected gates, provenance checks, rollback or partial-failure handling. |
| [Failure modes](references/failure-modes.md) | Something crossed an environment boundary, a promotion is ambiguous or a rollback is incomplete. |
| [Sources](references/sources.md) | You need the dated register, platform-version notes or source-selection guidance. |
