# Security and permission model

## When to load this reference

Load when you need the platform's authority model before a security decision: which token a job holds, how secrets are scoped, where an artifact or cache crosses a trust boundary, or why a pinned reference matters. Use it to frame the problem and route the review to `github-actions-security`; do not treat this page as the full threat-model procedure. The child references `token-and-events.md`, `untrusted-input.md` and `supply-chain.md` are authoritative for the control-by-control review.

## Authority by object

| Object | Granted by | Scope | Failure if ignored |
|---|---|---|---|
| `GITHUB_TOKEN` | The workflow run, optionally narrowed by `permissions` | Per job, expiring with the job | A test job can write packages, releases or deployments |
| Repository secret | Repository settings | Workflows in that repository | Any writer can read it; a fork normally does not receive it |
| Organization secret | Organization settings and access policy | Selected repositories | Broader blast radius than the workflow implies |
| Environment secret | Environment protection rules | Jobs that name the environment and pass its rules | Approval becomes the only barrier to a production credential |
| `id-token` | `permissions: id-token: write` | One OIDC token per job request | A cloud trust policy can be assumed by an unintended ref |
| Cache | Workflow run, scoped by ref | Branch and default-branch restore rules | Poisoned content is restored by a privileged job |
| Artifact | Workflow run | Named, retained, downloadable by readers | Untrusted content is consumed as if reviewed |
| Runner | Label or group | Repository, organization or enterprise | Self-hosted state persists across jobs |

A pipeline is only as trustworthy as the least-pinned object it executes with a write token.

## Token permissions

Start from `contents: read`, then add the smallest write that a job proves it needs. If any permission is named, every unnamed permission becomes `none`; a job-level block replaces the workflow-level block for that job. A test job needs no write scope, a publish job gets only its package or registry scope, and a deploy job gets `id-token` plus the deployment scope it records. A permission that is not needed is authority available to every action in the job, including a compromised dependency. `id-token: write` is not repository write access; it is the ability to request a federated token, which the cloud trust policy must still restrict. Per-job shapes and review procedure live in `github-actions-security/references/token-and-events.md`.

## Secret boundaries

- Repository and organization secrets are available to workflows in scope, subject to fork policy and environment rules. Environment secrets are released only after the environment's protection rules pass.
- A reusable workflow receives only the secrets explicitly passed by name or through `secrets: inherit`. An environment secret must still be passed by name; if it is not, the called workflow sees an empty string rather than an error unless the secret is declared `required`.
- Do not place secrets in cache paths, artifact names, matrix values, job outputs, command lines or logs. Masking is exact-value based and does not cover transformed or structured values.
- A generated token or signed assertion is a secret too. Register it with the masking command if it will exist in the job, and never print the value.
- A secret exposed in a log should be revoked and rotated first; deleting the log is cleanup, not remediation.

## Trust boundaries

| Boundary | Trusted side | Untrusted side | Rule |
|---|---|---|---|
| Pull request | Base repository workflow and reviewed code | Fork head, merge ref, PR title/body/branch name | Do not execute fork code with a write token or secrets. |
| `pull_request_target` | Base branch workflow and token | Any fork content the workflow chooses to check out | Keep the fork content out of `GITHUB_WORKSPACE` or never execute it. |
| `workflow_run` | Base repository privileged workflow | The triggering run's artifacts and metadata | Treat downloaded artifacts as data, never as reviewed executables. |
| Cache | Trusted default-branch writer | Low-trust trigger writer | Low-trust triggers are read-only by default; do not opt into write without a poisoning review. |
| Artifact | The run that produced it | A different run, fork or repository | Keep the producer and consumer at the same trust level. |
| Self-hosted runner | The repository's own jobs | Any job allowed to target the group | Isolate, restrict and prefer ephemeral runners. |

`actions/checkout` v7 blocks checking out a fork pull-request head in `pull_request_target` and `workflow_run` unless `allow-unsafe-pr-checkout: true` is set. The input is deliberately visible. Setting it does not make execution safe; it only removes one guardrail.

## Pinning and dependency identity

| Reference | Stability | Recommendation |
|---|---|---|
| Full commit SHA | Immutable object | Preferred for third-party actions and reusable workflows. |
| Workflow dependency lockfile | Records and verifies exact commits, including transitive actions | Strongest option where the repository has adopted it; covers actions, not external reusable workflows. |
| Major tag (`@v7`) | Movable by the owner | Acceptable only for a trusted first-party publisher with a reviewed update path. |
| Branch (`@main`) | Movable at any time | Reject for anything with authority. |
| Docker image tag | Mutable unless digest-pinned | Pin the digest in production paths. |

A SHA pin removes tag drift but also hides the version from some advisory tooling; pair it with a reviewed update mechanism such as Dependabot. Pinning alone does not audit the action: a pinned malicious action is still malicious.

## Cache and artifact trust

Cache contents are not signed, and artifacts prove only that bytes did not change in transit. The rule is that a privileged job must not restore a cache or execute an artifact produced by an untrusted trigger. Only trusted triggers should write the default-branch cache scope; `pull_request_target`, `issue_comment` and `workflow_run` are read-only by default, and opting into `cache-mode: write` reintroduces the poisoning path. Producer/consumer scope, cache-mode behavior and artifact checks live in `github-actions-security/references/supply-chain.md`.

## OIDC in one paragraph

A job with `id-token: write` can request a short-lived JWT from GitHub's OIDC provider and exchange it with a cloud or registry trust policy. The token carries claims such as `sub`, `aud`, `ref`, `environment`, `repository` and `job_workflow_ref`; the provider must restrict which claims it accepts. Repositories created after 2026-07-15 use an immutable default subject format that includes owner and repository IDs; older repositories and GitHub Enterprise Server may use the previous format. Verify the actual `sub` before writing a trust policy. `github-actions-releases` owns the workflow-side claim and environment boundary; `devops-infrastructure` owns provider trust-policy syntax and IAM roles.

## Review checklist

- The default `permissions` is read-only; each write is attached to a job that needs it.
- No build or test job can reach production credentials or an environment gate.
- Fork, comment, workflow_run and manual input are treated as untrusted.
- Every third-party action is pinned or covered by a lockfile; every external reusable workflow is pinned to a full commit SHA; exceptions have an owner.
- Secrets are referenced, not printed or transformed; environment secrets are passed explicitly.
- Cache writers are trusted; no privileged job restores a cache written by a low-trust trigger.
- Artifacts do not cross from an untrusted producer to a privileged consumer.
- Self-hosted runners are isolated, scoped to a group and not used for public fork code.

## Sources

- GitHub, *Secure use reference*, living. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub, *Securely using pull_request_target*, living. https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target — accessed 2026-12-08.
- GitHub, *Workflow syntax — permissions*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions — accessed 2026-12-08.
- GitHub, *Dependency caching — cache access and cache-mode*, living. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub, *OpenID Connect*, living. https://docs.github.com/en/actions/concepts/security/openid-connect — accessed 2026-12-08.
- GitHub, *Reuse workflows — secrets and nested workflows*, living. https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows — accessed 2026-12-08.
- `actions/checkout` v7.0.1, released 2026-07-20. https://github.com/actions/checkout/releases/tag/v7.0.1 — accessed 2026-12-08.
