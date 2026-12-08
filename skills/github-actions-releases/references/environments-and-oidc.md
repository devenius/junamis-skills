# Environments and OIDC

## When to load this reference

Load when you are configuring required reviewers, deployment branch rules, environment secrets or a production wait timer, or when you are designing the OIDC trust boundary between a workflow and a cloud role or registry.

## Environment model

An environment is a repository-level deployment target. When a job declares `environment:`, the job creates a deployment object and must satisfy the environment's protection rules before it runs or reads environment secrets.

| Control | Behavior | Design rule |
|---|---|---|
| Required reviewers | Up to six people or teams; one approval lets the job proceed | Reviewers must not be the author; enable prevent self-review |
| Wait timer | Runs from the initial job trigger; with reviewers, the job starts only after both the timer and approval | Use for change windows, not as the only control; it is not a post-approval delay |
| Deployment branches and tags | Only matching refs may deploy | Name the release branch or tag; avoid a wildcard that admits feature branches |
| Administrator bypass | When enabled, admins can skip protection | Disable for production |
| Environment secrets | Available only to jobs using that environment, after rules pass | Keep production credentials out of repository-wide secrets |
| Environment variables | Non-secret configuration via the `vars` context | Do not put credentials here |
| Custom protection rules | GitHub App rules add checks or gates | Review the app's permissions and owner |

Environment names are case-insensitive and unique per repository. Anyone who can edit a workflow can cause an environment to be created by naming it, but only a repository admin can configure protection rules. A workflow-created environment has no reviewers, no wait timer and no branch restriction, so naming an environment is not a control by itself.

Deleting an environment deletes its secrets and protection rules. Jobs waiting on the deleted environment fail.

## Environment design for releases

1. One environment per deployable target, named for the target rather than the pipeline: `production`, `staging`, `npm-release`.
2. Required reviewers are a team with release authority, not the whole organization.
3. Prevent self-review so the person who triggered the run cannot approve it.
4. Deployment branch or tag rules admit only the protected release ref.
5. Administrator bypass is off.
6. Secrets are environment-scoped and rotated on the credential owner's schedule.
7. The deploy job, not the build job, declares the environment.

For a release that publishes to a registry, the environment can represent publication authority rather than a runtime target. Keep the same rules: reviewers, restricted ref and no bypass.

## OIDC flow

1. The job grants `id-token: write`.
2. A step requests a JWT from GitHub's OIDC provider.
3. The step presents the JWT to the cloud or registry.
4. The provider validates issuer, audience and subject against its trust policy.
5. The provider returns a short-lived credential valid for the job.

The JWT is unique per job and expires quickly. `id-token: write` enables the request; the provider's trust policy decides what the token can be exchanged for.

## Claims used in trust policies

| Claim | Example purpose | Notes |
|---|---|---|
| `iss` | Issuer check | `https://token.actions.githubusercontent.com` |
| `aud` | Audience check | Default is the repository owner URL; providers may require a custom value |
| `sub` | Repository, ref or environment identity | Primary condition; match exactly |
| `environment` | Require a protected environment | Combine with required reviewers |
| `ref`, `ref_type` | Restrict to a branch or tag | Tags need protection or immutability to be meaningful |
| `job_workflow_ref` | Require a central reusable workflow | Useful for organization-wide release paths |
| `repository_id`, `repository_owner_id` | Rename-resistant identity | Prefer numeric IDs where supported |
| `event_name` | Exclude pull-request runs | Not sufficient alone |
| `runner_environment` | Hosted versus self-hosted | Self-hosted requires separate isolation |
| `workflow_ref`, `workflow_sha` | Pin the workflow file and commit | Stronger than a repository-only condition |

Do not invent claim names. Read the provider's current documentation and the token your workflow actually presents.

## Subject formats

Default subject examples documented by GitHub:

- Branch, no environment: `repo:ORG/REPO:ref:refs/heads/BRANCH`
- Tag, no environment: `repo:ORG/REPO:ref:refs/tags/TAG`
- Environment: `repo:ORG/REPO:environment:ENVIRONMENT`
- Pull request, no environment: `repo:ORG/REPO:pull_request`

Repositories created after 2026-07-15 use an immutable default format that includes owner and repository IDs, for example `repo:ORG@OWNER_ID/REPO@REPO_ID:ref:refs/heads/BRANCH`. Older repositories keep the previous format unless they opt in. The immutable format is not available on GHES. A colon inside a metadata value is encoded as `%3A`.

## Trust-policy anti-patterns

| Pattern | Problem |
|---|---|
| `repo:ORG/*` | Any repository in the organization can assume the release role |
| `repo:ORG/REPO:*` | Any branch, tag, pull request or environment matches |
| Audience left at a provider default that other workloads share | Another workload can present a token for the same role |
| Trust policy without any condition | Any GitHub repository can request the role |
| Long-lived cloud key kept "just in case" | Defeats the short-lived model and survives revocation mistakes |
| Self-hosted runner with a broad role | The runner host and other jobs can reach the credential |

## Verification

- Decode a token in a non-production environment or use the provider's documented debugger to confirm the claims.
- Confirm the environment name in the token matches the protected environment.
- Confirm the trust policy rejects a token from a different branch, tag or repository. Test with a non-production role where possible.
- Confirm the role session duration is no longer than the job needs.
- Record the subject format and the provider condition; do not claim a rejection test that was not run.

## Sources

- GitHub Docs, *Managing environments for deployment* — reviewers, wait timer, branch rules and secrets. https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect* — flow and benefits. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect reference* — claims, subject formats and immutable subjects. https://docs.github.com/en/actions/reference/security/oidc — accessed 2026-12-08.
- GitHub Docs, *Secure use reference* — OIDC recommendation and self-hosted caveats. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
