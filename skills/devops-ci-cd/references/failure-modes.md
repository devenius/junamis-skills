# CI/CD failure modes and diagnosis

## When to load this reference

Load when a pipeline is red, a release is inconsistent, a retry created a duplicate, an approval was bypassed, or an artifact cannot be found. Use it to classify the failure before editing the pipeline. Do not change a required check until the failing class is known.

## Diagnosis sequence

1. **Identify the run and commit.** Record run identity, trigger event, actor, branch or tag, resolved commit, attempt number and platform version.
2. **Find the first failing stage,** not the last noisy error. A publish failure may be a symptom of a missing test artifact.
3. **Classify the failure** with the table below.
4. **Check the artifact boundary.** Did the stage receive the digest or commit it expected, or a rebuilt or stale input?
5. **Reproduce narrowly.** Use a branch, a non-production environment, a local command or the platform's lint and dry-run facility.
6. **Change one control at a time.** Re-run or re-diff after each change; keep the evidence.
7. **Report the unverified parts.** If a remote condition could not be inspected, say so and name the owner.

| Class | Signature | First check |
|---|---|---|
| Pipeline definition | Parse, schema or expression error before jobs start | Validator against detected platform and version |
| Checkout | Wrong or missing commit, shallow history, submodule absent | Resolved SHA, fetch depth, submodule config |
| Dependency or cache | Install fails, versions differ, stale behavior | Lockfile hash, cache key scope, registry reachability |
| Test or scan | A step reports failure with a real finding | Report content, flaky history, required-check list |
| Permission or identity | 401/403, token scope, federation claim mismatch | Token permissions, trust policy, audience, environment |
| Registry or store | Push denied, digest missing, rate limit | Registry auth, namespace, retention and quota |
| Artifact mismatch | Deployed digest differs from promoted digest | Build-once violation, tag reuse, cache |
| Approval or gate | Job waits, approval stale, environment protected | Reviewer list, environment rules, branch policy |
| Concurrency | Job queued or cancelled unexpectedly | Concurrency group, cancel policy, stale lock |
| Deployment target | Apply fails after a successful build | Target credentials, resource state, manifest validity |

## Failure: rebuild per environment

**Symptom.** Staging and production report different digests for the same commit, or a "promotion" pipeline contains a build step.

**Diagnosis.** Trace the environment's artifact identity back to a build run. If each environment has its own build run, promotion is not promotion.

**Recovery.**

1. Freeze further promotion.
2. Select one known-good digest and record its provenance.
3. Promote that digest to the affected environments.
4. Remove or disable the environment-specific build.
5. Add a check that fails when the deployed digest is not in the approved artifact set.

**Prevention.** Build once, publish by digest, and make the deploy stage accept only a digest.

## Failure: mutable reference drift

**Symptom.** The same tag, branch or `latest` serves different behavior on different days; a rollback "to the tag" restores something unexpected.

**Diagnosis.** Compare the tag's current digest with the digest used at deploy time. Check whether an action tag moved or a base image was rebuilt.

**Recovery.** Pin the currently verified digest, record it in the release record, and update references deliberately through a reviewed change. Do not delete the old digest until a replacement is verified.

**Prevention.** Digest for artifacts, full commit SHA or platform lockfile for actions, lockfile for packages, version file for toolchains.

## Failure: over-privileged or leaked token

**Symptom.** A workflow can write packages, create releases, change repository settings or assume a production role it does not need; a token appears in logs.

**Diagnosis.** Read the effective permissions for each job and the trust policy for each federated role. Check run logs and artifacts for token-shaped output without reproducing the value.

**Recovery.**

1. If a value may be exposed, revoke and rotate first.
2. Reduce permissions to the job that needs them.
3. Review recent writes and deployments by that identity.
4. Preserve non-secret audit evidence.
5. Remove the value from logs, caches and artifacts after rotation.

**Prevention.** Default-deny permissions, per-job grants, environment-scoped secrets, short-lived federation, masked derived values.

## Failure: fork or injection compromise

**Symptom.** A privileged trigger runs code from a pull request; an event field is interpolated into a shell command; an artifact from an untrusted run is consumed downstream.

**Diagnosis.** Identify the trigger, the checkout ref, the token permissions, the secrets available and whether attacker-controlled text reached an executable context.

**Recovery.**

1. Disable the workflow or the privileged trigger.
2. Revoke and rotate any secret or token available to that run.
3. Inspect audit logs for writes, releases, deployments or secret reads.
4. Preserve logs before cleanup.
5. Redesign: unprivileged build on the untrusted event, privileged metadata or labeling job without checking out or executing fork code.

**Prevention.** Treat pull-request input as hostile; pass values as environment variables or action arguments; never cross the trust boundary with an artifact; avoid self-hosted runners for untrusted code.

## Failure: gate bypass

**Symptom.** A production deploy occurred without the required check or approver; a required check was removed or renamed; a re-run skipped jobs.

**Diagnosis.** Diff the workflow and branch-protection configuration against the last known-good state. Read the deployment record for actor, approval and artifact. Check whether an administrator bypass or emergency path was used.

**Recovery.**

1. Freeze production changes.
2. Record what shipped, by whom and with which evidence.
3. Restore the required check and approval rule.
4. Review the bypassed change for defects and security impact.
5. Add a control that does not depend on memory, such as environment protection or a policy check on the pipeline file.

**Prevention.** Protect pipeline files with code owners; bind approval to artifact and environment; log break-glass use; test that a skipped job fails the required aggregate check.

## Failure: partial publication

**Symptom.** The image exists in one registry but not the mirror; the package version is published but the SBOM or signature is missing; a multi-architecture build has only one platform.

**Diagnosis.** Enumerate every publication target and the expected evidence for the digest. Check whether publication steps are independent and whether a failure was ignored.

**Recovery.** Re-run publication idempotently by digest, verify each target, and attach missing evidence. If the artifact is incomplete and already deployed, treat the deployment as unverified and follow the project's rollback decision.

**Prevention.** Publish as one recorded step with a final verification of every target; do not mark a job successful when a publication sub-step failed.

## Failure: cancelled or concurrent run

**Symptom.** A deploy stops midway, two deploys race, a lock remains held, or a retry creates a second release.

**Diagnosis.** Read the concurrency group, cancel policy and run timeline. Inspect the target's actual state rather than assuming the cancel rolled back.

**Recovery.**

1. Determine what the target currently runs.
2. Release or expire the stale concurrency lock through the documented procedure.
3. Apply the intended digest idempotently.
4. Verify the deploy marker and artifact identity.
5. Record the interruption and the recovery action.

**Prevention.** One concurrency group per environment, convergent apply, idempotency keys, no destructive cleanup on cancel.

## Failure: stale or poisoned cache

**Symptom.** A build succeeds with dependencies that are not in the lockfile; a privileged job behaves differently after an untrusted run wrote the cache.

**Diagnosis.** Compare the cache key with the lockfile and toolchain; check which workflows can write the cache and whether scopes are shared.

**Recovery.** Invalidate the affected cache, rebuild from the lockfile, verify resolved versions, and separate cache scopes. If malicious content may have executed, treat credentials available to that job as exposed.

**Prevention.** Key by lockfile hash and toolchain; never cache credentials or privileged build outputs; restrict cache writes.

## Failure: missing rollback artifact

**Symptom.** The previous production digest expired, was overwritten, or cannot be identified during an incident.

**Diagnosis.** Read the registry or artifact store retention policy and the deployment history. Confirm whether the previous digest is still pullable.

**Recovery.** Stop the rollout. Restore the artifact from a backup or mirror, or rebuild from the recorded commit and compare provenance. Record the gap and the residual risk. Set retention so the current and previous known-good artifact survive.

**Prevention.** Retention policy tied to production rollback needs; deletion requires a verified replacement.

## Reporting template

```text
Run:            <platform, run identity, attempt>
Commit:         <SHA>
Environment:    <name or none>
Artifact:       <digest or hash, if reached>
Failing stage:  <name>
Class:          <definition | checkout | dependency | test | permission | registry | mismatch | gate | concurrency | target>
Evidence:       <log excerpt reference, status, timestamp>
Cause:          <confirmed or hypothesis>
Action taken:   <none | reviewed change | user action required>
Unverified:     <remote steps not run>
Owner:          <who closes the gap>
```

Never present a hypothesis as a confirmed cause, a local lint as a remote run, or a skipped check as passed.

## Sources

- GitHub, *Secure use reference*, living. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub, *Workflow syntax for GitHub Actions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitLab, *Environments — stopping, protected environments and deployment safety*, living. https://docs.gitlab.com/ci/environments/ — accessed 2026-12-08.
- SLSA, *Threats and mitigations*, specification v1.2. https://slsa.dev/spec/v1.2/threats — accessed 2026-12-08.
- OpenSSF, *Scorecard checks*, living. https://github.com/ossf/scorecard/blob/main/docs/checks.md — accessed 2026-12-08.
- NIST, *SP 800-218, SSDF Version 1.1*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
