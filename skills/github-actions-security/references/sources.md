# Sources and edition boundaries

## When to load this reference

Load when you need the exact document, date or edition constraint behind a GitHub Actions security statement, or when a claim depends on GitHub.com versus GitHub Enterprise Server, plan, runner type or action major.

## Dated register

| Source | Date / version | Used for | Boundary |
|---|---|---|---|
| GitHub Docs, *Secure use reference* | Living; accessed 2026-12-08 | Secrets, injection, untrusted checkout, third-party actions, self-hosted runners | GitHub.com wording; GHES may lag |
| GitHub Docs, *Workflow syntax for GitHub Actions* | Living; accessed 2026-12-08 | `permissions`, `on`, `cache-mode`, job keys | Available keys and defaults vary by edition |
| GitHub Docs, *Securely using pull_request_target* | Living; accessed 2026-12-08 | Default event policy, pwn requests, checkout opt-out | Public-repository default policy described as of December 2026 |
| GitHub Docs, *OpenID Connect reference* | Living; accessed 2026-12-08 | Claims, subject formats, immutable subject claims | Immutable subject claims are not available on GHES |
| GitHub Docs, *Dependency caching reference* | Living; accessed 2026-12-08 | Cache scope, low-trust triggers, `cache-mode`, poisoning | Cache limits and modes depend on plan and edition |
| GitHub Docs, *Workflow dependency lockfiles* | Living; accessed 2026-12-08 | `actions.lock`, transitive pins, reusable-workflow limit | Lockfile tooling and policy support vary |
| GitHub Docs, *Managing GitHub Actions settings for a repository* | Living; accessed 2026-12-08 | Default token permissions, SHA policy, fork approval | Organization and enterprise policy can override |
| `actions/checkout` | v7.0.1, published 2026-07-20 | Fork checkout protection, `persist-credentials`, recommended permissions | Action major is independent of the runner and platform |
| `actions/setup-node` | v7.2.0, published 2026-12-02 | Version anchors only; no security behavior inferred from the release | Verify the installed major and cache behavior |
| `actions/upload-artifact` | v7.0.2, published 2026-10-07 | Immutable artifacts, digest output, retention | v4+ is not supported on GHES; GHES uses v3.2.2 |
| OpenSSF Scorecard, *Checks* | Living; accessed 2026-12-08 | Dangerous-Workflow, Token-Permissions, Pinned-Dependencies | Rule names and scoring change |
| NIST SP 800-218, SSDF 1.1 | Final, February 2022; accessed 2026-12-08 | Secure build and vulnerability practice framing | Voluntary framework, not a GitHub control list |

## Edition and version rules

1. **Identify GitHub.com or GHES first.** GHES can lack OIDC custom claims, immutable subject claims, workflow lockfiles, artifact attestations and newer action majors.
2. **Identify the runner type.** Hosted runners are ephemeral; self-hosted runners are not. The same workflow has a different blast radius.
3. **Identify the repository visibility and plan.** Environment protection, private-repository attestations and some policy controls depend on plan.
4. **Identify the action major.** `actions/checkout` v7, `setup-node` v7 and `upload-artifact` v7 are current anchors, not universal. A pinned SHA may resolve to an older behavior.
5. **Do not carry a permission key or claim name across editions.** Read the installed version's documentation.
6. **Do not infer a default from the YAML.** The repository or organization setting participates in the effective permission.

## Claim checklist

Before writing a statement, confirm:

- The exact document and section were opened for this revision.
- The edition and plan are known, or the claim is marked conditional.
- The action major or commit is known, or the claim is marked conditional.
- The statement does not invent a permission key, event behavior, OIDC claim, cache default or CVE.
- The statement distinguishes "documented" from "observed in this repository".
- The verification section says which commands were actually run.

## Source selection

Prefer, in order:

1. The installed platform's official documentation for the detected edition.
2. The action's own repository at the pinned commit, including `action.yml` and release notes.
3. GitHub changelog entries for breaking behavior.
4. OpenSSF Scorecard or CodeQL documentation for detection coverage, not as proof of safety.
5. NIST SSDF or SLSA for programme framing, not for GitHub syntax.

Do not cite a blog, marketplace listing or third-party workflow template as authoritative for a permission or event behavior.

## Sources

- GitHub Docs, *Secure use reference*. https://docs.github.com/en/actions/reference/security/secure-use — accessed 2026-12-08.
- GitHub Docs, *Workflow syntax for GitHub Actions*. https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax — accessed 2026-12-08.
- GitHub Docs, *Securely using pull_request_target*. https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target — accessed 2026-12-08.
- GitHub Docs, *OpenID Connect reference*. https://docs.github.com/en/actions/reference/security/oidc — accessed 2026-12-08.
- GitHub Docs, *Dependency caching reference*. https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching — accessed 2026-12-08.
- GitHub Docs, *Workflow dependency lockfiles*. https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles — accessed 2026-12-08.
- GitHub Docs, *Managing GitHub Actions settings for a repository*. https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository — accessed 2026-12-08.
- `actions/checkout` v7.0.1. https://github.com/actions/checkout/releases/tag/v7.0.1 — accessed 2026-12-08.
- `actions/setup-node` v7.2.0. https://github.com/actions/setup-node/releases/tag/v7.2.0 — accessed 2026-12-08.
- `actions/upload-artifact` v7.0.2. https://github.com/actions/upload-artifact/releases/tag/v7.0.2 — accessed 2026-12-08.
- OpenSSF Scorecard, *Checks*. https://github.com/ossf/scorecard/blob/main/docs/checks.md — accessed 2026-12-08.
- NIST SP 800-218, *SSDF 1.1*. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-08.
