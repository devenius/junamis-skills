# Failure modes and recovery

## When to load this reference

Load when a workflow may have been compromised, a token or secret may be exposed, an injection or cache-poisoning path is suspected, or a permission change produced unexpected behavior.

## Triage order

1. **Stop the bleeding.** Disable the workflow or trigger, cancel running jobs, and remove the exposed credential from use. Do not delete logs.
2. **Establish what ran.** Read the run log, event payload, actor, ref, commit, workflow file version and runner type.
3. **Establish what it could read.** Enumerate the job's effective token permissions, environment and repository secrets, and any cloud identity exchanged through OIDC.
4. **Establish what it wrote.** Check repository, package, release, issue, deployment and cloud audit logs for the run window.
5. **Contain.** Revoke and rotate reachable credentials, remove persisted runner state, and invalidate caches or artifacts if they were part of the path.
6. **Fix the design.** Remove the trust confusion, not only the symptom.
7. **Verify and report.** Record the evidence, the residual risk and what remains unverified.

## Failure table

| Failure | Symptom | Immediate action | Durable fix |
|---|---|---|---|
| Pwn request | Privileged trigger checked out or fetched fork code and ran a build, test, installer or script | Disable workflow, rotate secrets and token-derived credentials, audit writes, preserve logs | Separate unprivileged `pull_request` build from privileged metadata job; never execute fork content in the privileged job |
| Script injection | Crafted title, body, comment, branch or input executed a command | Rotate token, inspect logs for commands and data access, treat runner as compromised if self-hosted | Move values to `env:` or action inputs; add a lint or CodeQL gate |
| Over-broad token | Build job can write packages, releases, issues or deployments | Reduce permissions, rotate any token the job used, review recent writes | Explicit per-job permission matrix; environment gate for writes |
| Unpinned action | Tag or branch reference for a third-party action | Identify the resolved commit, review it, pin the SHA, rotate credentials it could read | SHA pinning or workflow lockfile, CODEOWNERS on workflows, Dependabot with review |
| Cache poisoning | Privileged job restores a cache written under a low-trust trigger | Invalidate affected keys, rebuild from lockfile, review privileged job behavior | `cache-mode: read` on low-trust jobs; never cache credentials; keep writes on trusted triggers |
| Artifact trust | Privileged job downloads or executes an artifact from a fork run | Stop the job, inspect execution, rotate credentials, verify producer and digest | Treat artifacts as untrusted data; validate producer, run and digest before use |
| Secret in logs | A token, key or password appears in a run log or artifact | Stop, do not repeat the value, require revocation and scope assessment, delete the log after preserving non-secret evidence | Mask at the emitter, avoid structured secrets, review logs after both success and failure paths |
| OIDC over-trust | Cloud role accepts any repository, branch or event | Narrow the trust policy, review role sessions, rotate long-lived keys still in use | Subject tied to repository, ref/tag, environment and reusable workflow; short-lived only |
| Self-hosted persistence | Untrusted code ran on a shared runner | Remove runner from service, rebuild, rotate host and cloud credentials | Hosted runners for public repositories; isolated ephemeral or JIT runners for private |
| Default-permission gap | Job has write access because `permissions` was omitted | Set explicit permissions, review writes since the change | Repository default restricted; workflow-level default plus job overrides |
| Fork approval bypass | A contributor's workflow ran without the expected review | Check the fork policy and the actor's prior merged contributions; review the run | Require approval for all external contributors where policy allows |

## Secret exposure protocol

If any token, password, key or session value may have been exposed:

1. Stop. Do not print, paste, test or compare the value.
2. Require revocation of the credential and an assessment of everything it could reach.
3. Rotate dependents in the correct order, with overlap where the system needs it.
4. Check access and audit logs for use from unexpected identities, regions or times.
5. Preserve non-secret evidence before deleting logs or artifacts.
6. Record the exposure window, scope, actions taken and residual risk.
7. Hand credential lifecycle and redaction to `security-secrets`.

A workflow run that printed a secret is a disclosure even if the log was later deleted; assume the value is public.

## Claim discipline

- Do not claim a workflow is safe because a scanner produced no findings.
- Do not claim a permission is effective without reading the repository default and the job override.
- Do not claim a fork cannot reach a job without checking every trigger, artifact download and cache path.
- Do not claim a secret was rotated unless the old value was tested and denied; if that was not done, say so.
- Mark GHES- or plan-dependent behavior as unverified when the edition is unknown.

## Sources

- GitHub Docs, *Secure use reference* — incident-relevant controls and self-hosted risk. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub Docs, *Securely using pull_request_target* — pwn-request shapes and containment guidance. https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target — accessed 2026-12-08.
- GitHub Docs, *Dependency caching reference* — cache poisoning and recovery. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub Docs, *Managing GitHub Actions settings for a repository* — defaults, fork approval and SHA policy. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository — accessed 2026-12-08.
- GitHub Security Lab, *Preventing pwn requests*. https://securitylab.github.com/resources/github-actions-preventing-pwn-requests/ — accessed 2026-12-08.
