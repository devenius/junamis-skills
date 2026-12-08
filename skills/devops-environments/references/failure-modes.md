# Environment failure modes

## When to load this reference

Load when two environments behave differently on the same artifact, a configuration value is missing or wrong, a secret has leaked, a preview environment will not clean up, or a rollback to a previous configuration set is needed. Classify the failure before changing values.

## Diagnosis sequence

1. **Name the environment and target.** Record class, account, cluster, namespace, host and URL. Do not infer the target from a hostname.
2. **Confirm the artifact.** Read the deployed digest, version or commit. A configuration investigation on different bytes is wasted.
3. **Render the effective configuration.** Include platform values and runtime overrides, not just repository files. Replace secrets with markers.
4. **Diff against the expected environment.** Separate invariant keys, registered differences and unexpected differences.
5. **Check the runtime identity and secret references.** Which identity reads which secret, and is the resolved version current?
6. **Check the data and network boundary.** A correct config can still fail against the wrong database, bucket or private endpoint.
7. **Reproduce with a non-production configuration.** Confirm the failure and the fix without touching production.
8. **Record the delta and the rollback path.** State what changed, which environments are affected and how to restore the previous set.

| Class | Signature | First check |
|---|---|---|
| Artifact mismatch | Digest differs before config is read | Promotion record and runtime identity |
| Missing key | Startup error names a required key | Schema and renderer output |
| Wrong value | Service reaches the wrong endpoint or bucket | Rendered diff and allowed-difference register |
| Precedence conflict | Two sources disagree; behavior depends on launch order | Documented order and conflict detection |
| Secret reference | Unresolved reference, permission denied, old version | Identity, scope, reference version |
| Secret value leak | Value in log, artifact, image or diff | Emitter, build args, cache, image layer |
| Data isolation | Lower environment sees production records | Connection target and data classification |
| Network | Timeouts only in one environment | Private endpoint, egress, DNS and firewall |
| Lifecycle | Preview never expires or cannot be deleted | TTL, quota, cleanup job and owner |
| Drift | Declared and effective differ | Console audit, IaC plan, host baseline |

## Failure: snowflake environment

**Symptom.** Staging cannot be recreated; a manual console change or host file is required for it to work.

**Diagnosis.** Compare the declared definition with the effective state. Identify the manual change by resource, key and time. Distinguish an intentional exception from an undocumented fix.

**Recovery.**

1. Capture the difference without exposing secrets.
2. Decide: codify it, revert it, or declare it out of scope with an owner and expiry.
3. Re-render and re-test in a non-production environment.
4. Add the difference to the allowed register if it is legitimate.

**Prevention.** No console changes outside the change process; drift detection on a schedule; every exception has an owner and expiry.

## Failure: configuration drift

**Symptom.** The next deploy silently changes behavior; the rendered configuration differs from version control.

**Diagnosis.** Run the render and diff. Check who changed the platform value, when, and whether the change was reviewed. Check host files and package versions.

**Recovery.** Reconcile before deploying. Fold the change into version control or revert it. Retain the diff as evidence. Re-run the parity check after reconciliation.

**Prevention.** Routine rendered diff, review requirement for configuration changes, and a single declared precedence order.

## Failure: ambiguous precedence

**Symptom.** Two people get different effective values; the winner changes after a restart or a shell session.

**Diagnosis.** List every source and its value for the key, by name only for secrets. Check the platform's documented order and whether the loader reads sources in a different order.

**Recovery.**

1. Choose the intended source.
2. Remove or rename the conflicting lower-priority key.
3. Make conflicts fail validation for security-relevant keys.
4. Re-render, restart in non-production and confirm one value wins.

**Prevention.** One documented order, conflict detection, and a startup log line that names the winning source per key.

## Failure: fail-open default

**Symptom.** A missing secret or endpoint falls back to a development value; authentication is disabled; debug mode is on in production.

**Diagnosis.** Search the loader for defaults on security-relevant keys. Check the effective value and whether startup would fail without it.

**Recovery.**

1. Treat any exposed credential as compromised; revoke and rotate.
2. Remove the unsafe default and make the key required.
3. Add a fail-closed startup test to the non-production suite.
4. Confirm production refuses to start with the key absent.

**Prevention.** Safe defaults only for non-security values; explicit production constraints; startup validation before traffic.

## Failure: secret in an artifact

**Symptom.** A token appears in an image layer, client bundle, cache, build log or rendered file.

**Diagnosis.** Identify the emitter and the artifact scope. Do not reproduce the value. Check build arguments, environment capture, source maps, fixture files and logs.

**Recovery.**

1. Revoke and rotate first.
2. Remove the value from the artifact and rebuild.
3. Purge caches and affected logs where the platform allows.
4. Check whether the artifact was published or deployed; if so, treat it as disclosed.
5. Add a scanner or review rule and report location and type only.

**Prevention.** Runtime references instead of baked values; secret mounts for builds; redaction at the emitter; artifact scanning.

## Failure: shared production credential

**Symptom.** A preview or staging workload can read production data or call a production third party.

**Diagnosis.** Read the reference and identity scope. Determine what the credential can reach, not just where it is used.

**Recovery.**

1. Stop the lower environment from using the credential.
2. Create a scoped credential and sanitized data set.
3. Check access logs for use from the lower environment.
4. Rotate if the credential was exposed beyond its intended boundary.

**Prevention.** Per-environment scope, separate identities, no production secrets in preview, data classification enforced at the store.

## Failure: wrong-environment deploy

**Symptom.** A staging value appears in production or the reverse; the service points at the wrong database or bucket.

**Diagnosis.** Confirm the target first, then the configuration set. A correct file deployed to the wrong target is a target-selection failure, not a value failure.

**Recovery.**

1. Stop further changes.
2. Diff the rendered configuration and secret scopes for both environments.
3. Restore the correct set from the previous known-good record.
4. Assess data impact if the wrong store was written.
5. Add an environment assertion or target check to the deploy path.

**Prevention.** Explicit environment input, target assertion before apply, and a deploy record that names the environment and artifact.

## Failure: leaking diagnostics

**Symptom.** A startup error prints a connection string, token or full URL with credentials.

**Diagnosis.** Inspect the error path and the logger configuration. Check downstream stores, not only the console.

**Recovery.** Redact at the emitter by key and pattern, purge affected logs and error tracker events, rotate any value that was printed, and re-test with a synthetic canary.

**Prevention.** Structured logging with an allowlist, error types that carry key names rather than values, and a canary test in the startup suite.

## Failure: preview environment sprawl

**Symptom.** Hundreds of preview environments, retained databases, exhausted quota, unclear owner.

**Diagnosis.** List environments by age, owner, TTL and resource use. Identify those past expiry and those with no owner.

**Recovery.**

1. Destroy expired environments through the platform, with the owner's confirmation.
2. Preserve any data that must be retained under the data policy.
3. Set or lower TTL and quota.
4. Add owner-based cleanup and a maximum lifetime.

**Prevention.** TTL on creation, quota per team, automatic cleanup, and cost attribution.

## Failure: stale secret

**Symptom.** Rotation completed but the workload still authenticates with the old value, or fails after the old value is revoked.

**Diagnosis.** Check the effective reference and version, the workload identity, cache lifetime and whether the workload restarted.

**Recovery.** Refresh or restart the workload through the platform, confirm the new version is in use, then confirm the old value is denied. If the old value was revoked too early, restore overlap and repeat.

**Prevention.** Rotation with overlap, a denial check, bounded cache TTL and an inventory update.

## Reporting template

```text
Environment:    <class and exact target>
Artifact:       <digest or version>
Config source:  <winning source for the failing key>
Key:            <name only>
Class:          <artifact | missing | wrong | precedence | secret | data | network | lifecycle | drift>
Observed:       <redacted symptom and timestamp>
Cause:          <confirmed or hypothesis>
Affected:       <other environments or data>
Action:         <none | reviewed change | user action required>
Rollback:       <previous configuration set>
Unverified:     <what could not be checked>
Owner:          <who closes the gap>
```

Never include a secret value, a full credential-bearing URL or production data in the report.

## Sources

- The Twelve-Factor App, *Config*, 2017. https://12factor.net/config — accessed 2026-12-08.
- Kubernetes, *Good practices for Kubernetes Secrets*, living. https://kubernetes.io/docs/concepts/security/secrets-good-practices/ — accessed 2026-12-08.
- Docker, *Manage secrets securely in Docker Compose*, living. https://docs.docker.com/compose/how-tos/use-secrets/ — accessed 2026-12-08.
- Docker, *Variable interpolation and precedence in Compose*, living. https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/ — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitLab, *Environments — stopping, stale cleanup and scoped variables*, living. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08.
- NIST, *SP 800-218, SSDF Version 1.1*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
