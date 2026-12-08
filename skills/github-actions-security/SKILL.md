---
name: github-actions-security
description: "Harden GitHub Actions workflows against privilege abuse and untrusted code: least-privilege GITHUB_TOKEN permissions, the id-token/OIDC boundary, actions pinned to full commit SHAs or a workflow lockfile, script injection from event fields, pull_request_target and workflow_run hazards, fork and artifact trust, secret scoping, action review and cache poisoning. Use when reviewing or changing a workflow's permissions, triggers, inputs or third-party actions. Excludes OIDC provider configuration, credential lifecycle and the wider supply-chain programme."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: github-actions
  category: infrastructure-devops
  kind: capability
---

# GitHub Actions security

## Purpose and activation

Outcome: every workflow runs with the smallest token scope, trigger trust and input surface that still does its job, and every dependency that executes on the runner is identified and pinned. The deliverable is a trust map of triggers, a per-job permission matrix, an input-handling review, a pinned-dependency inventory, a secret boundary and evidence of what was actually inspected.

Activate this skill when:

- A workflow grants broad `GITHUB_TOKEN` permissions, or a job needs `id-token: write`.
- A trigger accepts pull requests, comments, issues or dispatch inputs from people without write access.
- A workflow uses `pull_request_target`, `workflow_run` or `issue_comment` and checks out or downloads code.
- Third-party actions, reusable workflows or container actions are referenced by tag or branch.
- A cache or artifact crosses a trust boundary between workflows or branches.
- A new action is proposed, or an existing action's maintainer, release or permissions need review.
- Repository, organization or environment secrets are exposed to jobs that process untrusted input.
- The task is a security review of workflow YAML, not a feature change to the pipeline.

## When not to use

- **Designing triggers, matrices, caching, reusable workflows or debugging a failed run.** Use `github-actions-workflows`.
- **Environment protection rules, release approvals, provenance and publish verification.** Use `github-actions-releases`.
- **Configuring the cloud or registry trust policy that consumes an OIDC token.** Use `devops-infrastructure`; this skill owns when and where `id-token: write` is granted, not the provider's condition syntax.
- **Storing, rotating, revoking or redacting credential material.** Use `security-secrets`.
- **Building an SBOM, provenance, signing or dependency-risk programme.** Use `security-supply-chain`; this skill covers the workflow's own execution trust.
- **General pipeline stage design, artifact promotion and deployment handoff.** Use `devops-ci-cd`.
- **An active compromise, secret abuse or malicious workflow run.** Use `reliability-incident-response`; this skill supports containment and redesign.
- **Editing workflows, changing permissions or rotating secrets on the user's behalf.** Out of scope. The user applies every change.

## Project discovery

Inspect repository files read-only. Record the platform edition, because GitHub.com and GitHub Enterprise Server differ in available features.

| Area | Evidence to collect |
|---|---|
| Platform | GitHub.com or GHES and version, repository visibility, plan, organization and enterprise Actions policies, whether SHA pinning or a lockfile is required. |
| Defaults | Repository or organization default `GITHUB_TOKEN` permissions, runner type (hosted or self-hosted), fork approval policy, environment protection rules. |
| Triggers | Every `on:` event, branch/tag/path filter, `workflow_dispatch` input, `workflow_call` contract and which actors can cause a run. |
| Permissions | Workflow-level and job-level `permissions`, every permission key present, and which jobs request `id-token: write`. |
| Checkout | `actions/checkout` major, `ref`, `repository`, `path`, `persist-credentials` and whether fork code is fetched. |
| Actions | Every external `uses:` reference, its ref type (tag, branch, full SHA), whether a lockfile exists, and reusable workflow refs. |
| Inputs | Event fields, `inputs`, `github.head_ref`, matrix values and any expression interpolated into `run:` or a shell. |
| Secrets | Repository, organization and environment secrets; which jobs read them; whether OIDC replaces stored cloud keys. |
| Cache and artifacts | Producers and consumers, cache keys and `cache-mode`, artifact names and digests, which trigger produced them. |
| Detection | CodeQL for Actions, dependency graph, Dependabot, audit log access, and whether `actionlint` or `zizmor` is installed. |
| Acceptance | The specific control that closes the task and the owner who accepts residual risk. |

If the edition, default token setting or runner type cannot be established, stop and report the gap. A workflow file alone does not prove effective permissions.

## Workflow

1. **Map the trust boundary first.** List every trigger and classify it as trusted, contributor-influenced or fork-influenced. The trigger decides whether the token, secrets and cache are safe to expose; the YAML alone does not.
2. **Record effective permissions.** Read workflow-level and job-level `permissions` plus the repository or organization default. Remember that when any permission key is listed, every unlisted permission becomes `none`; do not assume an omitted permission inherits read.
3. **Reduce the token per job.** Start from a workflow-level `permissions` block with `contents: read`, or the narrowest set that lets checkout and the job work. Grant `write` only on the job that needs it, and never on a job that executes pull-request code.
4. **Bound OIDC.** Grant `id-token: write` only to the job that exchanges a token, place that job behind the intended environment or ref, and confirm the provider trusts that subject. `id-token: write` permits token requests; it does not grant other repository writes.
5. **Remove privileged execution of untrusted code.** Prefer `pull_request` for fork builds. If `pull_request_target` or `workflow_run` is genuinely required, never execute checked-out, fetched or downloaded fork content in that job; split privileged metadata handling from unprivileged build.
6. **Neutralize untrusted input.** Pass event values through `env:` or an action input, never by interpolating `${{ }}` directly into `run:`. Quote shell variables, avoid `eval`, and validate `workflow_dispatch` inputs even when they are `choice` type.
7. **Pin the executing dependency graph.** Pin third-party actions and container images to immutable references; use a full 40-character commit SHA from the action's own repository, or adopt the workflow dependency lockfile. Pin reusable workflows to a full SHA, because a lockfile does not cover them.
8. **Review each action.** Read `action.yml` and the entry point, check inputs, network calls, post-run steps, Docker usage, token use, maintainer history and release notes. Prefer first-party, organization-owned or already-reviewed actions; remove unused ones.
9. **Scope secrets and caches.** Keep production credentials in environment secrets behind required reviewers, never in a job that runs fork code. Treat cache contents as unsigned and artifact contents from untrusted runs as attacker-controlled.
10. **Add a durable control.** Put `.github/workflows` under CODEOWNERS, use an organization action allowlist or SHA policy where available, enable CodeQL Actions scanning, and keep Dependabot or the lockfile current.
11. **Verify read-only.** Parse the YAML, enumerate triggers and permissions, search for unpinned `uses:` and `${{ }}` inside `run:`, and run `actionlint` or `zizmor` only if installed. Record each command and result.
12. **Report and stop.** Return the trust map, permission matrix, dependency inventory, findings, unverified paths and the exact edits the user must apply. Never claim a workflow ran.

### Trigger trust classes

| Trigger | What executes | Trust and default exposure |
|---|---|---|
| `push`, `schedule`, `workflow_dispatch` on a protected ref | Workflow from that ref | Trusted actor; still validate dispatch inputs and any external data the job consumes. |
| `pull_request` from a fork | Workflow from the pull request merge commit | Untrusted code; read-only token, no repository secrets; fork approval policy applies. |
| `pull_request_target` | Workflow from the base repository's default branch | Privileged token and secrets; safe only while no fork content is executed. |
| `workflow_run` | Workflow from the default branch, after another run | Privileged; artifacts and outputs from the triggering run are untrusted. |
| `issue_comment`, `issues`, `discussion`, `discussion_comment` | Workflow from the default branch | Comment or issue text is attacker-influenced; the job may hold write scope. |
| `repository_dispatch` | Workflow from the default branch | Caller must already hold write access, but the payload is still untrusted input. |
| `workflow_call` | Called workflow at the caller's ref | Caller's permissions apply; a reusable workflow outside the org needs explicit `id-token: write`. |

`pull_request_target` runs the base workflow but checks out the base ref by default. In `actions/checkout` v7, fork checkout in `pull_request_target` or `workflow_run` is refused unless `allow-unsafe-pr-checkout: true` is set. Do not set that input unless the checked-out tree is only ever inspected as data and never executed.

### Token permission rules

| Need | Permission | Notes |
|---|---|---|
| Read repository contents or checkout | `contents: read` | Checkout's documented recommended permission. |
| Publish a package to GitHub Packages | `packages: write` | Scope to the publish job only. |
| Create a release or tag | `contents: write` | Separate from build; prefer an environment-gated job. |
| Upload a SARIF or code-scanning result | `security-events: write` | Only on the scanning job. |
| Request an OIDC token | `id-token: write` | Pair with a scoped provider trust policy; no other write is implied. |
| Persist an artifact attestation | `attestations: write` | Release job only; add `artifact-metadata: write` only when storage records are wanted. |
| Comment on or label a pull request | `pull-requests: write` or `issues: write` | Do not combine with fork checkout. |

Do not add keys that the platform does not document. On GHES, confirm the permission set against the installed version.

### Untrusted input

| Source | Risk | Safe handling |
|---|---|---|
| `github.event.pull_request.title`, `.body` | Shell injection through a crafted title or body | Put the value in `env:` and expand a quoted variable, or pass it as an action input. |
| `github.head_ref`, `github.event.pull_request.head.ref` | Branch name contains shell metacharacters | Never build a command from the ref; use a checked-out path or a validated allowlist. |
| `github.event.issue.title`, `.body`, comment bodies | Injection from anyone who can comment | Environment variable or action input; never `${{ }}` inside `run:`. |
| `github.event.commits.*.message`, `head_commit.message` | Commit messages are attacker-controlled | Treat as data; do not `eval` or pass to a shell unquoted. |
| `inputs.*` on `workflow_dispatch` or `workflow_call` | Caller or user chooses the value | Validate against an allowlist or use `choice`; do not assume type safety. |
| `matrix.*` built from JSON | Values may come from an earlier untrusted job | Validate and constrain before use; avoid dynamic `include` from untrusted data. |
| Artifact contents from a fork run | Malicious binary, script or config | Verify producer and digest; never execute in a privileged job. |

Prefer a JavaScript action that accepts the value as an argument, or an intermediate environment variable. Add `::add-mask::` only for values that are genuinely sensitive, and never print a secret to test redaction.

### Dependency pinning

- A full commit SHA is immutable; a tag or branch can move. Verify the SHA belongs to the action's repository, not a fork.
- Keep a trailing comment with the reviewed version so updates stay reviewable, for example a `uses:` line ending in a version comment.
- Prefer the workflow dependency lockfile (`.github/workflows/actions.lock`, generated by `gh actions-lock`) where the repository and edition support it; it covers transitive action dependencies and records source repository identity. It does not pin reusable workflows.
- Pin container actions and downloaded tools by digest or checksum, not `latest`.
- Review the diff of an action update as code; a version bump can add network calls or new permissions.

## Correctness, security and operations

- **Least privilege is per job, not per repository.** A build job and a release job in one workflow should not share the same token scope.
- **Fork code is hostile by default.** A build script, `Makefile`, package lifecycle script, test config or dependency can execute attacker code even when the workflow step looks harmless.
- **A clean scan is not proof.** CodeQL, Scorecard or `actionlint` findings are inputs; absence of findings does not mean the workflow is safe.
- **Self-hosted runners persist.** Do not run public-repository workflows on self-hosted runners; if unavoidable, isolate the runner group, use ephemeral or just-in-time runners and assume any job can reach the host.
- **Cache and artifacts are data, not trust.** Cache entries are not signed, and artifacts from a fork run can contain anything. Restrict cache writes to trusted triggers and verify artifact digests.
- **Version-dependent.** `actions/checkout` 7.0.1, `actions/setup-node` 7.2.0 and `actions/upload-artifact` 7.0.2 are current at authoring; GHES, runner images and action runtimes move separately. Verify installed versions before making a claim.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Pwn request | A `pull_request_target` or `workflow_run` job checks out fork code and runs a build, test or script | Disable the workflow, revoke and rotate all reachable secrets and tokens, preserve logs, audit repository writes, then split privileged and unprivileged jobs. |
| Script injection | A pull-request title or comment executes a command | Remove the interpolation, rotate the token, inspect run logs for commands and data access, and treat the runner as compromised if secrets were present. |
| Over-broad token | A build job can write packages, releases or issues | Cut to job-level least privilege, rotate any token exposed to the job, and review recent writes in the audit log. |
| Unpinned action | A tag or branch is used for a third-party action | Identify the resolved commit, review it, pin the SHA, rotate credentials the action could read, and check for unexpected releases. |
| Cache poisoning | A privileged job restores a cache written by a low-trust trigger | Invalidate the cache, set `cache-mode: read` on low-trust jobs, rebuild from lockfile, and restrict write access. |
| Fork artifact trust | A privileged job downloads and runs an artifact from a fork run | Stop the job, inspect what executed, rotate credentials, and verify the artifact producer and digest in the redesign. |
| Secret exposure | A token appears in a log, artifact or command line | Stop, do not repeat the value, require revocation and scope assessment, then rotate dependents and purge the log or artifact. |
| Broad OIDC trust | A cloud role accepts any repository or branch | Narrow the subject to repository, ref or tag, environment and reusable workflow; review recent role sessions. |
| Self-hosted persistence | Untrusted code ran on a shared runner | Remove the runner from service, rebuild it, rotate host credentials, and move public work to hosted or isolated ephemeral runners. |
| Default-permission assumption | A job has write access because nobody set `permissions` | Set explicit workflow and job permissions, then verify the effective set against repository settings. |

If a secret or token may be exposed, stop the review, require revocation and a scope assessment, and never print the value. If the edition or action version is unknown, mark the affected claim unverified rather than guessing.

## Verification and completion criteria

Read-only checks, run only when the tool exists:

```bash
actionlint <workflow-file>          # if installed
zizmor <workflow-file>              # if installed
rg -n 'uses:\s*[^#]+@(main|master|v[0-9]+)\s*$' .github/workflows
rg -n '\$\{\{\s*github\.(event|head_ref)' .github/workflows
```

Inspect and record:

- Every trigger is classified, and no privileged trigger executes fork-controlled code.
- Every job has an explicit permission set; `write` appears only where justified; `id-token: write` is limited to the OIDC job.
- Every external `uses:` is a full SHA or covered by a lockfile; every reusable workflow is a full SHA.
- No event field, dispatch input or matrix value is interpolated directly into `run:`.
- Secrets are environment-scoped where approval is required, and no secret is reachable from a fork-triggered job.
- Low-trust triggers have read-only cache access; no credential is cached.
- Artifacts consumed by privileged jobs have a verified producer and digest.
- Findings, unverified paths and the exact user edits are reported; no workflow run, permission change or secret rotation is claimed.

Complete when the trust map covers every workflow in scope, the permission matrix is explicit, untrusted input paths are closed or documented, executing dependencies are pinned or locked, cache and artifact boundaries are stated, and every check that was not run is listed as unverified.

## Related first-party skills

- `github-actions` — family entry point when the workflow model itself is unclear.
- `github-actions-workflows` — trigger, job, matrix, cache, artifact and debugging mechanics.
- `github-actions-releases` — environments, approvals, OIDC release credentials and provenance verification.
- `devops-ci-cd` — stage design, artifact promotion and deployment handoff.
- `devops-infrastructure` — cloud and registry OIDC trust policy configuration.
- `security-secrets` — credential storage, rotation, revocation and redaction.
- `security-supply-chain` — SBOM, provenance, dependency risk and the wider programme.
- `security-threat-modeling` — structured threat analysis for a new automation surface.
- `git-security` — commit and tag signing, hooks and history hygiene behind the workflow.
- `git` — refs, tags and commit identity when trigger behavior depends on them.
- `monorepo` — repository layout and ownership when it changes which workflows run.
- `reliability-incident-response` — containment if a workflow compromise is active.

## External recommendations

None. GitHub Actions behavior, permission names, checkout protections and lockfile availability differ by edition and action version, and a third-party security action or workflow template would itself be an unpinned dependency. The first-party fallback is this skill, its references and the official GitHub documentation. Review any proposed action as code before use.

## Sources

- GitHub Docs, *Secure use reference*, living — secrets, injection, untrusted checkout, third-party actions and self-hosted runners. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub Docs, *Workflow syntax for GitHub Actions*, living — `permissions`, `on`, `cache-mode` and job keys. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub Docs, *Securely using pull_request_target*, living — default event policy, pwn requests and checkout opt-out. https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect reference*, living — claims, subject formats and immutable subject claims. https://docs.github.com/en/actions/reference/security/oidc — accessed 2026-12-08.
- GitHub Docs, *Dependency caching reference*, living — cache scope, low-trust triggers, `cache-mode` and poisoning. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub Docs, *Workflow dependency lockfiles*, living — `.github/workflows/actions.lock`, transitive pins and reusable-workflow limit. https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles — accessed 2026-12-08.
- GitHub Docs, *Managing GitHub Actions settings for a repository*, living — default token permissions, SHA policy and fork approval. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository — accessed 2026-12-08.
- `actions/checkout` v7.0.1 README — `allow-unsafe-pr-checkout`, `persist-credentials` and recommended permissions. https://github.com/actions/checkout — accessed 2026-12-08.
- `actions/upload-artifact` v7.0.2 README — immutable artifacts, digest output and retention. https://github.com/actions/upload-artifact — accessed 2026-12-08.
- OpenSSF Scorecard, *Check documentation*, living — Dangerous-Workflow, Token-Permissions and Pinned-Dependencies. https://github.com/ossf/scorecard/blob/main/docs/checks.md — accessed 2026-12-08.
- NIST SP 800-218, *Secure Software Development Framework 1.1*, 2022-02 — secure build and vulnerability practices. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.

Defaults, permission names and lockfile support change by edition. Confirm the installed platform before making a version-specific claim.

## Reference map

| File | Load when |
|---|---|
| [Token and events](references/token-and-events.md) | You are classifying a trigger, reviewing `GITHUB_TOKEN` scope or assessing a `pull_request_target`/`workflow_run` path. |
| [Untrusted input](references/untrusted-input.md) | You need to trace event fields into commands, or fix a suspected script injection. |
| [Supply chain](references/supply-chain.md) | You are pinning or reviewing actions, adopting a lockfile, or assessing cache and artifact trust. |
| [Failure modes](references/failure-modes.md) | A compromise, injection, over-broad token or cache-poisoning path is suspected. |
| [Sources](references/sources.md) | You need the dated register or the edition-specific boundaries. |
