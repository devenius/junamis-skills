# Configuration and secret injection

## When to load this reference

Load when you are adding typed startup validation, deciding fail-open versus fail-closed behavior, replacing inline secrets with references, designing per-environment secret scope and rotation, or defining preview and ephemeral environment lifecycle. Secret generation, storage mechanics and revocation procedure belong to `security-secrets`; this reference owns the contract between configuration and injection.

## Typed configuration schema

Define the schema before the values. Every key gets a type, a requirement level, a safe default and an owner.

| Field | Meaning | Example shape |
|---|---|---|
| Key | Stable name used by the loader | `database.url` or `DATABASE_URL` |
| Type | String, integer, boolean, duration, URL, enum | Enum with a closed set |
| Required | Must be present for the environment class | Required in production, optional locally |
| Default | Value applied when absent | Only a safe non-security value |
| Constraint | Range, format, allowed host, maximum length | Port range, positive duration |
| Secret | Whether the value must never be logged | Boolean and redaction class |
| Scope | Environment and workload allowed to read it | Production API only |
| Owner | Who changes it and rotates it | Platform or service team |
| Deprecated | Replacement key and removal date | Prevents silent forks |

Rules:

1. Parse into typed values once at startup, not at each use.
2. Reject unknown keys where the ecosystem supports it; a typo that is silently ignored is a future outage.
3. Do not use a secret value as a boolean or enum default. Security-relevant keys must be explicit.
4. Validate cross-field constraints, such as a production URL requiring TLS or a debug flag forbidden in production.
5. Keep the schema in version control and review it with the environment change.

## Fail-closed startup

| Configuration state | Correct behavior | Incorrect behavior |
|---|---|---|
| Required key missing | Exit non-zero before listening | Start with empty or development value |
| Type or enum invalid | Exit non-zero with the key and expected type | Coerce silently or ignore |
| Security setting absent | Refuse to start | Disable authentication or TLS verification |
| Secret reference unresolvable | Refuse to serve, or a documented degraded mode that does not weaken security | Fall back to a hardcoded value |
| Store temporarily unavailable | Bounded retry, then fail or degrade by an approved policy | Retry forever or start with stale credentials |
| Unknown key present | Warn or fail per policy | Silently accept a misspelling |
| Debug mode requested in production | Refuse or require explicit override | Enable verbose internals |

A startup check is only real if it runs before the process accepts traffic and its failure is observable. Test it by injecting an invalid value in a non-production environment and confirming a non-zero exit.

### Redacted diagnostics

- Print the key name, the rule violated and a safe placeholder, never the value.
- Do not print a full connection string, URL with credentials or token prefix.
- Redact by key allowlist and by pattern for values that reach logs through errors.
- Test with a synthetic canary that is safe to detect, then confirm it is absent from logs, traces and error trackers.

## Secret references versus values

| Approach | Boundary | When appropriate |
|---|---|---|
| Environment variable containing the value | Process environment | Simple workloads; still exposed to process inspection and crash dumps |
| Environment variable containing a reference | Process environment plus runtime resolution | Platform supports reference resolution |
| Mounted file from a secret store | Filesystem permissions | File-reading applications; good granularity |
| Sidecar or init container fetch | Local socket or file | Dynamic or leased credentials |
| Workload identity token | Short-lived credential exchange | Cloud and registry access without stored keys |
| Value committed to Git or baked into an image | None | Never |

The reference identifies a secret; it is not the secret. A reference can appear in a manifest, a chart or a deployment record. The value must be resolved by an identity that is authorized for that environment and workload.

## Injection boundary

Write the boundary down for each workload:

```text
Workload:        <service and environment>
Runtime identity: <service account, role or workload identity>
Secret store:    <detected store>
Reference:       <key name or path, never the value>
Injection:       <env var | mounted file | API fetch | sidecar>
Scope:           <one environment, one workload>
Rotation owner:  <team or role>
Unavailable:     <fail startup | bounded retry | approved degraded mode>
```

Rules:

1. One secret per consumer and environment. Sharing a production credential with staging collapses the boundary.
2. Grant read only to the identity that needs it. Do not give a namespace-wide or account-wide read role for one key.
3. Prefer short-lived or dynamic credentials where the platform supports them.
4. Do not pass secret values through build arguments, image layers, command-line flags or CI variables that are visible to unrelated jobs.
5. Do not log the resolved value, even at debug level. Log the reference name and version.
6. Keep the reference stable across rotation when possible, so a rotation does not require a manifest change.

## Rotation and revocation contract

The environment skill defines what must be true; `security-secrets` defines how to perform the rotation.

| Step | Environment-side requirement |
|---|---|
| Create new value | New version is addressable by the same or a new reference |
| Deploy consumers | Workload accepts the new reference or version |
| Verify use | Effective reference and version are visible without the value |
| Revoke old value | Old credential is denied; dependent workloads are known |
| Update inventory | Reference, scope, owner and rotation date recorded |
| Rollback | Previous reference or version remains recoverable during the window |

A rotation that requires editing every environment file is a design smell. A rotation with no denial check is unverified. A secret shared across environments cannot be rotated safely one environment at a time.

## Preview and ephemeral environments

| Concern | Requirement |
|---|---|
| Naming | Deterministic per change, with a collision-safe suffix |
| Creation | Triggered by the change, idempotent, recorded |
| Data | Seeded from sanitized fixtures; no production copy |
| Credentials | Scoped preview credentials or short-lived identity; never production secrets |
| Dependencies | Sandbox or stub third parties; no production webhooks or payment keys |
| Network | Isolated; no route to production data stores |
| Quota | CPU, memory, storage, replica and environment-count limits |
| TTL | Automatic expiry, refreshed by activity, with a maximum lifetime |
| Cleanup | Owner and platform job; deletion verified, not assumed |
| Access | Reviewers and author; not public by default |
| Cost | Attributed to the requesting team and bounded |

Preview environments are production-adjacent infrastructure. Treat their creation as a deployment with a target, an identity and an audit record, even when the lifetime is short.

## Safe validation sequence

1. Render configuration with secrets replaced by markers.
2. Validate against the schema and the cross-field rules.
3. Diff two environments and classify each difference against the register.
4. Start the workload with a non-production configuration and confirm it becomes ready.
5. Inject one invalid value and confirm it refuses to start.
6. Confirm no secret value appears in output, logs or the rendered artifact.
7. Record commands, environment, key names and results; do not apply, restart or delete.

## Checklist

- [ ] Schema covers type, requirement, constraint, secret class, scope and owner.
- [ ] Required and security-relevant keys fail closed.
- [ ] Startup validation runs before traffic and is observable.
- [ ] Diagnostics are redacted by key and tested with a canary.
- [ ] Every secret is a reference resolved by a scoped identity.
- [ ] Injection boundary is documented per workload.
- [ ] Rotation has overlap, a denial check and an inventory update.
- [ ] Preview environments have TTL, quota, sanitized data and cleanup.
- [ ] No value was printed, copied or inspected during review.

## Sources

- The Twelve-Factor App, *Config*, 2017. https://12factor.net/config — accessed 2026-12-08.
- Kubernetes, *Good practices for Kubernetes Secrets*, living. https://kubernetes.io/docs/concepts/security/secrets-good-practices/ — accessed 2026-12-08.
- Kubernetes, *Distribute credentials securely using Secrets*, living. https://kubernetes.io/docs/tasks/inject-data-application/distribute-credentials-secure/ — accessed 2026-12-08.
- Docker, *Manage secrets securely in Docker Compose*, living. https://docs.docker.com/compose/how-tos/use-secrets/ — accessed 2026-12-08.
- Docker, *Build secrets*, living. https://docs.docker.com/build/building/secrets/ — accessed 2026-12-08.
- GitLab, *Environments — scoped variables and auto-stop*, living. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- NIST, *SP 800-218, SSDF Version 1.1*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
