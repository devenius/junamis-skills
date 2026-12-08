# Environment isolation and configuration

## When to load this reference

Load this when mapping environments for a monorepo with several deployables, deciding what is shared or isolated, defining promotion and credentials, or separating per-environment configuration from the artifact.

## Isolation dimensions

| Dimension | Shared risk | Minimum isolation |
|---|---|---|
| Artifact identity | Wrong bytes promoted | One digest per deployable per environment |
| Configuration | Staging value reaches production | Per-environment configuration source |
| Secrets | Staging identity can read production | Separate secret stores and identities |
| Data | Tests mutate customer data | Separate database or schema and synthetic data |
| Network | Cross-environment calls | Environment-scoped endpoints and egress rules |
| Credentials | One token deploys anywhere | Per-environment deploy identity and approval |
| Failure domain | One bad deploy affects all | Separate runtimes or namespaces per environment |
| Observability | Metrics mix environments | Environment label on logs, metrics and traces |

A different URL is not isolation. If staging and production share a database, secret or deploy credential, they are one environment with two hostnames.

## Environment matrix

For every environment and deployable:

| Field | Question |
|---|---|
| Exists? | Is this deployable present in this environment? |
| Expected artifact | Which digest or version is current? |
| Configuration source | Which file, parameter store or secret manager? |
| Data store | Which database, bucket or queue, and is it synthetic? |
| Identity | Which deploy identity, and what can it reach? |
| Approval | Who authorizes a change? |
| Retention | Which previous artifacts are kept? |
| Observability | Which dashboard and alert route? |

Preview environments are environments too. They need their own data and credentials, or an explicit statement that they are read-only or synthetic.

## Configuration precedence

Define one order and apply it everywhere. A common shape:

1. Defaults committed with the application.
2. Environment-specific non-secret configuration.
3. Secret values from the environment's secret store.
4. Deploy-time overrides, if the platform supports them, with an audit trail.

Rules:

- Do not let an undeclared variable silently fall back to a development default in production.
- Fail startup on a missing required value rather than running with a wrong one.
- Do not commit environment secrets or personal data.
- Keep configuration keys documented; a key that exists only in one environment is a drift risk.
- Validate configuration at build or deploy time, not after traffic arrives.

## Promotion

| Step | Evidence |
|---|---|
| Build | Artifact digest, source commit, lockfile and toolchain |
| Test | Contract, integration and smoke results for this artifact |
| Stage | Deployed digest, configuration key set, migration revision |
| Approve | Named approver, artifact identity, environment |
| Promote | Same digest recorded in the target environment |
| Verify | Read-only checks owned by `devops-deployment` |

Promotion copies or references the same artifact. If the platform requires a new tag, tag the existing digest; do not rebuild.

## Per-environment deploy authority

- A staging identity must not hold production deploy or secret-read permission.
- Use short-lived federation where the platform supports it; scope the trust to repository, branch and environment.
- Production approval must not be available to build or test jobs.
- A rollback identity may need write access to the runtime but should not need registry publish access.
- Record who deployed, which artifact and which approval.

## Data isolation

| Environment | Data rule |
|---|---|
| Local | Synthetic fixtures; no production credentials |
| Preview | Synthetic or anonymized data, isolated schema, automatic expiry |
| Staging | Synthetic or masked data; production-like schema, not production data |
| Production | Real data, restricted access, audited changes |
| Recovery | Isolated restore target; never overwrite production during a drill without approval |

Migrations run against each environment with its own credentials. A migration tested only on an empty local schema is not evidence for a production-sized database.

## Environment-specific behavior

Some differences are legitimate:

- external service sandboxes;
- different replica counts or instance sizes;
- different feature flags;
- different domains and certificates.

Some are defects:

- different code paths selected by environment name;
- a production-only manual step that is untested elsewhere;
- a staging-only dependency that production also needs;
- configuration that is required in one environment and optional in another without a documented reason.

Record the difference and the reason. "It works in staging" is only evidence if staging resembles production in the dimensions that matter.

## Secrets

- Store values in the environment's secret manager, not in the repository or artifact.
- Inject references or mounted files; avoid command-line arguments that appear in process listings and logs.
- Scope each secret to the deployables that need it.
- Rotate on a schedule and after any suspected exposure.
- Keep secret material out of build caches, artifacts, logs, crash dumps and telemetry.
- Report the location and type of an exposure, not the value.

Secret lifecycle and rotation belong to `security-secrets`; this reference only defines which environment may read which reference.

## Verification

- The environment matrix is complete for every deployable.
- No environment shares a deploy credential or production data store with another.
- The promoted digest equals the tested digest.
- Required configuration keys are listed, and startup fails when one is missing.
- Secrets are referenced, not embedded; the artifact contains no secret value.
- The previous artifact and its configuration are available for rollback.
- Observability labels distinguish environments.

## Sources

- The Twelve-Factor App, *Config* (accessed 2026-12-08): https://12factor.net/config — configuration in the environment.
- The Twelve-Factor App, *Dev/prod parity* (accessed 2026-12-08): https://12factor.net/dev-prod-parity — keeping environments comparable.
- The Twelve-Factor App, *Build, release, run* (accessed 2026-12-08): https://12factor.net/build-release-run — artifact and configuration separation.
- GitHub, *Managing environments for deployment* (accessed 2026-12-08): https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — environment-scoped secrets, reviewers and branch rules. Feature availability depends on plan and visibility.
- Kubernetes, *Deployments* (accessed 2026-12-08): https://kubernetes.io/docs/concepts/workloads/controllers/deployment/ — namespaces and rollout isolation for container platforms.
- NIST, *SP 800-218, SSDF 1.1* (accessed 2026-12-08): https://csrc.nist.gov/pubs/sp/800/218/final — protected build and release environments.

Platform features and defaults differ by provider, plan and version. Confirm the detected environment model before promising an isolation guarantee.
