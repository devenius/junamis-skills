# Token and event trust

## When to load this reference

Load when you are classifying a workflow trigger, deciding whether a job may hold write scope or secrets, reviewing `pull_request_target` or `workflow_run`, or checking whether a fork or artifact can reach a privileged job.

## Effective permission model

`GITHUB_TOKEN` is a per-job installation token scoped to the repository. It expires when the job ends. An action can read it through `github.token` even when the workflow never passes it explicitly.

Rules that decide the effective scope:

1. The repository or organization setting chooses a permissive or restricted default. New personal repositories start with read access for `contents` and `packages`.
2. A workflow-level `permissions` key applies to all jobs.
3. A job-level `permissions` key overrides the workflow level for that job.
4. When you list any permission key, every unlisted permission becomes `none`. Listing `contents: read` does not leave `issues: write` enabled.
5. Fork pull requests run with a read-only token and no repository secrets under the default `pull_request` policy. Private-repository policies can change this; verify them.
6. A `pull_request_target` run receives the base repository's read/write token and secrets, including when the pull request comes from a public fork.

Never infer the effective permission from the YAML alone. Read the repository default and the job override together.

## Permission selection

| Job purpose | Minimal keys | Do not add |
|---|---|---|
| Checkout and test | `contents: read` | `packages`, `pull-requests`, `contents: write` |
| Publish a package to GitHub Packages | `contents: read`, `packages: write` | `contents: write` unless a release is also created |
| Create a GitHub release or tag | `contents: write` | `packages: write` unless publishing an image or package |
| Upload code-scanning results | `contents: read`, `security-events: write` | `actions: write` |
| Request a cloud OIDC token | `id-token: write` plus read scope needed by the job | Any unrelated write key |
| Attest a build | `id-token: write`, `attestations: write`, `contents: read` | `packages: write` unless pushing an image |
| Comment on a pull request | `pull-requests: write` or `issues: write` | `contents: write` |

`id-token: write` allows the job to request an OIDC JWT. It does not by itself grant repository or cloud writes; the cloud role's trust policy decides what the token can be exchanged for. Scope that policy to the repository, ref or environment and the expected audience.

## Trigger decision table

| Trigger | Workflow source | Code typically checked out | Token and secrets | Safe pattern |
|---|---|---|---|---|
| `push` | Pushed ref | Pushed commit | Configured permissions and secrets | Normal CI; protect the branch and review workflow changes. |
| `pull_request` | Pull request merge commit | Merge commit | Read-only token, no secrets | Build and test untrusted code here. |
| `pull_request_target` | Base default branch | Base ref by default | Read/write token and secrets | Metadata, labeling or status only; never execute fork code. |
| `workflow_run` | Default branch | Default branch by default | Read/write token and secrets | Post-process a completed run; treat its artifacts as hostile. |
| `issue_comment` | Default branch | Default branch | Configured permissions and secrets | Parse the comment as data; gate any command on authorization. |
| `schedule` | Default branch | Default branch | Configured permissions and secrets | Trusted code, but validate any external feed it consumes. |
| `workflow_dispatch` | Default branch | Selected ref | Configured permissions and secrets | Validate inputs; do not treat the actor as authorization. |
| `workflow_call` | Caller's ref | Caller's checkout | Caller's permissions | Define a narrow input and secret contract. |

## `pull_request_target` and `workflow_run`

These events exist so trusted automation can react to untrusted contributions. The hazard is not the event itself; it is executing content the contributor controls while the privileged token and secrets are present.

Unsafe shapes:

- `actions/checkout` with `ref: ${{ github.event.pull_request.head.sha }}` followed by a build, test or script step.
- `repository: ${{ github.event.pull_request.head.repo.full_name }}` to fetch the fork directly.
- `git fetch`, `gh pr checkout` or an artifact download that brings fork content into the workspace and then runs it.
- A `workflow_run` job that downloads the triggering run's artifact and executes a binary, installer or test harness from it.

`actions/checkout` v7 refuses fork pull-request refs in `pull_request_target` and `workflow_run` unless `allow-unsafe-pr-checkout: true` is set. The protection covers checkout only; fetching by other means or downloading an artifact is not covered. Do not enable the opt-out unless the tree is treated strictly as data, with no execution of scripts, package managers, build tools or configuration from it.

Safer architecture:

1. Run the untrusted build on `pull_request` with a read-only token and no secrets.
2. Upload only the data the privileged job needs, with a digest.
3. Trigger a separate `workflow_run` workflow that validates the artifact producer, run conclusion and digest before reading it as data.
4. Keep write operations, comments and status updates in the privileged workflow, with no execution of the downloaded content.

## Fork and artifact trust

| Question | Required answer |
|---|---|
| Who produced this artifact? | The exact workflow, run, repository and commit; not just the artifact name. |
| Can the name be reused? | Artifact names are not identities; compare the digest and producer. |
| Is the content executable? | If yes, do not run it in a job with secrets or write scope. |
| Was the run from a fork? | Treat every input and output as attacker-controlled. |
| Is the artifact retained long enough? | Confirm retention covers the review and rollback window. |

## Self-hosted runner boundary

Hosted runners are ephemeral. Self-hosted runners are not guaranteed to be clean between jobs and can be persisted by untrusted code. Do not run public-repository workflows on self-hosted runners. For private repositories, isolate runner groups, restrict which repositories can use them, keep host credentials off the machine, and prefer ephemeral or just-in-time runners.

## Sources

- GitHub Docs, *Secure use reference* — untrusted checkout, fork policy, self-hosted runners. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub Docs, *Securely using pull_request_target* — risks, default policy and `allow-unsafe-pr-checkout`. https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target — accessed 2026-12-08.
- GitHub Docs, *Workflow syntax for GitHub Actions* — `permissions` and event keys. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub Docs, *GITHUB_TOKEN* — lifetime, scope and trigger behavior. https://docs.github.com/en/actions/concepts/security/github_token — accessed 2026-12-08.
- GitHub Docs, *Managing GitHub Actions settings for a repository* — default permissions and fork policies. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository — accessed 2026-12-08.
- `actions/checkout` v7.0.1 README — fork checkout protection. https://github.com/actions/checkout — accessed 2026-12-08.
