# Promotion and rollback

## When to load this reference

Load when designing how an artifact moves from build to staging to production, how protected gates and short-lived identity work, how provenance is checked, or how rollback and partial failure are handled.

## Promotion model

Promotion is moving one immutable identity, not rebuilding. A promotion record answers:

- What artifact digest or version, for which deployable?
- From which environment and to which environment?
- Which configuration set and schema revision?
- Who approved, when, and against which evidence?
- Which previous artifact is the rollback target?

The same digest must appear at every stage of the chain. If staging and production run different bytes, staging evidence does not apply.

## Gates

| Gate | Evidence | Who decides |
|---|---|---|
| Build | Artifact produced once, provenance attached. | Build system |
| Staging deploy | Artifact verified, smoke and contract checks pass. | Delivery team |
| Production approval | Reviewers accept risk, change window open. | Environment owner or reviewer |
| Production rollout | Health, readiness and critical paths pass during and after. | Deploy owner |
| Post-deploy window | Error rate, latency, saturation and business signals within baseline. | Deploy owner and on-call |
| Close or roll back | Evidence recorded; rollback target still retained. | Decision owner |

Gate rules belong in the environment protection configuration, not only in documentation. A gate that a workflow can skip is not a gate.

## Short-lived identity

- Prefer OIDC or workload identity federation over stored keys.
- Bind trust to repository, branch, tag and environment claims. A wildcard subject or organization-wide condition lets another repository assume the role.
- Grant only the deploy permissions; build, test and deploy jobs should not share one identity.
- Keep production identity out of pull-request jobs that execute untrusted code, and pin third-party actions or plugins to reviewed versions.
- Confirm token lifetime, audience and claims against the platform version. The default subject format has changed over time.
- Revoke standing keys after migration and audit their prior use.

## Provenance verification

Before production promotion:

1. Read the artifact digest and compare it with the digest that staging tested.
2. Verify the attestation or signature against the expected builder identity and source repository.
3. Check that the source commit matches the change being promoted.
4. Reject unattributed artifacts, artifacts built from a mutable branch head, and artifacts whose provenance cannot be verified.
5. Record the verification result with the digest; do not record secret values.

Provenance proves origin and build process, not that the code is correct. Tests and review remain separate evidence.

## Rollback types

| Type | What it restores | Preconditions | Limit |
|---|---|---|---|
| Artifact rollback | Previous image, bundle or package. | Artifact retained; schema compatible. | Fails if the new code migrated data destructively. |
| Configuration rollback | Previous configuration set. | Previous set recorded; secret references still valid. | Separate from artifact rollback. |
| Data rollback | Previous data state. | Backup or point-in-time restore; write freeze. | Slow, lossy, and usually last resort. |
| Feature-flag rollback | Behavior off without redeploy. | Flag exists and is tested. | Does not undo migrations or writes. |
| Forward fix | New artifact correcting the defect. | Fast build and deploy path. | Needs the same verification as any release. |

Record which type applies per deployable and who may authorize it. A code rollback against a contracted schema is not a rollback.

## Rollback readiness

Before a production rollout, confirm:

- The previous artifact per deployable is retained and addressable by digest.
- The previous configuration set is recorded.
- The schema revision expected by the previous code still exists and is compatible.
- Feature flags that can disable the change are known.
- The decision owner is available, and the stop condition is written in advance.
- A restore drill has been performed for production data within the review window.

If any item is missing, record it as a gap and decide whether to proceed with a forward-fix-only plan.

## Execution outline

The user executes; this skill prepares and reviews.

1. Declare the incident or change and name the environment.
2. Freeze unrelated changes.
3. Capture the current version matrix and deploy marker.
4. Choose the rollback type and target.
5. Restore artifact, then configuration, then data only if required and approved.
6. Verify identity read back, health, readiness and critical paths.
7. Confirm the old version is actually serving and the new one is drained.
8. Record the timeline, evidence, residual schema state and follow-up.

Do not retry blindly or restore a database because a deploy failed; diagnose the layer first.

## Partial promotion

If promotion stops halfway:

- Some deployables are new, others old. Record the exact matrix.
- Verify compatibility before allowing traffic.
- Complete forward when the new set is compatible and the failure is local.
- Roll back the failed unit and its dependents when it is not.
- Keep the promotion record open until the matrix is either fully new or fully restored.
