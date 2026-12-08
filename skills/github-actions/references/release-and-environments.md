# Release and environment boundary

## When to load this reference

Load when a workflow crosses from CI into a deployment or published release: you need to define an approval gate, name the environment, identify the immutable artifact, or decide whether a job is authorized to publish. This reference keeps the decision boundary: `github-actions-releases` owns the workflow-side environment, OIDC claim and release mechanics, `devops-infrastructure` owns provider trust-policy syntax and IAM roles, and `security-supply-chain` owns provenance policy.

## The three decisions

| Decision | Question | Owner | Evidence |
|---|---|---|---|
| Build | What bytes exist for this commit? | CI workflow | Build log, artifact digest, SBOM or package hash |
| Promote | May these exact bytes go to this environment? | Approval gate plus release process | Approver, environment, artifact digest |
| Deploy | Apply the approved bytes to the target | Deploy job or deployment system | Deployment record, target revision, timestamp |

A workflow that rebuilds during promotion has no promotion decision; it has a second build. A workflow that deploys from a branch name has no artifact identity; it has a moving target.

## Artifact identity

| Artifact | Preferred identity | Acceptable secondary | Reject as identity |
|---|---|---|---|
| Container image | Content digest | Digest plus signed attestation | `latest`, branch name, short SHA |
| Package | Tarball or file hash | Registry version plus hash | Rebuilt version label |
| Static bundle | Bundle content hash | Commit SHA plus build number | Build timestamp alone |
| Release archive | Archive digest | Commit SHA plus attestation | "Same branch as staging" |

The environment's deploy step should accept a digest or immutable version, not a workflow input that can point anywhere. If a platform requires a new tag per environment, tag the existing digest; never rebuild.

## Environment gate

An environment binds a job to reviewers, a wait timer, branch/tag rules, optional App-based rules, environment secrets and an admin bypass setting. The decision rule is that approval admits the whole job: if that job then runs an untrusted script, builds from source and deploys in one step, the approval did not protect the artifact. Split the job so the approver sees and approves the exact artifact identity. Control-by-control configuration, timer semantics and failure behavior live in `github-actions-releases/references/environments-and-oidc.md`.

## OIDC model

A job with `id-token: write` can request a short-lived JWT and exchange it for a cloud or registry credential. The provider trust policy must constrain the subject, audience, environment, ref and repository identity, and a reusable workflow must be constrained by its workflow ref. Repositories created after 2026-07-15 use an immutable default subject format that includes owner and repository IDs; older repositories and GitHub Enterprise Server may use the previous format. Read the actual token claim before writing the trust policy. The claim table, subject formats, provider examples and verification procedure live in `github-actions-releases/references/environments-and-oidc.md`; provider IAM syntax belongs to `devops-infrastructure`.

## Authorization separation

- The build job should not hold production credentials. If it does, every dependency and every build script is a production risk.
- The approval should happen before the job receives environment secrets, not after it has already fetched them.
- A deploy job should be environment-explicit and non-cancelling. A cancelled deploy that leaves a partial release is worse than a failed one.
- Publishing to a package registry or creating a GitHub release is a separate authority from deploying. Use distinct jobs and distinct tokens.
- A release should be reproducible from a recorded commit and digest. Keep the current and previous known-good artifact for each production environment.

## Failed release response

| Failure | First action | Do not |
|---|---|---|
| Artifact digest differs from the approved one | Stop promotion and identify the build that produced it | Redeploy "the same tag" and hope |
| Approval was bypassed | Freeze deploys, read the deployment and audit records | Delete the evidence |
| Publish partially succeeded | Re-publish idempotently by digest and verify every target | Mark the release complete because one registry accepted it |
| Deploy cancelled midway | Inspect the target's actual state before retrying | Assume the cancel rolled back |
| Provenance or attestation missing | Treat the release as unverified and record the gap | Fabricate or backfill an attestation |

## Checklist

- The build produces one immutable identity and records it.
- Promotion consumes that identity without rebuilding.
- The environment names required reviewers, branch/tag rules and a wait timer where appropriate.
- The approver can see the artifact identity, commit and evidence before approving.
- Environment secrets are unavailable to build jobs and to unapproved runs.
- OIDC trust policy matches the actual `sub`, `aud` and environment claims.
- The deploy job is concurrency-safe and idempotent.
- The previous known-good artifact and rollback path exist.
- Break-glass use has the same audit trail and a post-hoc review.

## Sources

- GitHub, *Managing environments for deployment*, living. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitHub, *OpenID Connect*, living. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-08.
- GitHub, *Workflow artifacts*, living. https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts — accessed 2026-12-08.
- GitHub, *Secure use reference — environments and secrets*, living. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
