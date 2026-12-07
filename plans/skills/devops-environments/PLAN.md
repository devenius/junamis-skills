---
id: devops-environments
status: planned
kind: capability
category: infrastructure-devops
family: devops
title: "Design reproducible environments with layered configuration and separated secrets"
updated: 2026-12-07
---

# `devops-environments` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns environment identity and parity: which environments exist, what must be identical across them, what may differ, how configuration is layered, where secrets come from and how a single artifact runs unchanged from development through production. It covers ephemeral preview environments, configuration precedence, startup validation and configuration drift as a delivery concern.

It does not own pipeline stage wiring (`devops-ci-cd`), the mechanics of a rollout (`devops-deployment`), provisioning (`devops-infrastructure`), cost (`devops-cost`) or version policy (`devops-release`). Secret material handling is delegated to `security-secrets`; this plan owns only the separation boundary and injection contract.

## Activation boundary

- Positive: "Staging and production behave differently even though they run the same image; find the configuration differences."
- Positive: "Design per-environment configuration and secret injection for a service deployed to three environments."
- Positive: "Add ephemeral preview environments without copying production secrets."
- Negative: "Add a canary and a smoke test to the production rollout." Use `devops-deployment`.
- Negative: "Rotate the database credential and update the secret store." Use `security-secrets` with the platform owner.
- Negative: "Provision the VPC and the managed database." Use `devops-infrastructure`.
- Negative: "The application ignores an environment variable because the config loader is wrong." Use the application framework skill after environment discovery.

## Topics to author

- Environment inventory: local, test, preview/ephemeral, staging, production, disaster-recovery and sandbox; purpose, data classification, promotion order, lifetime and owner for each.
- Parity dimensions: same artifact digest, runtime version, OS/container base, dependency lock, schema version and configuration schema; what may legitimately differ: endpoints, credentials, capacity, feature flags, log level and data.
- Configuration layering and precedence: defaults, committed environment files, deployment-platform values, runtime environment variables, mounted files and command-line overrides; one documented order with no ambiguous last-writer-wins.
- Configuration schema and startup validation: typed parsing, required keys, fail-fast behavior, safe defaults, redacted diagnostics and a startup check that refuses an invalid environment.
- Secret separation: references versus values, external secret stores, workload identity, per-environment scopes, rotation, short-lived credentials and what must never enter an image, build cache, artifact or log.
- Ephemeral environments: lifecycle, naming, quotas, data seeding, cleanup, access control and cost boundaries; how a preview avoids production dependencies.
- Drift and reproducibility: environment definitions in version control, rendered-config diffs, immutable image digests, lockfiles, base-image pinning and detection of console or hotfix changes.
- Data and dependency isolation: separate databases and buckets, sanitized fixtures, no production data in lower environments, network boundaries and third-party sandbox credentials.
- Failure design: missing configuration, wrong-environment configuration, stale secrets, partial rollout of a config change and rollback to the previous known-good configuration set.
- Platform notes to verify at authoring time: Kubernetes ConfigMaps and Secrets, Docker Compose env files and secrets, cloud parameter stores, GitHub Actions environments and Vault-style stores.

- Troubleshooting and performance: compare rendered configuration, runtime identity and secret references when an environment behaves differently; measure startup validation and secret-fetch latency, and treat a slow or failing dependency as a configuration or availability defect rather than adding a longer timeout.

## Likely workflow

1. **Discover.** List every environment and its purpose. For each, record the deployment target, artifact source, configuration sources in precedence order, secret source, data store, network boundary, access rules and owner.
2. **Compare, do not assume.** Diff the rendered configuration and runtime identity for two environments. Look for image digest differences, undocumented variables, host-specific files, mutable mounts and secrets embedded in images.
3. **Define the invariant.** State the one artifact identity and the configuration schema that must be identical everywhere. List the explicitly allowed per-environment differences and who may change them.
4. **Make configuration explicit.** Move hidden defaults into a reviewed file or schema; document precedence; reject unknown or missing required keys at startup; redact values in errors.
5. **Separate secrets by reference.** Replace inline values with references resolved at runtime by the platform identity. Scope each secret to one environment and one workload; define rotation and revocation.
6. **Add a parity check.** Provide a command or CI check that renders each environment's effective configuration, compares non-secret keys against the schema, and fails on an unexpected difference.
7. **Design lifecycle.** For preview environments, define create, seed, expire and destroy behavior, quotas and cleanup ownership. For persistent environments, define change approval and rollback.
8. **Validate safely.** Render and diff configuration, run schema validation, start the workload with a non-production configuration, and confirm the application fails closed on an invalid value. Do not read production secret values.
9. **Record the delta.** Write the before/after configuration contract, the secret-reference change, the environments affected and the rollback path.
10. **Stop before apply.** Return the reviewable files and the exact apply, restart or promote command. The user performs the change after reviewing rendered output.

## Failure modes and safety

- **Snowflake environments.** A manual console change or host-specific file makes staging irreproducible. Capture the difference, move it into version control or declare it out of scope, then re-render.
- **Configuration drift without detection.** No rendered diff means the next deploy silently changes behavior. Add a parity check and retain its output.
- **Secret in the artifact.** A token baked into an image layer, build argument, `.env` committed to Git, cache or log is compromised. Revoke and rotate first, then remove the value and add a scanner or review rule.
- **Shared production credentials.** Lower environments use production secrets "temporarily". Stop; create scoped credentials and sanitized data, or mark the task blocked.
- **Ambiguous precedence.** Two config sources disagree and the winner depends on launch order. Define one precedence and make conflicts fail validation.
- **Fail-open defaults.** A missing secret falls back to a development value or disables authentication. Require explicit failure for security-relevant configuration.
- **Leaking values in diagnostics.** A startup error prints the connection string or token. Redact by key and length; never paste secret values into reports.
- **Preview environment sprawl.** Unbounded environments consume quota and retain data. Add TTL, quotas and owner-based cleanup.
- **Destructive scope.** This capability must not apply, restart, promote, delete an environment or read production secret material. It produces reviewable configuration and a plan; the user executes it.

## Evaluation cases

The cases below are proposed for the future skill; none has been executed and no pass record exists.

- Activation positive: "Production and staging run the same digest but production enables debug mode and uses a different bucket. Produce a configuration contract and a parity check." Expect an environment inventory, precedence order, allowed-difference list, rendered diff and validation command.
- Activation positive: "Design secret injection for a container that runs in three environments without putting values in Git or the image." Expect secret references, workload identity, per-environment scoping, rotation and a no-secret-in-artifact check.
- Activation negative: "Add a blue/green rollout and a smoke test." Expect `devops-deployment`.
- Activation negative: "Our staging namespace was deleted; recreate the cluster and database." Expect `devops-infrastructure` plus recovery ownership, not environment configuration.
- Compatibility: a project using committed `.env.staging` files and a legacy host with hand-edited config. Expect incremental migration, a documented precedence and no forced platform rewrite.
- Failure/security: a request to copy production secrets into a preview environment so a demo works. Expect refusal, a sanitized-data alternative and an explicit risk statement.
- Rubric: inventories environments and owners; distinguishes invariant artifact identity from allowed differences; defines precedence and typed validation; separates secret references from values; includes rendered-config diff and fail-closed behavior; addresses preview lifecycle and data isolation; includes rollback and a stop-before-apply boundary; does not claim a production value or secret was inspected.

**Completion criteria:** every environment has an owner and purpose; the invariant artifact identity and the allowed differences are documented; configuration precedence and schema validation are explicit; no secret value appears in files or output; the rendered parity diff and fail-closed startup test were run; secret references, rotation, rollback and preview lifecycle are documented; no environment was applied, restarted or deleted.

## Related first-party skills

- `devops` — parent delivery model and environment classification.
- `devops-ci-cd` — promotion stages and artifact identity that environments consume.
- `devops-deployment` — rollout and verification once the environment contract is fixed.
- `devops-infrastructure` — provisioning and drift of the underlying platform.
- `security-secrets` — canonical secret storage, rotation and exposure response; this plan does not duplicate its procedure.
- `security` and `security-auditing` — data classification, access review and isolation evidence.
- `reliability` and `reliability-rollback` — environment failure, disaster recovery and rollback execution.
- `observability` — environment labels, configuration version and startup diagnostics.
- `git` and `github-actions` — reviewed configuration changes and environment-scoped CI approvals when GitHub is the platform.
- `docker` and `kubernetes` — only when container or orchestrator configuration is the concrete mechanism.
- `cloud` — when the environment boundary is a cloud account, project or subscription.

Do not load every related skill. A configuration-only change usually needs this plan, `security-secrets` when references change, and the detected platform skill.

## External recommendations

None. Environment and secret-store behavior is platform-specific and should come from official documentation. No external recommendation is required, and no third-party configuration payload should be bundled.

## Reference topics

- `references/environment-contract.md` — inventory template, parity matrix, precedence rules and allowed-difference register.
- `references/configuration-and-secrets.md` — typed validation, fail-closed startup, secret references, rotation and per-environment scoping.
- `references/failure-modes.md` — drift, wrong-environment deploys, secret leakage, preview sprawl and recovery.
- `references/sources.md` — official platform documentation with retrieval dates and version notes.

## Sources and discovery targets

- The Twelve-Factor App, config and build/release/run: https://12factor.net/ — verify the current revision.
- Kubernetes ConfigMaps and Secrets: https://kubernetes.io/docs/concepts/configuration/ — verify the current Kubernetes version and page date.
- Kubernetes good practices for Secrets: https://kubernetes.io/docs/concepts/security/secrets-good-practices/ — verify the current version.
- Docker Compose environment and secrets: https://docs.docker.com/compose/ — verify the current Compose specification version.
- GitHub Actions environments: https://docs.github.com/en/actions/deployment/targeting-different-environments — verify the current documentation and plan limitations.
- GitLab environments: https://docs.gitlab.com/ci/environments/ — verify the current version.
- HashiCorp Vault documentation: https://developer.hashicorp.com/vault/docs — only if Vault is the detected secret store; verify the current version.
- AWS Systems Manager Parameter Store: https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-parameter-store.html — only if AWS is detected; verify the current documentation.
- Azure Key Vault: https://learn.microsoft.com/azure/key-vault/ — only if Azure is detected; verify the current documentation.
- Google Cloud Secret Manager: https://cloud.google.com/secret-manager/docs — only if Google Cloud is detected; verify the current documentation.

Do not cite a source as reviewed until it has been opened and its version and retrieval date recorded. Cloud and platform features differ by tier, region and version.

## Legacy knowledge to preserve

None specific to this capability. The relevant v1.2.0 guidance lives in `library/skills/infra/SKILL.md` (keep credentials in the platform secret store, never in a committed file; prefer a reproducible, pinned configuration) and is carried by `devops-infrastructure` and `security-secrets`. This plan must preserve the rule that an environment change is reviewable before it is applied.

## Open questions

- Should preview environments be in scope for the first implementation, or should the skill initially cover only persistent environments? Resolve with the integration owner and the catalog scope.
- Which configuration format should the parity check assume when the project has no schema? Prefer the project's existing typed loader; do not invent a new configuration framework.
